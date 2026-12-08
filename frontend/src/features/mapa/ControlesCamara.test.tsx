import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { CameraControlsImpl } from '@react-three/drei'
import { PASOS } from './camara'
import { ControlesCamara } from './ControlesCamara'

function controlesFalsos() {
  return {
    distance: 200,
    azimuthAngle: 0,
    polarAngle: 1,
    camera: { position: { x: 0, y: 100, z: 100 } },
    dolly: vi.fn(),
    rotate: vi.fn(),
    reset: vi.fn(),
  }
}

describe('ControlesCamara', () => {
  it('desactiva los botones mientras el mapa carga', () => {
    render(<ControlesCamara controles={null} />)
    for (const boton of screen.getAllByRole('button')) expect(boton).toBeDisabled()
  })

  it('acerca, aleja, gira y restablece con transición', async () => {
    const usuario = userEvent.setup()
    const falsos = controlesFalsos()
    render(<ControlesCamara controles={falsos as unknown as CameraControlsImpl} />)

    await usuario.click(screen.getByRole('button', { name: 'Acercar' }))
    expect(falsos.dolly).toHaveBeenLastCalledWith(200 * PASOS.zoom, true)

    await usuario.click(screen.getByRole('button', { name: 'Alejar' }))
    expect(falsos.dolly).toHaveBeenLastCalledWith(-200 * PASOS.zoom, true)

    await usuario.click(screen.getByRole('button', { name: 'Girar la vista' }))
    expect(falsos.rotate).toHaveBeenCalledWith(PASOS.giro, 0, true)

    await usuario.click(screen.getByRole('button', { name: 'Restablecer la vista' }))
    expect(falsos.reset).toHaveBeenCalledWith(true)
  })
})
