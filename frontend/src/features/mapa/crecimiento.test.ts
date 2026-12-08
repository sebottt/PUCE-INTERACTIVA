import { describe, expect, it } from 'vitest'
import {
  CLAVE_INTRO,
  EDIFICIOS_QUE_CRECEN,
  INTRO,
  alturaElastica,
  anchoElastico,
  debeAnimarIntro,
  escalaEdificio,
  introTerminada,
  marcarIntroVista,
  retrasosDesdeCentro,
} from './crecimiento'

function almacenEnMemoria() {
  const datos = new Map<string, string>()
  return {
    getItem: (clave: string) => datos.get(clave) ?? null,
    setItem: (clave: string, valor: string) => void datos.set(clave, valor),
  }
}

describe('alturaElastica', () => {
  it('empieza en el suelo y termina exactamente en su altura', () => {
    expect(alturaElastica(-0.5)).toBe(0)
    expect(alturaElastica(0)).toBe(0)
    expect(alturaElastica(1)).toBe(1)
    expect(alturaElastica(2)).toBe(1)
    expect(alturaElastica(0.999)).toBeCloseTo(1, 2)
  })

  it('se pasa de su altura una sola vez y con mesura, como gelatina', () => {
    const muestras = Array.from({ length: 101 }, (_, i) => alturaElastica(i / 100))
    const maximo = Math.max(...muestras)
    expect(maximo).toBeGreaterThan(1.08)
    expect(maximo).toBeLessThan(1.2)
    // Después del primer rebote ya no vuelve a pasar del 3 %.
    expect(Math.max(...muestras.slice(50))).toBeLessThan(1.03)
  })
})

describe('anchoElastico', () => {
  it('se ensancha al aplastarse y se adelgaza al estirarse, dentro de un límite', () => {
    expect(anchoElastico(1)).toBe(1)
    expect(anchoElastico(0.5)).toBeGreaterThan(1)
    expect(anchoElastico(1.13)).toBeLessThan(1)
    expect(anchoElastico(0)).toBeLessThanOrEqual(1.12)
    expect(anchoElastico(5)).toBeGreaterThanOrEqual(0.92)
  })
})

describe('escalaEdificio', () => {
  it('espera su turno y luego crece', () => {
    expect(escalaEdificio(0.2, 0.3).altura).toBe(0)
    expect(escalaEdificio(0.5, 0.3).altura).toBeGreaterThan(0)
    expect(escalaEdificio(0.3 + INTRO.crecer, 0.3)).toEqual({ altura: 1, ancho: 1 })
  })

  it('la entrada completa dura alrededor de un segundo y medio', () => {
    expect(introTerminada(INTRO.crecer + INTRO.escalonado - 0.01)).toBe(false)
    expect(introTerminada(INTRO.crecer + INTRO.escalonado)).toBe(true)
    expect(INTRO.crecer + INTRO.escalonado).toBeLessThanOrEqual(1.6)
  })
})

describe('retrasosDesdeCentro', () => {
  it('ordena del centro hacia afuera y reparte el escalonado parejo', () => {
    const centro = { x: 0, z: 0 }
    const puntos = [
      { x: 300, z: 0 },
      { x: 0, z: 5 },
      { x: -40, z: 0 },
    ]
    expect(retrasosDesdeCentro(puntos, centro)).toEqual([INTRO.escalonado, 0, INTRO.escalonado / 2])
  })

  it('con un solo edificio no hay espera', () => {
    expect(retrasosDesdeCentro([{ x: 9, z: 9 }], { x: 0, z: 0 })).toEqual([0])
  })
})

describe('debeAnimarIntro', () => {
  it('se ve la primera vez de la pestaña y no al recargar', () => {
    const almacen = almacenEnMemoria()
    expect(debeAnimarIntro(almacen, false)).toBe(true)
    marcarIntroVista(almacen)
    expect(almacen.getItem(CLAVE_INTRO)).toBe('vista')
    expect(debeAnimarIntro(almacen, false)).toBe(false)
  })

  it('nunca se anima si la persona pidió reducir el movimiento', () => {
    expect(debeAnimarIntro(almacenEnMemoria(), true)).toBe(false)
  })

  it('un almacenamiento bloqueado no rompe el mapa', () => {
    const roto = {
      getItem: () => {
        throw new Error('bloqueado')
      },
      setItem: () => {
        throw new Error('bloqueado')
      },
    }
    expect(debeAnimarIntro(roto, false)).toBe(true)
    expect(() => marcarIntroVista(roto)).not.toThrow()
    expect(debeAnimarIntro(null, false)).toBe(true)
  })
})

describe('EDIFICIOS_QUE_CRECEN', () => {
  it('incluye edificios y cubiertas, no el suelo, los árboles ni los parqueaderos', () => {
    for (const nombre of ['EDIF_01', 'QUIOSCO_INGRESO', 'PORCHE_AULA_MAGNA', 'GARITA_PARQUEADERO'])
      expect(EDIFICIOS_QUE_CRECEN.test(nombre)).toBe(true)
    for (const nombre of ['Terreno_Relieve', 'Arbol_12', 'Parqueadero_Arbolado', 'Plaza_Academica'])
      expect(EDIFICIOS_QUE_CRECEN.test(nombre)).toBe(false)
  })
})
