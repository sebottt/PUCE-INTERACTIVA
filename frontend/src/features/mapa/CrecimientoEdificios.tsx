import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Box3, Vector3, type Object3D } from 'three'
import { useIntro } from '@/estado/intro'
import {
  EDIFICIOS_QUE_CRECEN,
  almacenSesion,
  debeAnimarIntro,
  escalaEdificio,
  introTerminada,
  marcarIntroVista,
  prefiereSinMovimiento,
  retrasosDesdeCentro,
} from './crecimiento'

type Edificio = {
  objeto: Object3D
  posicion: Vector3
  escala: Vector3
  /** Punto que queda fijo al escalar: el centro de su planta, a ras de suelo. */
  pie: Vector3
  retraso: number
}

/** Se mide con el modelo a tamaño real, antes de tocar ninguna escala. */
function medirEdificios(escena: Object3D, centro: Vector3): Edificio[] {
  const caja = new Box3()
  const objetos = escena.children.filter((hijo) => EDIFICIOS_QUE_CRECEN.test(hijo.name))
  const pies = objetos.map((objeto) => {
    caja.setFromObject(objeto)
    const pie = caja.getCenter(new Vector3())
    pie.y = caja.min.y
    return pie
  })
  const retrasos = retrasosDesdeCentro(pies, centro)
  return objetos.map((objeto, indice) => ({
    objeto,
    posicion: objeto.position.clone(),
    escala: objeto.scale.clone(),
    pie: pies[indice],
    retraso: retrasos[indice],
  }))
}

/** Escala el edificio alrededor de su pie: crece hacia arriba sin despegarse del suelo. */
function escalar({ objeto, posicion, escala, pie }: Edificio, altura: number, ancho: number) {
  objeto.visible = altura > 0
  objeto.scale.set(escala.x * ancho, escala.y * Math.max(altura, 1e-3), escala.z * ancho)
  objeto.position.set(
    pie.x + (posicion.x - pie.x) * ancho,
    pie.y + (posicion.y - pie.y) * altura,
    pie.z + (posicion.z - pie.z) * ancho,
  )
}

/**
 * Entrada del mapa (ver crecimiento.ts). Es liviana: solo mueve la escala de unos 25 objetos
 * durante un segundo y medio, sin geometría ni materiales nuevos, y recalcula las sombras solo
 * mientras dura. Si la persona gira o se desplaza mientras tanto, la entrada sigue su curso:
 * cortarla hacía aparecer los edificios de golpe.
 */
export function CrecimientoEdificios({ escena, nucleo }: { escena: Object3D; nucleo: Box3 }) {
  const invalidate = useThree((estado) => estado.invalidate)
  const [animarAlAbrir] = useState(() => debeAnimarIntro(almacenSesion(), prefiereSinMovimiento()))
  const ensayo = useIntro((estado) => estado.ensayo)
  const animar = animarAlAbrir || ensayo > 0
  // Se mide una sola vez, al montar: es entonces cuando el modelo está seguro a tamaño real.
  const edificios = useMemo(
    () => medirEdificios(escena, nucleo.getCenter(new Vector3())),
    [escena, nucleo],
  )
  const inicio = useRef<number | null>(null)
  const terminada = useRef(!animar)

  useLayoutEffect(() => {
    if (!animar || edificios.length === 0) return
    marcarIntroVista(almacenSesion())
    terminada.current = false
    inicio.current = null
    useIntro.setState({ activa: true })
    invalidate()
    return () => {
      // Si la escena se desmonta a medias, el modelo (compartido en caché) queda entero.
      for (const edificio of edificios) escalar(edificio, 1, 1)
      useIntro.setState({ activa: false })
    }
  }, [animar, ensayo, edificios, invalidate])

  // La escala se aplica dentro del cuadro y no en un efecto: así todo lo que mide el modelo al
  // montarse (nombres, obstáculos, encuadre del lugar elegido) lo ve a tamaño real.
  useFrame(({ gl, invalidate }) => {
    if (terminada.current) return
    const ahora = performance.now()
    inicio.current ??= ahora
    const segundos = (ahora - inicio.current) / 1000
    for (const edificio of edificios) {
      const { altura, ancho } = escalaEdificio(segundos, edificio.retraso)
      escalar(edificio, altura, ancho)
    }
    // Las sombras están congeladas (EscenaCampus); mientras crecen, se recalculan.
    gl.shadowMap.needsUpdate = true
    if (introTerminada(segundos)) {
      terminada.current = true
      useIntro.setState({ activa: false })
    }
    // Un cuadro más al terminar: dibuja los nombres y el pin que esperaban.
    invalidate()
  })

  return null
}
