import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useSeleccion } from '@/estado/seleccion'
import { lugarDeRuta, obtenerLugar, rutaLugar } from '@/servicios/contenido'

/**
 * Mantiene de acuerdo el mapa y la dirección:
 * - abrir una ficha (por búsqueda, enlace o el botón Atrás) resalta su lugar en el mapa;
 * - tocar un edificio en el mapa abre su ficha, y tocar el suelo la cierra.
 */
export function useSincronizarSeleccion() {
  const navegar = useNavigate()
  const { pathname } = useLocation()
  const lugarActual = lugarDeRuta(pathname)
  const lugarRuta = useRef(lugarActual)

  // De la dirección al mapa.
  useLayoutEffect(() => {
    lugarRuta.current = lugarActual
    if (useSeleccion.getState().seleccionado !== lugarActual) {
      useSeleccion.setState({ seleccionado: lugarActual })
    }
  }, [lugarActual])

  // Del mapa a la dirección.
  useEffect(
    () =>
      useSeleccion.subscribe(({ seleccionado }, anterior) => {
        if (seleccionado === anterior.seleccionado || seleccionado === lugarRuta.current) return
        const lugar = seleccionado ? obtenerLugar(seleccionado) : undefined
        navegar(lugar ? rutaLugar(lugar) : '/')
      }),
    [navegar],
  )
}
