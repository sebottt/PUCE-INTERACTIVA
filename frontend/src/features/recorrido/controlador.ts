import {
  Box3,
  CircleGeometry,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  Quaternion,
  Vector3,
  type Object3D,
  type PerspectiveCamera,
} from 'three'
import type { CameraControlsImpl } from '@react-three/drei'
import type { Partida, VistaRecorrido } from '@/estado/recorrido'
import { PALETA } from '@/features/mapa/materiales'
import { CAMARAS, direccionMirada, limitarInclinacion, posicionTercera } from './camaraRecorrido'
import { entrada, leerEntrada } from './entrada'
import { IndiceColisiones, triangulosDe } from './indiceColisiones'
import { CUERPO, acercarAngulo, avanzar, direccionMundo } from './movimiento'
import type { Personaje } from './personaje'

/** Punto de partida: en la calle del oeste, frente al pórtico de ingreso y los torniquetes. */
export const INICIO: Partida = { x: -284, z: -36, giro: Math.PI / 2 }
/** Inclinación de la cámara al aparecer: mira un poco hacia abajo. */
const INCLINACION_INICIAL = MathUtils.degToRad(12)
/** Sin altura conocida, se busca el suelo más alto bajo este nivel (deja fuera los techos). */
const ALTURA_BUSQUEDA = 5
/** Segundos que tarda la cámara en bajar desde la vista del mapa hasta el personaje. */
const BAJADA = 1.4

/** Índice de choques del campus, con 30 m de margen alrededor del lote (incluye la calle). */
export function crearIndice(campus: Object3D) {
  const lote = campus.getObjectByName('Lote_Campus')
  const caja = new Box3().setFromObject(lote ?? campus)
  const margen = 30
  return new IndiceColisiones(
    triangulosDe(campus, (malla) => malla.visible),
    {
      minX: caja.min.x - margen,
      minZ: caja.min.z - margen,
      maxX: caja.max.x + margen,
      maxZ: caja.max.z + margen,
    },
  )
}

/**
 * Pausa la cámara del mapa mientras dura el recorrido: los controles dejan de responder y la
 * cámara ve de cerca (0,1 m). Devuelve cómo dejar todo como estaba.
 */
export function pausarMapa(camara: PerspectiveCamera, controles: CameraControlsImpl | null) {
  const antes = { fov: camara.fov, near: camara.near, far: camara.far }
  if (controles) controles.enabled = false
  camara.near = 0.1
  camara.far = 1500
  camara.updateProjectionMatrix()
  return () => {
    camara.fov = antes.fov
    camara.near = antes.near
    camara.far = antes.far
    camara.updateProjectionMatrix()
    if (controles) controles.enabled = true
  }
}

/**
 * Lo que pasa en cada cuadro del recorrido: lee la entrada, mueve al personaje sin atravesar
 * nada, elige su animación y coloca la cámara en primera o tercera persona.
 */
export class ControladorRecorrido {
  readonly sombra: Mesh
  private readonly indice: IndiceColisiones
  private readonly personaje: Personaje
  private readonly sinMovimiento: boolean
  private readonly pies: Vector3
  private giro: number
  private inclinacion = INCLINACION_INICIAL
  private rumbo: number
  private velocidad = 0
  private readonly direccion = new Vector3()
  /** Avance de la bajada inicial de la cámara, de 0 a 1. */
  private bajada: number
  private readonly desdePosicion = new Vector3()
  private readonly desdeGiro = new Quaternion()

  private readonly movimiento = new Vector3()
  private readonly anterior = new Vector3()
  private readonly mirada = new Vector3()
  private readonly rig = { posicion: new Vector3(), objetivo: new Vector3() }
  private readonly giroFinal = new Quaternion()

  constructor(
    indice: IndiceColisiones,
    personaje: Personaje,
    sinMovimiento: boolean,
    partida: Partida = INICIO,
  ) {
    this.indice = indice
    this.personaje = personaje
    this.sinMovimiento = sinMovimiento
    this.bajada = sinMovimiento ? 1 : 0
    this.giro = partida.giro
    this.rumbo = partida.giro
    const { x, y, z } = partida
    const suelo = indice.suelo(x, z, y === undefined ? ALTURA_BUSQUEDA : y + CUERPO.paso)
    this.pies = indice.limitar(new Vector3(x, suelo ?? y ?? 0, z))
    this.sombra = new Mesh(
      new CircleGeometry(0.45, 24),
      new MeshBasicMaterial({
        color: PALETA.negro,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      }),
    )
    this.sombra.rotation.x = -Math.PI / 2
    this.sombra.renderOrder = 1
  }

