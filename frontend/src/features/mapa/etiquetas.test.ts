import { describe, expect, it } from 'vitest'
import { elegirEtiquetasVisibles, type CajaEnPantalla } from './etiquetas'

const caja = (id: string, importancia: number, izquierda: number, arriba = 0): CajaEnPantalla => ({
  id,
  importancia,
  izquierda,
  derecha: izquierda + 100,
  arriba,
  abajo: arriba + 30,
})

describe('elegirEtiquetasVisibles', () => {
  it('si dos etiquetas se pisan, queda la más importante', () => {
    const visibles = elegirEtiquetasVisibles([caja('secundaria', 2, 0), caja('principal', 1, 50)])
    expect([...visibles]).toEqual(['principal'])
  })

  it('a igual importancia gana la que va primero en la lista', () => {
    const visibles = elegirEtiquetasVisibles([caja('a', 1, 0), caja('b', 1, 40)])
    expect([...visibles]).toEqual(['a'])
  })

  it('las que no se tocan se muestran todas', () => {
    const visibles = elegirEtiquetasVisibles([
      caja('a', 1, 0),
      caja('b', 2, 200),
      caja('c', 3, 0, 60),
    ])
    expect(visibles.size).toBe(3)
  })
})
