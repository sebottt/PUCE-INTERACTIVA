import { describe, expect, it } from 'vitest'
import { Box3, Vector3 } from 'three'
import { generarArboles } from './entorno'

const terreno = new Box3(new Vector3(-280, 0, -80), new Vector3(282, 0, 79))

describe('generarArboles', () => {
  it('nunca pone árboles dentro del terreno del campus', () => {
    for (const { x, z } of generarArboles(terreno)) {
      const dentro = x > -280 && x < 282 && z > -80 && z < 79
      expect(dentro).toBe(false)
    }
  })

  it('sale igual en cada visita (misma semilla, mismo bosque)', () => {
    expect(generarArboles(terreno)).toEqual(generarArboles(terreno))
  })

  it('el bosque de atrás es más denso que el de adelante', () => {
    const arboles = generarArboles(terreno)
    const atras = arboles.filter((a) => a.z < terreno.min.z).length
    const adelante = arboles.filter((a) => a.z > terreno.max.z).length
    expect(atras).toBeGreaterThan(adelante)
  })
})
