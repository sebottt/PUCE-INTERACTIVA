import { create } from 'zustand'

export type VistaRecorrido = 'primera' | 'tercera'

/**
 * PRUEBA: recorrer el campus con un personaje. Mientras está activo, la cámara del mapa queda en
 * pausa y la mueve el personaje. Vive fuera de `features/recorrido` para que el mapa lo consulte
 * sin cargar el código del modo, que se descarga recién al entrar.
 */
type EstadoRecorrido = {
  activo: boolean
  vista: VistaRecorrido
  entrar: () => void
  salir: () => void
  alternarVista: () => void
}

export const useRecorrido = create<EstadoRecorrido>((set) => ({
  activo: false,
  vista: 'tercera',
  entrar: () => set({ activo: true }),
  salir: () => set({ activo: false }),
  alternarVista: () =>
    set((estado) => ({ vista: estado.vista === 'primera' ? 'tercera' : 'primera' })),
}))
