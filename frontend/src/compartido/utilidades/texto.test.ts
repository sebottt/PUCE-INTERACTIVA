import { describe, expect, it } from 'vitest'
import { aSlug, distanciaEdicion, normalizar, palabras } from './texto'

describe('texto', () => {
  it('normaliza sin tildes y en minúsculas', () => {
    expect(normalizar('Secretaría Académica')).toBe('secretaria academica')
    expect(normalizar('ÑANDÚ')).toBe('nandu')
  })

  it('separa palabras sin signos', () => {
    expect(palabras('Edificio 5 · planta baja, aulas')).toEqual([
      'edificio',
      '5',
      'planta',
      'baja',
      'aulas',
    ])
  })

  it('crea direcciones legibles', () => {
    expect(aSlug('Aulario 2')).toBe('aulario-2')
    expect(aSlug('Cancha de fútbol')).toBe('cancha-de-futbol')
  })

  it('cuenta los errores de escritura', () => {
    expect(distanciaEdicion('certifcado', 'certificado')).toBe(1)
    expect(distanciaEdicion('secertaria', 'secretaria')).toBe(1) // letras intercambiadas
    expect(distanciaEdicion('aula', 'aula')).toBe(0)
    expect(distanciaEdicion('', 'abc')).toBe(3)
    expect(distanciaEdicion('piscina', 'pileta')).toBeGreaterThan(2)
  })
})
