import { describe, expect, it } from 'vitest'
import { elegirEtiquetasVisibles, type CajaEnPantalla, quedaBajoLaInterfaz } from './etiquetas'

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

describe('quedaBajoLaInterfaz', () => {
  const enPantalla = (izquierda: number, arriba: number, abajo = arriba + 30) => ({
    id: 'x',
    importancia: 1,
    izquierda,
    derecha: izquierda + 100,
    arriba,
    abajo,
  })
  // Computadora: barra de 84 px de alto que llega hasta x = 680 y ficha hasta x = 420.
  const computadora = { barraAbajo: 84, barraDerecha: 680, panelDerecha: 0, panelAbajo: 0 }

  it('oculta lo que cae debajo de la barra, pero no a su derecha', () => {
    expect(quedaBajoLaInterfaz(enPantalla(500, 40), computadora, 900)).toBe(true)
    expect(quedaBajoLaInterfaz(enPantalla(900, 40), computadora, 900)).toBe(false)
    expect(quedaBajoLaInterfaz(enPantalla(500, 200), computadora, 900)).toBe(false)
  })

  it('oculta lo que cae debajo de la ficha lateral', () => {
    const conFicha = { ...computadora, panelDerecha: 420 }
    expect(quedaBajoLaInterfaz(enPantalla(380, 300), conFicha, 900)).toBe(true)
    expect(quedaBajoLaInterfaz(enPantalla(440, 300), conFicha, 900)).toBe(false)
  })

  it('en teléfono, oculta lo que toca la hoja de abajo', () => {
    const telefono = { barraAbajo: 130, barraDerecha: 390, panelDerecha: 0, panelAbajo: 400 }
    expect(quedaBajoLaInterfaz(enPantalla(100, 420, 460), telefono, 844)).toBe(true)
    expect(quedaBajoLaInterfaz(enPantalla(100, 300, 400), telefono, 844)).toBe(false)
  })
})
