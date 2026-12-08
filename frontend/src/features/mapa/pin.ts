import { MathUtils, Shape } from 'three'

/**
 * Medidas del pin en unidades propias: la punta está en (0, 0) y el borde de arriba en (0, 1).
 * En la escena se escala para que mida siempre lo mismo en pantalla.
 */
export const PIN = {
  /** Radio de la cabeza. */
  radio: 0.36,
  /** Radio del círculo blanco del centro. */
  radioCentro: 0.15,
  /** Grosor de la gota, sin contar el bisel. */
  grosor: 0.14,
  bisel: 0.05,
  /** Alto en pantalla, en píxeles CSS. El nombre del lugar se apoya justo encima. */
  altoEnPantalla: 32,
  /** Cuánto cae al aparecer, en altos de pin. */
  caida: 1.4,
  /** Duración de la caída, en segundos. */
  duracion: 0.75,
}

/** Altura del centro de la cabeza: la cabeza toca el borde de arriba. */
export const CENTRO_CABEZA = 1 - PIN.radio

/**
 * Silueta de gota: un círculo y las dos rectas tangentes que bajan hasta la punta. Es convexa,
 * así que el pin extruido se dibuja bien encima de todo sin ordenar sus caras.
 */
export function formaPin(): Shape {
  const { radio } = PIN
  // Ángulo, visto desde el centro de la cabeza, entre la punta y cada punto de tangencia.
  const abertura = Math.acos(radio / CENTRO_CABEZA)
  const derecha = -Math.PI / 2 + abertura
  const forma = new Shape()
  forma.moveTo(0, 0)
  forma.lineTo(Math.cos(derecha) * radio, CENTRO_CABEZA + Math.sin(derecha) * radio)
  forma.absarc(0, CENTRO_CABEZA, radio, derecha, (3 * Math.PI) / 2 - abertura, false)
  forma.lineTo(0, 0)
  return forma
}

/**
 * Factor de escala para que un objeto de alto 1 mida `altoPx` en pantalla a `distancia` de una
 * cámara en perspectiva con campo vertical `fovGrados` y una vista de `altoPantalla` píxeles.
 */
export function escalaEnPantalla(
  distancia: number,
  fovGrados: number,
  altoPx: number,
  altoPantalla: number,
) {
  if (!(distancia > 0) || !(altoPantalla > 0)) return 0
  const altoVisible = 2 * distancia * Math.tan(MathUtils.degToRad(fovGrados) / 2)
  return (altoVisible * altoPx) / altoPantalla
}

/** Hasta esta altura de la cámara sobre el horizonte el pin queda derecho. */
const ELEVACION_DERECHO = Math.PI / 4

/**
 * Postura del pin según la elevación de la cámara (radianes sobre el horizonte):
 * - `inclinacion`: cuánto se recuesta hacia atrás. Derecho, visto desde casi arriba, se vería
 *   de canto como una rayita.
 * - `alargue`: visto en ángulo, el pin se acorta en pantalla (por el coseno del ángulo entre su
 *   eje y la pantalla). Se estira lo justo para medir siempre `altoEnPantalla` y que el nombre
 *   quede apoyado sobre la cabeza.
 */
export function posturaPin(elevacion: number) {
  const inclinacion = Math.max(0, elevacion - ELEVACION_DERECHO)
  return { inclinacion, alargue: 1 / Math.cos(elevacion - inclinacion) }
}

/** Caída con rebote, de 0 (arriba) a 1 (apoyado). Igual a «easeOutBounce». */
export function rebote(t: number) {
  const x = MathUtils.clamp(t, 0, 1)
  const n = 7.5625
  const d = 2.75
  if (x < 1 / d) return n * x * x
  if (x < 2 / d) return n * (x - 1.5 / d) ** 2 + 0.75
  if (x < 2.5 / d) return n * (x - 2.25 / d) ** 2 + 0.9375
  return n * (x - 2.625 / d) ** 2 + 0.984375
}
