import { useSyncExternalStore } from 'react'

/** Devuelve si una consulta de medios (`@media`) se cumple, y se actualiza cuando cambia. */
export function useConsultaMedios(consulta: string): boolean {
  return useSyncExternalStore(
    (avisar) => {
      if (typeof window.matchMedia !== 'function') return () => {}
      const lista = window.matchMedia(consulta)
      lista.addEventListener('change', avisar)
      return () => lista.removeEventListener('change', avisar)
    },
    () => typeof window.matchMedia === 'function' && window.matchMedia(consulta).matches,
    () => false,
  )
}
