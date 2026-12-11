import { afterEach, describe, expect, it } from 'vitest'
import {
  BoxGeometry,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Raycaster,
  Vector3,
  type Intersection,
} from 'three'
import { useRecorrido } from '@/estado/recorrido'
import { destinoDe, esSueloCaminable, giroHacia } from './partida'

function malla(geometria: BoxGeometry | PlaneGeometry, material: string) {
  return new Mesh(geometria, new MeshBasicMaterial({ name: material }))
}

/** Rayo vertical desde arriba sobre (x, z). */
function golpesDesdeArriba(objetos: Mesh[], x: number, z: number): Intersection[] {
  for (const objeto of objetos) objeto.updateMatrixWorld(true)
  const rayo = new Raycaster(new Vector3(x, 100, z), new Vector3(0, -1, 0))
  return rayo.intersectObjects(objetos, true)
}

describe('esSueloCaminable', () => {
  it('acepta pisos horizontales y rechaza techos, árboles y paredes', () => {
    expect(esSueloCaminable('M_Calle', 1)).toBe(true)
    expect(esSueloCaminable('M_AreaVerde', 0.95)).toBe(true)
    expect(esSueloCaminable('M_Cubierta', 1)).toBe(false)
    expect(esSueloCaminable('M_Arbol', 1)).toBe(false)
    expect(esSueloCaminable('M_Calle', 0.2)).toBe(false)
  })
})

describe('giroHacia', () => {
  it('usa el mismo giro que la cámara del recorrido (0 mira a +Z)', () => {
    expect(giroHacia(0, 1)).toBeCloseTo(0)
    expect(giroHacia(1, 0)).toBeCloseTo(Math.PI / 2)
  })
})

describe('destinoDe', () => {
  const suelo = malla(new PlaneGeometry(40, 40), 'M_Calle')
  suelo.rotation.x = -Math.PI / 2
  const edificio = malla(new BoxGeometry(4, 6, 4), 'M_Edificio')
  edificio.position.set(10, 3, 0)

  it('es válido sobre la calle, a la altura del suelo', () => {
    const destino = destinoDe(golpesDesdeArriba([suelo, edificio], 0, 0), 1)
    expect(destino).toMatchObject({ x: 0, z: 0, giro: 1, valido: true })
    expect(destino?.y).toBeCloseTo(0)
  })

  it('no es válido sobre el techo de un edificio', () => {
    const destino = destinoDe(golpesDesdeArriba([suelo, edificio], 10, 0), 0)
    expect(destino?.valido).toBe(false)
    expect(destino?.y).toBeCloseTo(6)
  })

  it('ignora lo oculto y devuelve null si no toca nada', () => {
    edificio.visible = false
    expect(destinoDe(golpesDesdeArriba([suelo, edificio], 10, 0), 0)?.valido).toBe(true)
    edificio.visible = true
    expect(destinoDe(golpesDesdeArriba([suelo], 100, 0), 0)).toBeNull()
  })
})

describe('estado del recorrido', () => {
  afterEach(() => useRecorrido.setState({ activo: false, partida: null }))

  it('al entrar sin punto, aparece donde quedó la vez anterior', () => {
    const { entrar, salir, recordar } = useRecorrido.getState()
    entrar({ x: 1, z: 2, giro: 0 })
    recordar({ x: 5, y: 0, z: 6, giro: 1 })
    salir()
    entrar()
    expect(useRecorrido.getState().partida).toEqual({ x: 5, y: 0, z: 6, giro: 1 })
  })

  it('al terminar de arrastrar se borra el destino', () => {
    const { arrastrar, marcarDestino } = useRecorrido.getState()
    arrastrar({ x: 10, y: 10 })
    marcarDestino({ x: 0, y: 0, z: 0, giro: 0, valido: true })
    arrastrar(null)
    expect(useRecorrido.getState()).toMatchObject({ arrastre: null, destino: null })
  })
})
