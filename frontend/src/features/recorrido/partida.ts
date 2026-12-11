import { Mesh, Vector3, type Intersection, type Material, type Object3D } from 'three'
import type { Destino } from '@/estado/recorrido'

/**
 * Materiales del modelo sobre los que se puede soltar al personaje: calles, aceras, plazas,
 * césped y canchas. Techos, árboles, agua y paredes no. Son los mismos nombres que recolorea
 * `MATERIALES_CAMPUS`; si Modelado agrega un piso con material nuevo, va también aquí.
 */
export const SUELOS_CAMINABLES: ReadonlySet<string> = new Set([
  'M_Calle',
  'M_Asfalto',
  'M_Acera',
  'M_Terracota',
  'M_Plaza',
  'M_AreaVerde',
  'M_Terreno',
  'M_Cancha',
  'M_CanchaMultiple',
  'M_LineaBlanca',
  'M_Bordillo',
  'M_BordilloAmarillo',
  'M_Terraza',
  'M_Escalera',
  'M_Atrio',
  'M_Acero',
])

/** Una superficie más inclinada que esto (normal.y menor) es pared o talud: no se aparece ahí. */
const NORMAL_MINIMA = 0.7

export function esSueloCaminable(nombreMaterial: string, normalY: number): boolean {
  return normalY >= NORMAL_MINIMA && SUELOS_CAMINABLES.has(nombreMaterial)
}

/** Giro (como en `direccionMirada`) que mira en la dirección horizontal (dx, dz). */
export function giroHacia(dx: number, dz: number): number {
  return Math.atan2(dx, dz)
}

function esVisible(objeto: Object3D | null): boolean {
  for (let actual = objeto; actual; actual = actual.parent) if (!actual.visible) return false
  return true
}

function materialDe(golpe: Intersection): Material | undefined {
  if (!(golpe.object instanceof Mesh)) return undefined
  const material = golpe.object.material as Material | Material[]
  return Array.isArray(material) ? material[golpe.face?.materialIndex ?? 0] : material
}

const normal = new Vector3()

/**
 * Qué hay bajo la personita: el primer objeto visible que toca el rayo. Es válido si es suelo
 * caminable. El personaje mira hacia donde miraba la cámara del mapa (`giro`).
 */
export function destinoDe(golpes: Intersection[], giro: number): Destino | null {
  const golpe = golpes.find((g) => esVisible(g.object))
  if (!golpe?.face) return null
  normal.copy(golpe.face.normal).transformDirection(golpe.object.matrixWorld)
  const material = materialDe(golpe)
  const { x, y, z } = golpe.point
  return { x, y, z, giro, valido: esSueloCaminable(material?.name ?? '', normal.y) }
}
