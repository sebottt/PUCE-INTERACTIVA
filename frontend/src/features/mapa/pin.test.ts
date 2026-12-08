import { describe, expect, it } from 'vitest'
import { Box2, Vector2 } from 'three'
import { CENTRO_CABEZA, escalaEnPantalla, formaPin, PIN, posturaPin, rebote } from './pin'

describe('formaPin', () => {
  const puntos = formaPin().getPoints(64)
  const caja = new Box2().setFromPoints(puntos)

  it('va de la punta en el origen al borde de arriba en 1, centrada', () => {
    expect(caja.min.y).toBeCloseTo(0)
    expect(caja.max.y).toBeCloseTo(1)
    expect(caja.min.x).toBeCloseTo(-PIN.radio)
    expect(caja.max.x).toBeCloseTo(PIN.radio)
  })

  it('las rectas de la punta tocan la cabeza sin quiebre (son tangentes)', () => {
    const centro = new Vector2(0, CENTRO_CABEZA)
    const [punta, tangencia] = puntos
    expect(tangencia.distanceTo(centro)).toBeCloseTo(PIN.radio)
    const radio = tangencia.clone().sub(centro)
    const recta = tangencia.clone().sub(punta)
    expect(radio.dot(recta)).toBeCloseTo(0)
  })
})

describe('escalaEnPantalla', () => {
  it('crece con la distancia para que el pin mida lo mismo en pantalla', () => {
    const cerca = escalaEnPantalla(100, 35, 46, 900)
    expect(escalaEnPantalla(200, 35, 46, 900)).toBeCloseTo(cerca * 2)
  })

  it('a la distancia en que la vista mide 900 unidades de alto, 1 px es 1 unidad', () => {
    const distancia = 450 / Math.tan((35 * Math.PI) / 360)
    expect(escalaEnPantalla(distancia, 35, 46, 900)).toBeCloseTo(46)
  })

  it('con medidas inválidas no dibuja nada', () => {
    expect(escalaEnPantalla(Number.NaN, 35, 46, 900)).toBe(0)
    expect(escalaEnPantalla(100, 35, 46, 0)).toBe(0)
  })
})

describe('rebote', () => {
  it('empieza arriba, termina apoyado y no se sale de ese rango', () => {
    expect(rebote(0)).toBe(0)
    expect(rebote(1)).toBeCloseTo(1)
    expect(rebote(-1)).toBe(0)
    expect(rebote(2)).toBeCloseTo(1)
    for (let t = 0; t <= 1; t += 0.01) {
      expect(rebote(t)).toBeGreaterThanOrEqual(0)
      expect(rebote(t)).toBeLessThanOrEqual(1 + 1e-9)
    }
  })
})

describe('posturaPin', () => {
  it('queda derecho con la cámara baja y se recuesta al mirar desde arriba', () => {
    expect(posturaPin(Math.PI / 6).inclinacion).toBe(0)
    expect(posturaPin(Math.PI / 4).inclinacion).toBe(0)
    const cenital = posturaPin(Math.PI / 2).inclinacion
    // Recostado, el frente sigue mirando a la cámara con un ángulo de 45° como mucho.
    expect(Math.PI / 2 - cenital).toBeCloseTo(Math.PI / 4)
  })

  it('se estira lo que el ángulo lo acorta en pantalla', () => {
    expect(posturaPin(0).alargue).toBeCloseTo(1)
    expect(posturaPin(Math.PI / 6).alargue).toBeCloseTo(1 / Math.cos(Math.PI / 6))
    expect(posturaPin(Math.PI / 2).alargue).toBeCloseTo(Math.SQRT2)
  })
})
