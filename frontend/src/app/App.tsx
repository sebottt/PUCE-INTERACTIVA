import { useLayoutEffect, useRef } from 'react'
import { Link, Route, Routes } from 'react-router-dom'
import { Icono } from '@/compartido/componentes/Icono'
import { MarcaPuce } from '@/compartido/componentes/MarcaPuce'
import { Buscador } from '@/features/busqueda'
import {
  FichaLugar,
  FichaNoEncontrada,
  FichaServicio,
  FichaTramite,
  ListaLugares,
  PanelFicha,
} from '@/features/fichas'
import { usePanel } from '@/estado/panel'
import { MapaCampus } from '@/features/mapa'
import { useSincronizarSeleccion } from './useSincronizarSeleccion'
import './App.css'

/** Informa al mapa cuánto ocupa la barra de arriba (en teléfono son dos filas). */
function useMedirBarra() {
  const barra = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const elemento = barra.current
    if (!elemento) return
    const medir = () => {
      // La barra misma ocupa todo el ancho pero no se ve: cuentan la marca y el buscador.
      const piezas = [...elemento.children].map((pieza) => pieza.getBoundingClientRect())
      usePanel.setState({
        arriba: elemento.getBoundingClientRect().bottom,
        arribaDerecha: Math.max(0, ...piezas.map((pieza) => pieza.right)),
      })
    }
    medir()
    const observador = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(medir)
    observador?.observe(elemento)
    return () => observador?.disconnect()
  }, [])
  return barra
}

/** Pantalla principal: el mapa ocupa todo y los paneles flotan sobre él (RNF-03). */
export function App() {
  useSincronizarSeleccion()
  const barra = useMedirBarra()

  return (
    <div className="app">
      <h1 className="solo-lectores">PUCE Interactiva · Mapa del campus Santo Domingo</h1>
      <header ref={barra} className="app__barra">
        <Link className="app__marca" to="/" aria-label="PUCE Interactiva, inicio">
          <MarcaPuce />
        </Link>
        <div className="app__busqueda" role="search">
          <Buscador />
          <Link
            className="app__lista"
            to="/lista"
            aria-label="Ver todo como lista"
            title="Ver todo como lista"
          >
            <Icono nombre="lista" tamano={20} />
          </Link>
        </div>
      </header>
      <main className="app__contenido">
        <MapaCampus />
        <Routes>
          <Route path="/" element={null} />
          <Route element={<PanelFicha />}>
            <Route path="lugar/:slug" element={<FichaLugar />} />
            <Route path="servicio/:id" element={<FichaServicio />} />
            <Route path="tramite/:id" element={<FichaTramite />} />
            <Route path="lista" element={<ListaLugares />} />
            <Route path="*" element={<FichaNoEncontrada mensaje="No encontramos esta página" />} />
          </Route>
        </Routes>
      </main>
    </div>
  )
}
