import { matchPath } from 'react-router-dom'
import { aSlug } from '@/compartido/utilidades/texto'
import { LUGARES } from '@/datos/lugares'
import { SERVICIOS, TRAMITES } from '@/datos/servicios'
import type { Lugar, Servicio, Tramite } from '@/tipos/contenido'

/**
 * Acceso al contenido. Hoy lee los datos de ejemplo; cuando exista el backend (I5) estas mismas
 * funciones consultarán la API y el resto de la aplicación no cambia.
 */

const lugaresPorId = new Map(LUGARES.map((lugar) => [lugar.id, lugar]))
const lugaresPorSlug = new Map(LUGARES.map((lugar) => [aSlug(lugar.nombre), lugar]))
const serviciosPorId = new Map(SERVICIOS.map((servicio) => [servicio.id, servicio]))
const tramitesPorId = new Map(TRAMITES.map((tramite) => [tramite.id, tramite]))

export const obtenerLugar = (id: string): Lugar | undefined => lugaresPorId.get(id)
export const obtenerLugarPorSlug = (slug: string) => lugaresPorSlug.get(slug)
export const obtenerServicio = (id: string): Servicio | undefined => serviciosPorId.get(id)
export const obtenerTramite = (id: string): Tramite | undefined => tramitesPorId.get(id)

export const serviciosDeLugar = (lugarId: string) =>
  SERVICIOS.filter((servicio) => servicio.lugarId === lugarId)
export const tramitesDeLugar = (lugarId: string) =>
  TRAMITES.filter((tramite) => tramite.lugarId === lugarId)
export const tramitesDeServicio = (servicioId: string) =>
  TRAMITES.filter((tramite) => tramite.servicioId === servicioId)

/* ---------- Direcciones: cada ficha tiene la suya, para compartirla o volver a ella ---------- */

export const rutaLugar = (lugar: Lugar) => `/lugar/${aSlug(lugar.nombre)}`
export const rutaServicio = (servicio: Servicio) => `/servicio/${servicio.id}`
export const rutaTramite = (tramite: Tramite) => `/tramite/${tramite.id}`

/** Lugar que señala el mapa en una dirección: el de la ficha, o donde se hace el servicio o trámite. */
export function lugarDeRuta(ruta: string): string | null {
  const lugar = matchPath('/lugar/:slug', ruta)
  if (lugar) return obtenerLugarPorSlug(lugar.params.slug ?? '')?.id ?? null
  const servicio = matchPath('/servicio/:id', ruta)
  if (servicio) return obtenerServicio(servicio.params.id ?? '')?.lugarId ?? null
  const tramite = matchPath('/tramite/:id', ruta)
  if (tramite) return obtenerTramite(tramite.params.id ?? '')?.lugarId ?? null
  return null
}