  /** La bajada de la cámara parte de donde estaba la vista del mapa. */
  partirDesde(camara: PerspectiveCamera) {
    this.desdePosicion.copy(camara.position)
    this.desdeGiro.copy(camara.quaternion)
  }

  paso(delta: number, vista: VistaRecorrido, camara: PerspectiveCamera) {
    const dt = Math.min(delta, 0.05)
    this.mirarSegunArrastre(vista)
    const velocidadReal = this.caminar(vista, dt)

    const { personaje, pies } = this
    personaje.raiz.position.copy(pies)
    personaje.raiz.rotation.y = this.rumbo
    personaje.animar(velocidadReal, dt)
    personaje.mostrarCuerpo(vista === 'tercera')
    personaje.raiz.updateMatrixWorld(true)
    this.sombra.position.set(pies.x, pies.y + 0.03, pies.z)

    this.colocarCamara(vista, camara, dt)
  }

  /** Dónde está y hacia dónde mira: al volver a entrar, aparece ahí mismo. */
  posicion(): Partida {
    const { x, y, z } = this.pies
    return { x, y, z, giro: this.giro }
  }

  /** Al salir: el personaje queda quieto y la sombra libera su memoria en la GPU. */
  detener() {
    this.personaje.detener()
    this.sombra.geometry.dispose()
    ;(this.sombra.material as MeshBasicMaterial).dispose()
  }

  /** El arrastre se acumula entre cuadros y se consume aquí. Arrastrar a la derecha mira a la derecha. */
  private mirarSegunArrastre(vista: VistaRecorrido) {
    this.giro -= entrada.giro
    this.inclinacion = limitarInclinacion(vista, this.inclinacion + entrada.inclinacion)
    entrada.giro = 0
    entrada.inclinacion = 0
  }

  /** Mueve al personaje relativo a la vista. Devuelve la velocidad a la que de verdad avanzó. */
  private caminar(vista: VistaRecorrido, dt: number) {
    const pedido = leerEntrada()
    const empuja = pedido.velocidad > 0
    if (empuja) direccionMundo(pedido.x, pedido.y, this.giro, this.direccion).normalize()
    const buscada = pedido.velocidad
    this.velocidad = MathUtils.damp(this.velocidad, buscada, buscada > this.velocidad ? 6 : 10, dt)

    this.anterior.copy(this.pies)
    this.movimiento.copy(this.direccion).multiplyScalar(this.velocidad * dt)
    avanzar(this.indice, this.pies, this.movimiento, dt)

    // En primera persona el cuerpo mira hacia donde mira la cámara; en tercera, hacia donde camina.
    if (vista === 'primera') this.rumbo = this.giro
    else if (empuja) {
      const hacia = Math.atan2(this.direccion.x, this.direccion.z)
      this.rumbo = acercarAngulo(this.rumbo, hacia, 1 - Math.exp(-12 * dt))
    }
    // La animación sigue lo que avanzó: contra una pared, el personaje se queda quieto.
    const avance = Math.hypot(this.pies.x - this.anterior.x, this.pies.z - this.anterior.z)
    return dt > 0 ? avance / dt : 0
  }

  private colocarCamara(vista: VistaRecorrido, camara: PerspectiveCamera, dt: number) {
    const { rig, mirada, pies } = this
    direccionMirada(this.giro, this.inclinacion, mirada)
    if (vista === 'primera') {
      // Los ojos siguen a la cabeza animada; sin movimiento (o durante la bajada), altura fija.
      const { ojos } = this.personaje
      if (ojos && this.bajada >= 1 && !this.sinMovimiento) ojos.getWorldPosition(rig.posicion)
      else rig.posicion.copy(pies).setY(pies.y + CUERPO.ojos)
      rig.objetivo.copy(rig.posicion).add(mirada)
    } else {
      posicionTercera(this.indice, pies, mirada, rig)
    }

    const fov = CAMARAS[vista].fov
    if (Math.abs(camara.fov - fov) > 0.01) {
      camara.fov = this.sinMovimiento ? fov : MathUtils.damp(camara.fov, fov, 8, dt)
      camara.updateProjectionMatrix()
    }

    camara.position.copy(rig.posicion)
    camara.lookAt(rig.objetivo)
    if (this.bajada < 1) {
      this.bajada = Math.min(1, this.bajada + dt / BAJADA)
      const curva = MathUtils.smootherstep(this.bajada, 0, 1)
      this.giroFinal.copy(camara.quaternion)
      camara.position.lerpVectors(this.desdePosicion, rig.posicion, curva)
      camara.quaternion.slerpQuaternions(this.desdeGiro, this.giroFinal, curva)
    }
    camara.updateMatrixWorld()
  }
}
