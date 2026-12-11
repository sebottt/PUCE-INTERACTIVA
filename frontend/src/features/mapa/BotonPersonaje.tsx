import { useEffect, useRef, type PointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { Icono } from '@/compartido/componentes/Icono'
import { useIntro } from '@/estado/intro'
import { useRecorrido, type Partida } from '@/estado/recorrido'
import './personaje.css'

const ETIQUETA = 'Recorrer con personaje (prueba). Arrástralo a un punto del mapa'
/** Píxeles que hay que mover el puntero para que el toque pase a ser un arrastre. */
const UMBRAL = 8
/** Milisegundos tras soltar en los que se descarta el clic que algunos navegadores envían. */
const CLIC_TRAS_ARRASTRE = 400
/** Con el dedo, el punto de destino va por encima de la yema para que se vea dónde cae. */
const SOBRE_EL_DEDO = 56

/** Al empezar a arrastrar se descarga el modo personaje, para que esté listo al soltar. */
const precargar = () => void import('@/features/recorrido')

type Gesto = { id: number; x: number; y: number; tactil: boolean; arrastra: boolean }

/** El personaje no entra mientras se anima la entrada de los edificios. */
function entrar(partida?: Partida) {
  if (!useIntro.getState().activa) useRecorrido.getState().entrar(partida)
}

/** La personita que sigue al puntero mientras se arrastra, de pie sobre el punto de destino. */
function PersonitaArrastrada() {
  const arrastre = useRecorrido((estado) => estado.arrastre)
  const valido = useRecorrido((estado) => estado.destino?.valido ?? false)
  if (!arrastre) return null
  return createPortal(
    <div
      className="personita-arrastre"
      data-valido={valido || undefined}
      style={{ left: arrastre.x, top: arrastre.y }}
      aria-hidden="true"
    >
      <Icono nombre="persona" tamano={22} />
    </div>,
    document.body,
  )
}

/**
 * PRUEBA: como el muñequito de Google Maps. Un toque entra donde quedó el personaje la última
 * vez (o en el ingreso); arrastrarlo y soltarlo sobre una calle, acera o jardín lo hace aparecer
 * ahí. Si se suelta en un techo, un árbol o fuera del mapa, vuelve a su lugar sin hacer nada.
 */
export function BotonPersonaje({ deshabilitado }: { deshabilitado: boolean }) {
  const gesto = useRef<Gesto | null>(null)
  /** Cuándo terminó el último arrastre: el clic que llega justo después no debe entrar al modo. */
  const finArrastre = useRef(Number.NEGATIVE_INFINITY)

  const cancelar = () => {
    gesto.current = null
    useRecorrido.getState().arrastrar(null)
  }

  // Escape cancela el arrastre.
  useEffect(() => {
    const alTeclear = (evento: KeyboardEvent) => {
      if (evento.key !== 'Escape' || !gesto.current?.arrastra) return
      gesto.current = null
      useRecorrido.getState().arrastrar(null)
    }
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [])

  const alPresionar = (evento: PointerEvent<HTMLButtonElement>) => {
    if (deshabilitado || evento.button !== 0 || gesto.current) return
    gesto.current = {
      id: evento.pointerId,
      x: evento.clientX,
      y: evento.clientY,
      tactil: evento.pointerType !== 'mouse',
      arrastra: false,
    }
    evento.currentTarget.setPointerCapture(evento.pointerId)
    precargar()
  }

  const alMover = (evento: PointerEvent<HTMLButtonElement>) => {
    const actual = gesto.current
    if (actual?.id !== evento.pointerId) return
    const lejos = Math.hypot(evento.clientX - actual.x, evento.clientY - actual.y) >= UMBRAL
    if (!actual.arrastra && !lejos) return
    actual.arrastra = true
    useRecorrido.getState().arrastrar({
      x: evento.clientX,
      y: evento.clientY - (actual.tactil ? SOBRE_EL_DEDO : 0),
    })
  }

  const alSoltar = (evento: PointerEvent<HTMLButtonElement>) => {
    const actual = gesto.current
    if (actual?.id !== evento.pointerId) return
    if (actual.arrastra) {
      finArrastre.current = performance.now()
      const { destino } = useRecorrido.getState()
      if (destino?.valido) entrar({ x: destino.x, y: destino.y, z: destino.z, giro: destino.giro })
    }
    cancelar()
  }

  return (
    <>
      <button
        type="button"
        className="controles-camara__boton boton-personaje"
        aria-label={ETIQUETA}
        disabled={deshabilitado}
        onPointerDown={alPresionar}
        onPointerMove={alMover}
        onPointerUp={alSoltar}
        onPointerCancel={cancelar}
        onClick={() => {
          if (performance.now() - finArrastre.current > CLIC_TRAS_ARRASTRE) entrar()
        }}
      >
        <Icono nombre="persona" />
        <span className="controles-camara__etiqueta" aria-hidden="true">
          Recorrer con personaje (prueba) · arrástralo al mapa
        </span>
      </button>
      <PersonitaArrastrada />
    </>
  )
}
