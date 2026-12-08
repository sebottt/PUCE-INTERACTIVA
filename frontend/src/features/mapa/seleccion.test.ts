import { Group, Mesh } from 'three'
import { describe, expect, it } from 'vitest'
import { PALETA } from './materiales'
import { colorResaltado, esToque, IDS_LUGARES, lugarDeObjeto } from './seleccion'

describe('lugarDeObjeto', () => {
  it('sube por los padres hasta el objeto que es un lugar', () => {
    const edificio = new Group()
    edificio.name = 'EDIF_03'
    const piso = new Group()
    const pared = new Mesh()
    edificio.add(piso)
    piso.add(pared)

    expect(lugarDeObjeto(pared, IDS_LUGARES)).toBe('EDIF_03')
  })

  it('un objeto suelto, como un árbol, no pertenece a ningún lugar', () => {
    const arbol = new Mesh()
    arbol.name = 'Arbol_12'
    new Group().add(arbol)

    expect(lugarDeObjeto(arbol, IDS_LUGARES)).toBeNull()
    expect(lugarDeObjeto(null, IDS_LUGARES)).toBeNull()
  })
})

describe('esToque', () => {
  it('un toque breve y casi quieto selecciona', () => {
    expect(esToque(0, 0, 80)).toBe(true)
    expect(esToque(3, 4, 300)).toBe(true)
  })

  it('un arrastre o una pulsación larga no seleccionan', () => {
    expect(esToque(12, 0, 120)).toBe(false)
    expect(esToque(0, 0, 900)).toBe(false)
  })
})

describe('colorResaltado', () => {
  it('las ventanas pasan al azul institucional', () => {
    expect(colorResaltado('M_Ventanas', '#cfd8e6')).toBe(PALETA.azul)
  })

  it('el resto toma un velo cian sin perder su color', () => {
    const resaltado = colorResaltado('M_Fachada', '#ffffff')
    expect(resaltado).toMatch(/^#[0-9a-f]{6}$/)
    expect(resaltado).not.toBe('#ffffff')
    expect(resaltado).not.toBe(PALETA.cian)
  })
})
