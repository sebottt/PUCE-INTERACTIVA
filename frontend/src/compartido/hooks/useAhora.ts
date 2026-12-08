import { useEffect, useState } from 'react'

/**
 * La hora actual, al minuto. Con esto «Abierto» y «Cerrado» se actualizan solos si una ficha o
 * la lista quedan abiertas mientras cambia la hora.
 */
export function useAhora() {
  const [ahora, setAhora] = useState(() => new Date())
  useEffect(() => {
    const reloj = window.setInterval(() => setAhora(new Date()), 60_000)
    return () => window.clearInterval(reloj)
  }, [])
  return ahora
}
