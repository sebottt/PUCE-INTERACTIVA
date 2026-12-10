import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { useSeleccion } from '@/estado/seleccion'
import { App } from './App'

function Ubicacion() {
  return <output data-testid="ubicacion">{useLocation().pathname}</output>
}

function montar(ruta = '/') {
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <App />
      <Ubicacion />
    </MemoryRouter>,
  )
}

describe('App', () => {
  // Sin WebGL el mapa muestra su aviso: así la prueba no necesita una GPU.
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  })
  afterEach(() => {
    vi.restoreAllMocks()
    act(() => useSeleccion.setState({ seleccionado: null }))
  })

  it('se muestra con su título, la marca y el buscador', () => {
    montar()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Mapa del campus')
    expect(screen.getByRole('link', { name: 'PUCE Interactiva, inicio' })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Buscar en el campus' })).toBeInTheDocument()
  })

  it('sin 3D avisa con claridad y ofrece el contenido en texto (RNF-08)', () => {
    montar()
    const aviso = screen.getByRole('alert')
    expect(aviso).toHaveTextContent('no puede mostrar el mapa 3D')
    expect(screen.getAllByRole('link', { name: /Ver todo como lista/ })[0]).toHaveAttribute(
      'href',
      '/lista',
    )
  })

  it('abrir una ficha selecciona su lugar en el mapa', () => {
    montar('/tramite/reserva-simulacion')
    expect(useSeleccion.getState().seleccionado).toBe('EDIF_04')
  })

  it('tocar un lugar en el mapa abre su ficha, y tocar el suelo la cierra', () => {
    montar()
    act(() => useSeleccion.getState().seleccionar('EDIF_03'))
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/lugar/aula-magna')
    expect(
      screen.getByRole('heading', { level: 2, name: /Aula magna Fernando Rielo/ }),
    ).toBeInTheDocument()

    act(() => useSeleccion.getState().seleccionar(null))
    expect(screen.getByTestId('ubicacion')).toHaveTextContent(/^\/$/)
  })
})
