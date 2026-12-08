import { describe, expect, it } from 'vitest'
import { aSlug } from '@/compartido/utilidades/texto'
import { LUGARES } from '@/datos/lugares'
import { SERVICIOS, TRAMITES } from '@/datos/servicios'
import { lugarDeRuta, obtenerLugar, obtenerServicio, rutaLugar } from './contenido'

describe('contenido', () => {
  it('cada lugar tiene una dirección propia', () => {
    const direcciones = LUGARES.map((lugar) => aSlug(lugar.nombre))
    expect(new Set(direcciones).size).toBe(direcciones.length)
  })

  it('servicios y trámites apuntan a lugares y servicios que existen', () => {
    for (const servicio of SERVICIOS) expect(obtenerLugar(servicio.lugarId)).toBeDefined()
    for (const tramite of TRAMITES) {
      expect(obtenerLugar(tramite.lugarId)).toBeDefined()
      if (tramite.servicioId) expect(obtenerServicio(tramite.servicioId)).toBeDefined()
      expect(tramite.pasos.length).toBeGreaterThan(0)
    }
  })

  it('la dirección dice qué lugar señalar en el mapa', () => {
    expect(lugarDeRuta('/lugar/aulario-2')).toBe('EDIF_04')
    expect(lugarDeRuta('/servicio/secretaria-academica')).toBe('EDIF_05')
    expect(lugarDeRuta('/tramite/reserva-simulacion')).toBe('EDIF_04')
    expect(lugarDeRuta('/lista')).toBeNull()
    expect(lugarDeRuta('/lugar/no-existe')).toBeNull()
  })

  it('la ruta de un lugar vuelve a llevar a él', () => {
    for (const lugar of LUGARES) expect(lugarDeRuta(rutaLugar(lugar))).toBe(lugar.id)
  })
})
