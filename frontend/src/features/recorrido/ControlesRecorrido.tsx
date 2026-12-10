import { useRef, type PointerEvent } from 'react'
import { Icono } from '@/compartido/componentes/Icono'
import { useConsultaMedios } from '@/compartido/hooks/useConsultaMedios'
import { useRecorrido } from '@/estado/recorrido'
import { entrada } from './entrada'
import './recorrido.css'

/** Hasta dónde se aleja la perilla del centro, en píxeles. */
const RADIO = 36

/**
 * Joystick para el pulgar izquierdo. Captura su propio dedo, así que el otro puede girar la vista
 * arrastrando sobre el mapa al mismo tiempo. Empujarlo al borde hace correr al personaje.
 */
function Joystick() {
  const base = useRef<HTMLDivElement>(null)
  const perilla = useRef<HTMLDivElement>(null)
  const dedo = useRef<number | null>(null)

  const mover = (evento: PointerEvent<HTMLDivElement>) => {
    if (evento.pointerId !== dedo.current || !base.current) return
    const caja = base.current.getBoundingClientRect()
    let dx = evento.clientX - (caja.left + caja.width / 2)
    let dy = evento.clientY - (caja.top + caja.height / 2)
    const largo = Math.hypot(dx, dy)
    if (largo > RADIO) {
      dx *= RADIO / largo
      dy *= RADIO / largo
    }
    entrada.joystick.x = dx / RADIO
    entrada.joystick.y = -dy / RADIO
    if (perilla.current) perilla.current.style.translate = `${dx}px ${dy}px`
  }

  const soltar = (evento: PointerEvent<HTMLDivElement>) => {
    if (evento.pointerId !== dedo.current) return
    dedo.current = null
    entrada.joystick.x = 0
    entrada.joystick.y = 0
    if (perilla.current) perilla.current.style.translate = ''
  }

  return (
    <div
      ref={base}
      className="joystick"
      aria-hidden="true"
      onPointerDown={(evento) => {
        if (dedo.current !== null) return
        dedo.current = evento.pointerId
        evento.currentTarget.setPointerCapture(evento.pointerId)
        mover(evento)
      }}
      onPointerMove={mover}
      onPointerUp={soltar}
      onPointerCancel={soltar}
    >
      <div ref={perilla} className="joystick__perilla" />
    </div>
  )
}

/** PRUEBA: botones del modo personaje (salir, cambiar de cámara) y joystick en pantallas táctiles. */
export function ControlesRecorrido() {
  const vista = useRecorrido((estado) => estado.vista)
  const { salir, alternarVista } = useRecorrido.getState()
  const esTactil = useConsultaMedios('(pointer: coarse)')
  const otraVista = vista === 'primera' ? 'tercera persona' : 'primera persona'

  return (
    <>
      <div className="recorrido-barra" role="toolbar" aria-label="Recorrido con personaje">
        <button type="button" className="recorrido-barra__boton" onClick={alternarVista}>
          <Icono nombre={vista === 'primera' ? 'persona' : 'lugar'} tamano={18} />
          Ver en {otraVista}
        </button>
        <button type="button" className="recorrido-barra__boton" onClick={salir}>
          <Icono nombre="cerrar" tamano={18} />
          Salir
        </button>
      </div>
      {esTactil ? (
        <Joystick />
      ) : (
        <p className="recorrido-ayuda">
          <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> o flechas para caminar ·{' '}
          <kbd>Mayús</kbd> para correr · arrastra para mirar · <kbd>V</kbd> cambia de cámara ·{' '}
          <kbd>Esc</kbd> sale
        </p>
      )}
    </>
  )
}
