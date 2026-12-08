import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react'

export type Pestana<T extends string> = { id: T; texto: string }

/** Teclas del patrón de pestañas accesible: a qué posición lleva cada una. */
const MOVIMIENTOS: Record<string, (actual: number, total: number) => number> = {
  ArrowRight: (actual, total) => (actual + 1) % total,
  ArrowLeft: (actual, total) => (actual - 1 + total) % total,
  Home: () => 0,
  End: (_, total) => total - 1,
}

type Props<T extends string> = {
  pestanas: Pestana<T>[]
  actual: T
  alElegir: (id: T) => void
  /** Nombre del grupo para lectores de pantalla: «Secciones de la ficha». */
  etiqueta: string
  /** Contenido de la pestaña elegida. */
  children: ReactNode
}

/**
 * Pestañas con su panel. Con el teclado, las flechas, Inicio y Fin cambian de pestaña y solo la
 * elegida entra en el orden del tabulador.
 */
export function Pestanas<T extends string>({
  pestanas,
  actual,
  alElegir,
  etiqueta,
  children,
}: Props<T>) {
  const base = useId()
  const botones = useRef(new Map<T, HTMLButtonElement>())

  const alPresionar = (evento: KeyboardEvent) => {
    const mover = MOVIMIENTOS[evento.key]
    if (!mover) return
    evento.preventDefault()
    const posicion = pestanas.findIndex(({ id }) => id === actual)
    const { id } = pestanas[mover(posicion, pestanas.length)]
    alElegir(id)
    botones.current.get(id)?.focus()
  }

  return (
    <>
      <div className="pestanas" role="tablist" aria-label={etiqueta}>
        {pestanas.map(({ id, texto }) => (
          <button
            key={id}
            ref={(boton) => {
              if (boton) botones.current.set(id, boton)
              else botones.current.delete(id)
            }}
            type="button"
            role="tab"
            id={`${base}-${id}`}
            aria-selected={actual === id}
            aria-controls={`${base}-${id}-panel`}
            tabIndex={actual === id ? 0 : -1}
            className="pestanas__pestana"
            onClick={() => alElegir(id)}
            onKeyDown={alPresionar}
          >
            {texto}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id={`${base}-${actual}-panel`}
        aria-labelledby={`${base}-${actual}`}
        className="ficha__seccion"
      >
        {children}
      </div>
    </>
  )
}
