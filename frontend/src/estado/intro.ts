import { create } from 'zustand'

type EstadoIntro = {
  /**
   * Mientras los edificios crecen al abrir el mapa, los nombres y el pin esperan: aparecer sobre
   * un edificio a medio crecer se vería flotando en el aire.
   */
  activa: boolean
  /** Veces que se pidió repetir la entrada. Por ahora solo lo usa un botón de desarrollo. */
  ensayo: number
  repetir: () => void
}

export const useIntro = create<EstadoIntro>((set) => ({
  activa: false,
  ensayo: 0,
  repetir: () => set((estado) => ({ ensayo: estado.ensayo + 1 })),
}))
