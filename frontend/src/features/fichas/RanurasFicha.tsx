import { useContext, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ContextoRanuras, type Ranuras } from './ranuras'

/** Dibuja su contenido en una ranura del panel (ver ranuras.ts). */
function EnRanura({ lugar, children }: { lugar: keyof Ranuras; children: ReactNode }) {
  const ranuras = useContext(ContextoRanuras)
  // Fuera del panel (una ficha suelta) se dibuja en su sitio.
  if (!ranuras) return children
  const destino = ranuras[lugar]
  return destino ? createPortal(children, destino) : null
}

export function EnCabecera({ children }: { children: ReactNode }) {
  return <EnRanura lugar="arriba">{children}</EnRanura>
}

export function EnPie({ children }: { children: ReactNode }) {
  return <EnRanura lugar="abajo">{children}</EnRanura>
}
