import { create } from 'zustand'

type EstadoSeleccion = {
  /** Id del lugar seleccionado (nombre del objeto en el modelo 3D), o null si no hay ninguno. */
  seleccionado: string | null
  seleccionar: (id: string | null) => void
}

/**
 * Lugar seleccionado en el campus. Es estado global porque lo comparten el mapa (resaltado y
 * cámara) y, desde I2, la búsqueda y las fichas.
 */
export const useSeleccion = create<EstadoSeleccion>((set) => ({
  seleccionado: null,
  seleccionar: (id) => set({ seleccionado: id }),
}))
