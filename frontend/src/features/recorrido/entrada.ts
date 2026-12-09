import { useEffect } from 'react'
import { useRecorrido } from '@/estado/recorrido'
import { velocidadJoystick, velocidadTeclado } from './movimiento'

/**
 * Lo que pide la persona en este momento. Lo escriben el teclado, el joystick y el arrastre de la
 * vista, y lo lee la escena en cada cuadro. Es un objeto mutable y no estado de React: cambia
 * decenas de veces por segundo y no debe volver a renderizar nada.
 */
export const entrada = {
  /** Joystick: x a la derecha, y hacia adelante, entre −1 y 1. */
  joystick: { x: 0, y: 0 },
  teclas: new Set<string>(),
  /** Giro pendiente de la vista por arrastre, en radianes (lo consume la escena). */
  giro: 0,
  inclinacion: 0,
}

export function reiniciarEntrada() {
  entrada.joystick.x = 0
  entrada.joystick.y = 0
  entrada.teclas.clear()
  entrada.giro = 0
  entrada.inclinacion = 0
}

const ADELANTE = new Set(['KeyW', 'ArrowUp'])
const ATRAS = new Set(['KeyS', 'ArrowDown'])
const IZQUIERDA = new Set(['KeyA', 'ArrowLeft'])
const DERECHA = new Set(['KeyD', 'ArrowRight'])
const MOVIMIENTO = new Set([...ADELANTE, ...ATRAS, ...IZQUIERDA, ...DERECHA])

const algunaDe = (grupo: Set<string>) => [...grupo].some((tecla) => entrada.teclas.has(tecla))

/** Entrada combinada de teclado y joystick: x a la derecha, y adelante, y la velocidad buscada. */
export function leerEntrada() {
  const x = (algunaDe(DERECHA) ? 1 : 0) - (algunaDe(IZQUIERDA) ? 1 : 0)
  const y = (algunaDe(ADELANTE) ? 1 : 0) - (algunaDe(ATRAS) ? 1 : 0)
  if (x !== 0 || y !== 0) {
    const correr = entrada.teclas.has('ShiftLeft') || entrada.teclas.has('ShiftRight')
    return { x, y, velocidad: velocidadTeclado(correr) }
  }
  const { x: jx, y: jy } = entrada.joystick
  return { x: jx, y: jy, velocidad: velocidadJoystick(Math.hypot(jx, jy)) }
}

function escribiendo(objetivo: EventTarget | null) {
  if (!(objetivo instanceof HTMLElement)) return false
  return objetivo.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(objetivo.tagName)
}

/**
 * Arrastrar sobre el mapa (dedo o botón izquierdo) gira la vista. Se sigue un solo puntero: el
 * joystick es otro elemento, así que el pulgar que camina no interfiere con el que mira.
 */
export function useArrastreVista(superficie: HTMLElement | null, sensibilidad: number) {
  useEffect(() => {
    if (!superficie) return
    let puntero: number | null = null
    let ultimo = { x: 0, y: 0 }

    const bajar = (evento: PointerEvent) => {
      if (puntero !== null || evento.button > 0) return
      puntero = evento.pointerId
      ultimo = { x: evento.clientX, y: evento.clientY }
    }
    const mover = (evento: PointerEvent) => {
      if (evento.pointerId !== puntero) return
      entrada.giro += (evento.clientX - ultimo.x) * sensibilidad
      entrada.inclinacion += (evento.clientY - ultimo.y) * sensibilidad
      ultimo = { x: evento.clientX, y: evento.clientY }
    }
    const soltar = (evento: PointerEvent) => {
      if (evento.pointerId === puntero) puntero = null
    }

    superficie.addEventListener('pointerdown', bajar)
    window.addEventListener('pointermove', mover)
    window.addEventListener('pointerup', soltar)
    window.addEventListener('pointercancel', soltar)
    return () => {
      superficie.removeEventListener('pointerdown', bajar)
      window.removeEventListener('pointermove', mover)
      window.removeEventListener('pointerup', soltar)
      window.removeEventListener('pointercancel', soltar)
    }
  }, [superficie, sensibilidad])
}

/** WASD o flechas para caminar, Mayúsculas para correr, V para cambiar de cámara. */
export function useTeclado() {
  useEffect(() => {
    const bajar = (evento: KeyboardEvent) => {
      if (escribiendo(evento.target) || evento.altKey || evento.ctrlKey || evento.metaKey) return
      if (evento.code === 'KeyV' && !evento.repeat) {
        useRecorrido.getState().alternarVista()
        return
      }
      if (evento.code === 'Escape') {
        useRecorrido.getState().salir()
        return
      }
      entrada.teclas.add(evento.code)
      if (MOVIMIENTO.has(evento.code)) evento.preventDefault()
    }
    const subir = (evento: KeyboardEvent) => entrada.teclas.delete(evento.code)
    // Al cambiar de ventana no llega el «keyup»: sin esto el personaje seguiría caminando.
    const soltarTodo = () => entrada.teclas.clear()
    window.addEventListener('keydown', bajar)
    window.addEventListener('keyup', subir)
    window.addEventListener('blur', soltarTodo)
    return () => {
      window.removeEventListener('keydown', bajar)
      window.removeEventListener('keyup', subir)
      window.removeEventListener('blur', soltarTodo)
      reiniciarEntrada()
    }
  }, [])
}
