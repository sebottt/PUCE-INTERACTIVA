import { describe, expect, it } from 'vitest'
import { describirDias, describirHorario, estaAbierto } from './horario'

const OFICINA = { dias: [1, 2, 3, 4, 5], abre: '08:00', cierra: '17:00' }

describe('horario', () => {
  it('describe los días como se dicen', () => {
    expect(describirDias([1, 2, 3, 4, 5])).toBe('Lunes a viernes')
    expect(describirDias([1, 3, 5])).toBe('Lunes, miércoles y viernes')
    expect(describirDias([6])).toBe('Sábado')
    expect(describirDias([6, 0])).toBe('Domingo y sábado')
  })

  it('describe el horario completo', () => {
    expect(describirHorario(OFICINA)).toBe('Lunes a viernes, 08:00 – 17:00')
  })

  it('sabe si está abierto: la hora de cierre ya cuenta como cerrado', () => {
    // 8 de diciembre de 2026 es martes
    expect(estaAbierto(OFICINA, new Date(2026, 11, 8, 10, 30))).toBe(true)
    expect(estaAbierto(OFICINA, new Date(2026, 11, 8, 7, 59))).toBe(false)
    expect(estaAbierto(OFICINA, new Date(2026, 11, 8, 17, 0))).toBe(false)
    // 12 de diciembre de 2026 es sábado
    expect(estaAbierto(OFICINA, new Date(2026, 11, 12, 10, 0))).toBe(false)
  })
})
