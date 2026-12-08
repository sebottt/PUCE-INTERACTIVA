import { createContext } from 'react'

/**
 * Lugares fijos del panel que llena cada ficha: arriba, junto a la X, el botón de volver; abajo,
 * fuera del desplazamiento, las acciones principales. Así lo importante se ve aunque la ficha sea
 * larga, y en el teléfono la cabecera ocupa una sola fila.
 */
export type Ranuras = { arriba: HTMLElement | null; abajo: HTMLElement | null }

export const ContextoRanuras = createContext<Ranuras | undefined>(undefined)
