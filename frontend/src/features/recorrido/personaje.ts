import {
  AnimationMixer,
  LoopRepeat,
  Mesh,
  type AnimationAction,
  type AnimationClip,
  type Object3D,
} from 'three'
import { animacionPara } from './movimiento'

export const MODELO_PERSONAJE_URL = '/modelos/PUCESD_personaje.glb'

/** Segundos que dura el paso de una animación a otra. */
const FUNDIDO = 0.25

/**
 * Personaje del .glb (raíz `PERSONAJE`, mira hacia +Z) con sus animaciones en el sitio: `Reposo`,
 * `Caminar` y `Correr`. El código lo mueve; aquí solo se elige la animación y su ritmo.
 */
export class Personaje {
  readonly raiz: Object3D
  /** Nodo `CAMARA_1P`: los ojos, pegados a la cabeza (se mueven con la animación). */
  readonly ojos: Object3D | null
  private readonly mallas: Mesh[] = []
  private readonly mezclador: AnimationMixer
  private readonly acciones = new Map<string, AnimationAction>()
  private actual: AnimationAction | null = null

  constructor(raiz: Object3D, animaciones: AnimationClip[]) {
    this.raiz = raiz
    this.ojos = raiz.getObjectByName('CAMARA_1P') ?? null
    raiz.traverse((objeto) => {
      if (!(objeto instanceof Mesh)) return
      objeto.castShadow = false
      objeto.receiveShadow = true
      // La caja de una malla con esqueleto no sigue a la animación: sin esto puede desaparecer
      // en los bordes de la pantalla.
      objeto.frustumCulled = false
      this.mallas.push(objeto)
    })
    this.mezclador = new AnimationMixer(raiz)
    for (const clip of animaciones) {
      this.acciones.set(clip.name, this.mezclador.clipAction(clip).setLoop(LoopRepeat, Infinity))
    }
  }

  /** Elige la animación para la velocidad (con un fundido corto) y la hace avanzar. */
  animar(velocidad: number, segundos: number) {
    const { nombre, ritmo } = animacionPara(velocidad)
    const accion = this.acciones.get(nombre)
    if (accion) {
      accion.timeScale = ritmo
      if (this.actual !== accion) {
        accion.reset().fadeIn(FUNDIDO).play()
        this.actual?.fadeOut(FUNDIDO)
        this.actual = accion
      }
    }
    this.mezclador.update(segundos)
  }

  /** En primera persona no se ve el cuerpo (los huesos y los ojos siguen animándose). */
  mostrarCuerpo(visible: boolean) {
    for (const malla of this.mallas) malla.visible = visible
  }

  /**
   * Detiene las animaciones. No descarta las acciones: React (en modo estricto) desmonta y vuelve
   * a montar el efecto, y el mismo personaje debe poder seguir animándose.
   */
  detener() {
    this.mezclador.stopAllAction()
    this.actual = null
    this.mostrarCuerpo(true)
  }
}
