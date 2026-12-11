import { describe, expect, it } from 'vitest'
import { MATERIALES_CAMPUS, PALETA, sombra, tinte } from './materiales'

describe('tintes de la paleta', () => {
  it('con fuerza 1 devuelve el color de la paleta tal cual', () => {
    expect(tinte(PALETA.azul, 1)).toBe('#164284')
    expect(sombra(PALETA.verde, 1)).toBe('#00853c')
  })

  it('con fuerza 0 llega a blanco o a negro', () => {
    expect(tinte(PALETA.azul, 0)).toBe('#ffffff')
    expect(sombra(PALETA.azul, 0)).toBe('#000000')
  })

  it('mezcla en sRGB, como un color con transparencia sobre blanco', () => {
    // #164284 al 50 % sobre blanco: (255 + 22) / 2 = 138.5 → 0x8b
    expect(tinte(PALETA.azul, 0.5)).toBe('#8ba1c2')
  })

  it('todos los materiales del modelo tienen un color hexadecimal válido', () => {
    for (const { color } of Object.values(MATERIALES_CAMPUS)) {
      expect(color).toMatch(/^#[0-9a-f]{6}$/)
    }
  })
})
