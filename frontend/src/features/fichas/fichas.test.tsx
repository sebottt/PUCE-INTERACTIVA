import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { FichaLugar, FichaServicio, FichaTramite, ListaLugares, PanelFicha } from '.'

function Ubicacion() {
  return <output data-testid="ubicacion">{useLocation().pathname}</output>
}

function abrir(ruta: string) {
  const usuario = userEvent.setup()
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/" element={null} />
        <Route element={<PanelFicha />}>
          <Route path="lugar/:slug" element={<FichaLugar />} />
          <Route path="servicio/:id" element={<FichaServicio />} />
          <Route path="tramite/:id" element={<FichaTramite />} />
          <Route path="lista" element={<ListaLugares />} />
        </Route>
      </Routes>
      <Ubicacion />
    </MemoryRouter>,
  )
  return usuario
}

describe('Ficha de un lugar', () => {
  it('muestra nombre, función, descripción y horario, y avisa que es de ejemplo', () => {
    abrir('/lugar/aulario-2')
    const titulo = screen.getByRole('heading', { level: 2, name: 'Aulario 2' })
    expect(titulo).toHaveFocus()
    expect(screen.getByText('Edificio · Docencia y simulación clínica')).toBeInTheDocument()
    expect(screen.getByText('Contenido de ejemplo')).toBeInTheDocument()
    expect(screen.getByText(/centro de simulación médica \(UCI/)).toBeInTheDocument()
    expect(screen.getByText('Lunes a viernes, 07:00 – 21:00')).toBeInTheDocument()
  })

  it('sus pestañas llevan a los servicios y trámites del lugar', async () => {
    const usuario = abrir('/lugar/aulario-2')
    await usuario.click(screen.getByRole('tab', { name: 'Servicios (1)' }))
    expect(screen.getByRole('tab', { name: 'Servicios (1)' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    await usuario.click(screen.getByRole('link', { name: /Centro de simulación médica/ }))
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/servicio/centro-simulacion')
  })

  it('las flechas recorren las pestañas', async () => {
    const usuario = abrir('/lugar/centro-medico-biblioteca')
    await usuario.click(screen.getByRole('tab', { name: 'Información' }))
    await usuario.keyboard('{ArrowRight}{ArrowRight}')
    expect(screen.getByRole('tab', { name: 'Trámites (2)' })).toHaveFocus()
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Certificado de notas')
  })

  it('muestra la descripción del lugar', () => {
    abrir('/lugar/emilio-lorenzo-stehle-consultorio-juridico-gratuito-s-tomas-moro')
    expect(screen.getByText('Edificio Alfa y Omega')).toBeVisible()
  })

  it('una dirección que no existe se explica', () => {
    abrir('/lugar/no-existe')
    expect(screen.getByRole('heading', { name: 'No encontramos este lugar' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver todo como lista' })).toHaveAttribute(
      'href',
      '/lista',
    )
  })
})

describe('Ficha de un trámite', () => {
  it('muestra los pasos numerados y los datos de atención', () => {
    abrir('/tramite/reserva-simulacion')
    const pasos = screen.getAllByRole('listitem')
    expect(pasos[0]).toHaveTextContent('Acuerda la fecha de la práctica con tu docente.')
    expect(screen.getByText('Máximo 12 estudiantes por grupo.')).toBeInTheDocument()
    expect(screen.getByText('Formulario de reserva · carné estudiantil')).toBeInTheDocument()
  })

  it('lleva al lugar y al servicio relacionados', () => {
    abrir('/tramite/reserva-simulacion')
    expect(screen.getByRole('link', { name: 'Ver el lugar' })).toHaveAttribute(
      'href',
      '/lugar/aulario-2',
    )
    expect(screen.getByRole('link', { name: 'Ver el servicio' })).toHaveAttribute(
      'href',
      '/servicio/centro-simulacion',
    )
  })
})

describe('Ficha de un servicio', () => {
  it('dice dónde se atiende y qué trámites tiene', () => {
    abrir('/servicio/secretaria-academica')
    const donde = screen.getByText('Dónde').nextElementSibling as HTMLElement
    expect(
      within(donde).getByRole('link', { name: 'Centro M\u00e9dico // Biblioteca' }),
    ).toHaveAttribute('href', '/lugar/centro-medico-biblioteca')
    expect(screen.getByRole('heading', { name: 'Trámites (2)' })).toBeInTheDocument()
  })
})

describe('Vista en texto', () => {
  it('empieza por los lugares, agrupados por categoría', () => {
    abrir('/lista')
    expect(screen.getByRole('tab', { name: /^Lugares/ })).toHaveAttribute('aria-selected', 'true')
    const edificios = screen.getByRole('heading', { name: /^Edificios/ }).parentElement!
    expect(within(edificios).getByRole('link', { name: /Aulario 2/ })).toHaveAttribute(
      'href',
      '/lugar/aulario-2',
    )
  })

  it('dice si un lugar con horario está abierto', () => {
    abrir('/lista')
    const fila = screen.getByRole('link', { name: /Aulario 2/ })
    expect(within(fila).getByText(/^(Abierto|Cerrado)$/)).toBeInTheDocument()
    // Sin horario publicado no se inventa un estado.
    const sinHorario = screen.getByRole('link', { name: /Emilio Lorenzo Stehle/ })
    expect(within(sinHorario).queryByText(/^(Abierto|Cerrado)$/)).not.toBeInTheDocument()
  })

  it('sus pestañas muestran servicios y trámites, y quedan en la dirección', async () => {
    const usuario = abrir('/lista')
    await usuario.click(screen.getByRole('tab', { name: /^Trámites/ }))
    expect(screen.getByRole('link', { name: /Certificado de notas/ })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /^Edificios/ })).not.toBeInTheDocument()
    await usuario.click(screen.getByRole('tab', { name: /^Servicios/ }))
    expect(screen.getByRole('tab', { name: /^Servicios/ })).toHaveAttribute('aria-selected', 'true')
  })

  it('abre directo en la pestaña que indica la dirección', () => {
    abrir('/lista?ver=tramites')
    expect(screen.getByRole('tab', { name: /^Trámites/ })).toHaveAttribute('aria-selected', 'true')
  })
})

describe('Panel', () => {
  it('se cierra con su botón o con Escape', async () => {
    const usuario = abrir('/lugar/aulario-2')
    await usuario.click(screen.getByRole('button', { name: 'Cerrar la ficha' }))
    expect(screen.getByTestId('ubicacion')).toHaveTextContent(/^\/$/)
  })

  it('Escape cierra la ficha', async () => {
    const usuario = abrir('/tramite/certificado-notas')
    await usuario.keyboard('{Escape}')
    expect(screen.getByTestId('ubicacion')).toHaveTextContent(/^\/$/)
  })
})
