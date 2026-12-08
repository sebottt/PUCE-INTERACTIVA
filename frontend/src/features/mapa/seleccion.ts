import type { Object3D } from 'three'
import { LUGARES } from '@/datos/lugares'
import { mezclar, PALETA } from './materiales'

/** Ids de los lugares que se pueden seleccionar: los mismos que tienen rótulo. */
export const IDS_LUGARES: ReadonlySet<string> = new Set(LUGARES.map((lugar) => lugar.id))

/**
 * Lugar al que pertenece un objeto tocado en el modelo: sube por sus padres hasta dar con uno
 * cuyo nombre sea el id de un lugar. Un árbol o una calle no pertenecen a ninguno.
 */
export function lugarDeObjeto(objeto: Object3D | null, ids: ReadonlySet<string>): string | null {
  for (let actual = objeto; actual; actual = actual.parent) {
    if (ids.has(actual.name)) return actual.name
  }
  return null
}

/** Margen para distinguir un toque de un arrastre: el mapa se desplaza arrastrando. */
const TOQUE = { distancia: 6, duracion: 600 }

/** Si el gesto fue un toque (casi sin moverse y breve) y no el inicio de un desplazamiento. */
export function esToque(dx: number, dy: number, milisegundos: number): boolean {
  return Math.hypot(dx, dy) <= TOQUE.distancia && milisegundos <= TOQUE.duracion
}

/**
 * Color de un material cuando su lugar está seleccionado, como en el mockup «Foco»: el
 * edificio toma un velo cian y sus franjas de ventanas pasan al azul institucional.
 */
export function colorResaltado(nombreMaterial: string, colorActual: string): string {
  if (nombreMaterial === 'M_Ventanas') return PALETA.azul
  return mezclar(PALETA.cian, colorActual, 0.22)
}
