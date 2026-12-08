import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Icono } from '@/compartido/componentes/Icono'
import { useConsultaMedios } from '@/compartido/hooks/useConsultaMedios'
import { usePanel } from '@/estado/panel'
import './fichas.css'

/**
 * Panel donde se abren las fichas: lateral en computadora y hoja inferior en teléfono (RNF-02),
 * siempre sobre el mapa (RNF-03). Es uno solo para todas las fichas, así pasar de un lugar a su
 * trámite no lo cierra y vuelve a abrir.
 */
export function PanelFicha() {
  const navegar = useNavigate()
  const { pathname } = useLocation()
  const panel = useRef<HTMLElement>(null)
  const cuerpo = useRef<HTMLDivElement>(null)
  const esAngosta = useConsultaMedios('(max-width: 720px)')
  const [expandida, setExpandida] = useState(false)

  // Informa al mapa cuánto tapa el panel.
  useLayoutEffect(() => {
    const elemento = panel.current
    if (!elemento) return
    const medir = () => {
      const caja = elemento.getBoundingClientRect()
      const alto = window.innerHeight
      usePanel.setState(
        esAngosta
          ? { izquierda: 0, abajo: Math.max(alto - caja.top, 0) }
          : { izquierda: Math.max(caja.right, 0), abajo: 0 },
      )
    }
    medir()
    const observador = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(medir)
    observador?.observe(elemento)
    window.addEventListener('resize', medir)
    return () => {
      observador?.disconnect()
      window.removeEventListener('resize', medir)
      usePanel.setState({ izquierda: 0, abajo: 0 })
    }
  }, [esAngosta])

  // Cada ficha nueva empieza arriba y su título recibe el foco: el lector de pantalla la anuncia.
  useEffect(() => {
    cuerpo.current?.scrollTo?.({ top: 0 })
    panel.current?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true })
  }, [pathname])

  useEffect(() => {
    const alPresionar = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') navegar('/')
    }
    window.addEventListener('keydown', alPresionar)
    return () => window.removeEventListener('keydown', alPresionar)
  }, [navegar])

  return (
    <aside
      ref={panel}
      className="panel-ficha"
      data-expandida={esAngosta && expandida ? '' : undefined}
      aria-label="Ficha"
    >
      <div className="panel-ficha__barra">
        {esAngosta && (
          <button
            type="button"
            className="panel-ficha__asa"
            aria-expanded={expandida}
            aria-label={expandida ? 'Reducir la ficha' : 'Ver la ficha completa'}
            onClick={() => setExpandida((actual) => !actual)}
          />
        )}
        <button
          type="button"
          className="panel-ficha__cerrar"
          aria-label="Cerrar la ficha"
          onClick={() => navegar('/')}
        >
          <Icono nombre="cerrar" tamano={18} />
        </button>
      </div>
      <div ref={cuerpo} className="panel-ficha__cuerpo">
        <Outlet />
      </div>
    </aside>
  )
}
