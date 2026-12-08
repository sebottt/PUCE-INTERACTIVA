import { describe, expect, it, vi } from 'vitest'
import { CameraControlsImpl } from '@react-three/drei'
import * as THREE from 'three'
import { Box3, PerspectiveCamera, Vector3 } from 'three'
import {
  configurarControles,
  encuadrarCampus,
  LIMITES_CAMARA,
  moverConTeclado,
  nivelDeDetalle,
  PASOS,
  polarMaximoPara,
  restablecerVista,
} from './camara'

function controlesFalsos(posicion = { x: 0, y: 100, z: 100 }) {
  return {
    distance: 100,
    azimuthAngle: 0,
    polarAngle: 1,
    camera: { position: posicion },
    forward: vi.fn(),
    truck: vi.fn(),
    rotate: vi.fn(),
    dolly: vi.fn(),
    reset: vi.fn(),
  }
}
const comoControles = (falsos: ReturnType<typeof controlesFalsos>) =>
  falsos as unknown as CameraControlsImpl

describe('restablecerVista', () => {
  it('vuelve con transición cuando la cámara está bien', () => {
    const falsos = controlesFalsos()
    restablecerVista(comoControles(falsos))
    expect(falsos.reset).toHaveBeenCalledWith(true)
  })

  it('salta de inmediato si la cámara quedó con valores no numéricos', () => {
    const falsos = controlesFalsos({ x: Number.NaN, y: 100, z: 100 })
    restablecerVista(comoControles(falsos))
    expect(falsos.reset).toHaveBeenCalledWith(false)
  })
})

describe('moverConTeclado', () => {
  it('las flechas desplazan en proporción a la distancia', () => {
    const falsos = controlesFalsos()
    const paso = 100 * PASOS.desplazamiento
    expect(moverConTeclado(comoControles(falsos), 'ArrowUp', false)).toBe(true)
    expect(falsos.forward).toHaveBeenLastCalledWith(paso, true)
    moverConTeclado(comoControles(falsos), 'ArrowLeft', false)
    expect(falsos.truck).toHaveBeenLastCalledWith(-paso, 0, true)
  })

  it('Mayúsculas con flecha gira en lugar de desplazar', () => {
    const falsos = controlesFalsos()
    moverConTeclado(comoControles(falsos), 'ArrowRight', true)
    expect(falsos.rotate).toHaveBeenCalledWith(-PASOS.giro, 0, true)
    expect(falsos.truck).not.toHaveBeenCalled()
  })

  it('ignora las teclas que no son del mapa', () => {
    expect(moverConTeclado(comoControles(controlesFalsos()), 'a', false)).toBe(false)
  })
})

describe('nivelDeDetalle', () => {
  it('muestra más etiquetas cuanto más cerca está la cámara', () => {
    expect(nivelDeDetalle(500)).toBe(1)
    expect(nivelDeDetalle(250)).toBe(2)
    expect(nivelDeDetalle(80)).toBe(3)
  })
})

describe('límite de desplazamiento', () => {
  // Reproduce la cámara «perdida»: con el objetivo a ras del suelo y un resto de coma flotante
  // en la altura, un desplazamiento horizontal no puede mandar la cámara al infinito.
  it('desplazar junto al suelo deja la cámara en valores finitos', async () => {
    CameraControlsImpl.install({ THREE })
    const camara = new PerspectiveCamera(35, 16 / 9, 1, 3000)
    const controles = new CameraControlsImpl(camara, document.createElement('div'))
    configurarControles(controles)
    await encuadrarCampus(
      controles,
      {
        nucleo: new Box3(new Vector3(-100, 0, -60), new Vector3(100, 30, 60)),
        terreno: new Box3(new Vector3(-300, 0, -200), new Vector3(300, 10, 200)),
      },
      false,
    )
    await controles.setTarget(10, 1e-17, 5, false)

    await controles.moveTo(15, 1e-17, 5, false)
    controles.update(1 / 60)

    const objetivo = controles.getTarget(new Vector3())
    expect([objetivo.x, objetivo.y, objetivo.z].every(Number.isFinite)).toBe(true)
    const { x, y, z } = camara.position
    expect([x, y, z].every(Number.isFinite)).toBe(true)
    controles.disconnect()
  })
})

describe('altura mínima de la cámara', () => {
  it('de lejos deja inclinar hasta el máximo; de cerca obliga a mirar más desde arriba', () => {
    expect(polarMaximoPara(500)).toBe(LIMITES_CAMARA.polarMaximo)
    const cerca = polarMaximoPara(LIMITES_CAMARA.distanciaMinima)
    expect(cerca).toBeLessThan(LIMITES_CAMARA.polarMaximo)
    expect(LIMITES_CAMARA.distanciaMinima * Math.cos(cerca)).toBeCloseTo(
      LIMITES_CAMARA.alturaMinima,
    )
  })

  it('con una distancia inválida mira desde arriba', () => {
    expect(polarMaximoPara(Number.NaN)).toBe(0)
    expect(polarMaximoPara(0)).toBe(0)
  })

  // Reproduce la cámara metida en un techo: inclinada al máximo y acercada con la rueda.
  it('al acercarse inclinada, la cámara sube y no entra a los edificios', async () => {
    CameraControlsImpl.install({ THREE })
    const camara = new PerspectiveCamera(35, 16 / 9, 1, 3000)
    const controles = new CameraControlsImpl(camara, document.createElement('div'))
    configurarControles(controles)
    await controles.rotatePolarTo(LIMITES_CAMARA.polarMaximo, false)
    await controles.dollyTo(LIMITES_CAMARA.distanciaMinima, false)

    for (let i = 0; i < 600; i++) controles.update(1 / 60)

    expect(camara.position.y).toBeGreaterThanOrEqual(LIMITES_CAMARA.alturaMinima - 0.1)
    controles.disconnect()
  })
})
