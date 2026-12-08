import { create } from 'zustand'

/**
 * Cuánto del mapa tapan los paneles, en píxeles: la ficha a la izquierda en computadora o abajo en
 * teléfono, y la barra de arriba (marca y buscador). Con una ficha abierta, el mapa corre su centro
 * a la parte libre para que lo seleccionado no quede debajo.
 */
type EstadoPanel = {
  izquierda: number
  abajo: number
  arriba: number
}

export const usePanel = create<EstadoPanel>(() => ({ izquierda: 0, abajo: 0, arriba: 0 }))
