import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { Buscador } from './Buscador'

function Ubicacion() {
  return <output data-testid="ubicacion">{useLocation().pathname}</output>
}

function montar() {
  const usuario = userEvent.setup()
  render(
    <MemoryRouter>
      <Buscador />
      <Ubicacion />
    </MemoryRouter>,
  )
  return { usuario, campo: screen.getByRole('combobox', { name: 'Buscar en el campus' }) }
}

describe('Buscador', () => {
  it('muestra los resultados agrupados mientras se escribe', async () => {
    const { usuario, campo } = montar()
    await usuario.type(campo, 'certificado')

    expect(campo).toHaveAttribute('aria-expanded', 'true')
    const lista = screen.getByRole('listbox', { name: 'Resultados de la búsqueda' })
    expect(within(lista).getByRole('group', { name: /Trámites · 3/ })).toBeInTheDocument()
    expect(within(lista).getByRole('option', { name: /Certificado de notas/ })).toBeInTheDocument()
  })

  it('con las flechas y Enter abre la ficha elegida', async () => {
    const { usuario, campo } = montar()
    await usuario.type(campo, 'aula magna')
    await usuario.keyboard('{ArrowDown}')
    expect(campo).toHaveAttribute('aria-activedescendant')
    await usuario.keyboard('{Enter}')

    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/lugar/aula-magna')
    expect(campo).toHaveAttribute('aria-expanded', 'false')
  })

  it('con un clic abre la ficha del resultado', async () => {
    const { usuario, campo } = montar()
    await usuario.type(campo, 'reservar')
    await usuario.click(screen.getByRole('option', { name: /Reservar una práctica/ }))
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/tramite/reserva-simulacion')
  })

  it('sin coincidencias lo dice, conserva el texto y ofrece lo más buscado', async () => {
    const { usuario, campo } = montar()
    await usuario.type(campo, 'piscina')

    expect(screen.getByText('No encontramos «piscina»')).toBeInTheDocument()
    expect(campo).toHaveValue('piscina')
    expect(screen.getByRole('group', { name: 'Lo más buscado' })).toBeInTheDocument()
  })

  it('propone una corrección que sí encuentra algo', async () => {
    const { usuario, campo } = montar()
    await usuario.type(campo, 'nitaz')
    await usuario.click(screen.getByRole('button', { name: 'notas' }))

    expect(campo).toHaveValue('notas')
    expect(screen.getByRole('option', { name: /Certificado de notas/ })).toBeInTheDocument()
  })

  it('Escape cierra la lista y, otra vez, borra el texto', async () => {
    const { usuario, campo } = montar()
    await usuario.type(campo, 'aulario')
    await usuario.keyboard('{Escape}')
    expect(campo).toHaveAttribute('aria-expanded', 'false')
    expect(campo).toHaveValue('aulario')
    await usuario.keyboard('{Escape}')
    expect(campo).toHaveValue('')
  })
})
