import { create } from 'zustand'

export type VistaRecorrido = 'primera' | 'tercera'

/** Dónde aparece el personaje y hacia dónde mira. Sin `y`, se busca el suelo bajo (x, z). */
export type Partida = { x: number; y?: number; z: number; giro: number }

/** Punto del mapa bajo la personita mientras se arrastra, y si ahí se puede caminar. */
export type Destino = { x: number; y: number; z: number; giro: number; valido: boolean }

/**
 * PRUEBA: recorrer el campus con un personaje. Mientras está activo, la cámara del mapa queda en
 * pausa y la mueve el personaje. Vive fuera de `features/recorrido` para que el mapa lo consulte
 * sin cargar el código del modo, que se descarga recién al entrar.
 */
type EstadoRecorrido = {
  activo: boolean
  vista: VistaRecorrido
  /** Dónde aparece al entrar: donde se soltó la personita o donde quedó la vez anterior. */
  partida: Partida | null
  /** Punto de la pantalla bajo la personita que se está arrastrando (null si no se arrastra). */
  arrastre: { x: number; y: number } | null
  /** Lo que hay en el mapa bajo ese punto. Lo calcula la escena 3D. */
  destino: Destino | null
  entrar: (partida?: Partida) => void
  salir: () => void
  alternarVista: () => void
  recordar: (partida: Partida) => void
  arrastrar: (punto: { x: number; y: number } | null) => void
  marcarDestino: (destino: Destino | null) => void
}

export const useRecorrido = create<EstadoRecorrido>((set) => ({
  activo: false,
  vista: 'tercera',
  partida: null,
  arrastre: null,
  destino: null,
  entrar: (partida) => set((estado) => ({ activo: true, partida: partida ?? estado.partida })),
  salir: () => set({ activo: false }),
  alternarVista: () =>
    set((estado) => ({ vista: estado.vista === 'primera' ? 'tercera' : 'primera' })),
  recordar: (partida) => set({ partida }),
  arrastrar: (punto) => set(punto ? { arrastre: punto } : { arrastre: null, destino: null }),
  marcarDestino: (destino) => set({ destino }),
}))
