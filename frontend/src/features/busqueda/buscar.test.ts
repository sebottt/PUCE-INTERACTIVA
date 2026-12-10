import { describe, expect, it } from 'vitest'
import { buscar, destacados, partesResaltadas, sugerirCorreccion } from './buscar'

const titulos = (lista: { titulo: string }[]) => lista.map((r) => r.titulo)

describe('buscar', () => {
  it('agrupa trámites, servicios y lugares', () => {
    const { tramites, servicios, lugares, total } = buscar('certificado')
    expect(titulos(tramites)).toEqual(
      expect.arrayContaining(['Certificado de notas', 'Solicitar certificado de matrícula']),
    )
    expect(titulos(servicios)).toContain('Secretaría académica')
    expect(total).toBe(tramites.length + servicios.length + lugares.length)
  })

  it('no distingue tildes ni mayúsculas', () => {
    expect(titulos(buscar('SECRETARIA').servicios)).toContain('Secretaría académica')
    expect(titulos(buscar('simulacion').lugares)).toContain('Aulario 2')
  })

  it('perdona errores de escritura', () => {
    expect(titulos(buscar('certifcado').tramites)).toContain('Certificado de notas')
    expect(titulos(buscar('cafteria').lugares)).toContain('Cafetería')
  })

  it('encuentra mientras se escribe', () => {
    expect(titulos(buscar('aulari').lugares)).toEqual([
      'Aulario 1 // Sala de audiencias',
      'Aulario 2',
    ])
  })

  it('el nombre pesa más que la descripción', () => {
    expect(buscar('cafeteria').lugares[0].titulo).toBe('Cafetería')
  })

  it('todas las palabras deben coincidir y las vacías se ignoran', () => {
    expect(titulos(buscar('certificado de notas').tramites)).toEqual(['Certificado de notas'])
  })

  it('un número busca ese número y no otro', () => {
    expect(titulos(buscar('edificio 12').lugares)).toEqual(['Edificio 12'])
  })

  it('sin coincidencias no devuelve nada', () => {
    const resultado = buscar('piscina')
    expect(resultado.total).toBe(0)
    expect(buscar('   ').total).toBe(0)
  })

  it('si ningún lugar coincide, dice dónde están los servicios y trámites encontrados', () => {
    const { lugares, lugaresRelacionados } = buscar('notas')
    expect(lugares).toEqual([])
    expect(titulos(lugaresRelacionados)).toEqual(['Centro M\u00e9dico // Biblioteca'])
  })

  it('lleva cada resultado a su ficha', () => {
    expect(buscar('aula magna').lugares[0].ruta).toBe(
      '/lugar/aula-magna-fernando-rielo-laboratorios',
    )
    expect(buscar('reservar').tramites[0].ruta).toBe('/tramite/reserva-simulacion')
  })
})

describe('sugerirCorreccion', () => {
  it('propone otra forma de escribir que sí encuentra algo', () => {
    expect(buscar('nitaz').total).toBe(0)
    expect(sugerirCorreccion('nitaz')).toBe('notas')
  })

  it('no inventa sugerencias para algo que no existe', () => {
    expect(sugerirCorreccion('piscina')).toBeNull()
  })
})

describe('destacados y resaltado', () => {
  it('ofrece lo más buscado', () => {
    expect(destacados().map((r) => r.tipo)).toEqual(['tramite', 'lugar', 'servicio'])
  })

  it('marca la parte del título que coincide', () => {
    expect(partesResaltadas('Certificado de notas', 'certif')).toEqual([
      { texto: 'Certif', marcado: true },
      { texto: 'icado', marcado: false },
      { texto: ' ', marcado: false },
      { texto: 'de', marcado: false },
      { texto: ' ', marcado: false },
      { texto: 'notas', marcado: false },
    ])
  })
})
