import { describe, expect, it } from 'vitest'
import { Vector3 } from 'three'
import { IndiceColisiones } from './indiceColisiones'
import {
  CUERPO,
  VELOCIDAD,
  acercarAngulo,
  animacionPara,
  avanzar,
  direccionMundo,
  velocidadJoystick,
  velocidadTeclado,
} from './movimiento'

type Punto = [number, number, number]

/** Dos triángulos de un rectángulo horizontal a la altura `y`. */
function piso(x0: number, z0: number, x1: number, z1: number, y: number): number[] {
  return [x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z0, x1, y, z1, x0, y, z1]
}

/** Caja cerrada (doce triángulos) entre dos esquinas. */
function caja([x0, y0, z0]: Punto, [x1, y1, z1]: Punto): number[] {
  const cara = (a: Punto, b: Punto, c: Punto, d: Punto) => [...a, ...b, ...c, ...a, ...c, ...d]
  return [
    ...cara([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]),
    ...cara([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]),
    ...cara([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]),
    ...cara([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]),
    ...piso(x0, z0, x1, z1, y0),
    ...piso(x0, z0, x1, z1, y1),
  ]
}

const LIMITES = { minX: -20, minZ: -20, maxX: 20, maxZ: 20 }

/** Suelo a 0, un escalón de 0,3 m y un edificio de 6 m entre x = 4 y x = 8. */
function campusDePrueba() {
  const triangulos = [
    ...piso(-20, -20, 20, 20, 0),
    ...caja([-6, 0, -2], [-4, 0.3, 2]),
    ...caja([4, 0, -3], [8, 6, 3]),
  ]
  return new IndiceColisiones(Float32Array.from(triangulos), LIMITES, 4)
}

describe('IndiceColisiones', () => {
  const indice = campusDePrueba()

  it('encuentra el suelo y respeta la altura máxima', () => {
    expect(indice.suelo(0, 0, 1)).toBeCloseTo(0)
    expect(indice.suelo(-5, 0, 1)).toBeCloseTo(0.3)
    // El techo del edificio queda fuera de alcance: se ve el piso de abajo.
    expect(indice.suelo(6, 0, 1)).toBeCloseTo(0)
    expect(indice.suelo(6, 0, 10)).toBeCloseTo(6)
    expect(indice.suelo(50, 0, 1)).toBeNull()
  })

  it('detecta la pared más cercana de un tramo', () => {
    const choque = indice.primerChoque(new Vector3(0, 1, 0), new Vector3(10, 1, 0))
    expect(choque?.distancia).toBeCloseTo(4)
    expect(Math.abs(choque?.normal.x ?? 0)).toBeCloseTo(1)
    expect(indice.primerChoque(new Vector3(0, 1, 0), new Vector3(3, 1, 0))).toBeNull()
  })

  it('ignora el suelo salvo que se pidan todos los triángulos', () => {
    const desde = new Vector3(0, 1, 0)
    const hasta = new Vector3(0, -1, 0)
    expect(indice.primerChoque(desde, hasta)).toBeNull()
    expect(indice.primerChoque(desde, hasta, false)?.distancia).toBeCloseTo(1)
  })
})

describe('avanzar', () => {
  it('se detiene a un radio de la pared', () => {
    const indice = campusDePrueba()
    const pies = new Vector3(2, 0, 0)
    avanzar(indice, pies, new Vector3(5, 0, 0), 0.1)
    expect(pies.x).toBeCloseTo(4 - CUERPO.radio)
  })

  it('se desliza a lo largo de la pared al chocar en diagonal', () => {
    const indice = campusDePrueba()
    const pies = new Vector3(3, 0, 0)
    avanzar(indice, pies, new Vector3(2, 0, 2), 0.1)
    expect(pies.x).toBeLessThan(4)
    expect(pies.z).toBeGreaterThan(1)
  })

  it('sube un escalón bajo y baja de a poco', () => {
    const indice = campusDePrueba()
    const pies = new Vector3(-3, 0, 0)
    avanzar(indice, pies, new Vector3(-2, 0, 0), 0.1)
    expect(pies.y).toBeCloseTo(0.3)
    avanzar(indice, pies, new Vector3(-3, 0, 0), 0.01)
    expect(pies.y).toBeCloseTo(0.3 - CUERPO.caida * 0.01)
  })

  it('no sale de los límites del campus', () => {
    const indice = campusDePrueba()
    const pies = new Vector3(0, 0, 18)
    avanzar(indice, pies, new Vector3(0, 0, 10), 0.1)
    expect(pies.z).toBeLessThanOrEqual(LIMITES.maxZ - 1)
  })
})

describe('entrada y animación', () => {
  it('convierte la entrada en una dirección según el giro de la vista', () => {
    expect(direccionMundo(0, 1, 0).toArray()).toEqual([0, 0, 1])
    const derecha = direccionMundo(1, 0, 0)
    expect(derecha.x).toBeCloseTo(-1)
    const girada = direccionMundo(0, 1, Math.PI / 2)
    expect(girada.x).toBeCloseTo(1)
    expect(girada.z).toBeCloseTo(0)
    expect(direccionMundo(1, 1, 0).length()).toBeCloseTo(1)
  })

  it('con teclado camina y corre solo con Mayúsculas', () => {
    expect(velocidadTeclado(false)).toBe(VELOCIDAD.caminar)
    expect(velocidadTeclado(true)).toBe(VELOCIDAD.correr)
  })

  it('con joystick la velocidad depende del empuje', () => {
    expect(velocidadJoystick(0)).toBe(0)
    expect(velocidadJoystick(1)).toBe(VELOCIDAD.correr)
    expect(velocidadJoystick(0.6)).toBeLessThan(VELOCIDAD.caminar)
    expect(velocidadJoystick(0.85)).toBeCloseTo((VELOCIDAD.caminar * 0.85) / 0.9)
  })

  it('ajusta el ritmo de la animación a la velocidad', () => {
    expect(animacionPara(0).nombre).toBe('Reposo')
    expect(animacionPara(VELOCIDAD.caminar)).toEqual({ nombre: 'Caminar', ritmo: 1 })
    expect(animacionPara(VELOCIDAD.correr)).toEqual({ nombre: 'Correr', ritmo: 1 })
  })

  it('gira por el camino más corto', () => {
    expect(acercarAngulo(3, -3, 1)).toBeCloseTo(Math.PI * 2 - 3)
    expect(acercarAngulo(0, 1, 0.5)).toBeCloseTo(0.5)
  })
})
