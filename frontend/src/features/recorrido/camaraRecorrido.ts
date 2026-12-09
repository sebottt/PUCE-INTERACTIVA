import { MathUtils, Vector3 } from 'three'
import type { VistaRecorrido } from '@/estado/recorrido'
import type { IndiceColisiones } from './indiceColisiones'

/** Ajustes de cada cámara. La inclinación es positiva al mirar hacia abajo (radianes). */
export const CAMARAS: Record<
  VistaRecorrido,
  { fov: number; inclinacionMin: number; inclinacionMax: number }
> = {
  primera: {
    fov: 70,
    inclinacionMin: MathUtils.degToRad(-70),
    inclinacionMax: MathUtils.degToRad(75),
  },
  tercera: {
    fov: 55,
    inclinacionMin: MathUtils.degToRad(-15),
    inclinacionMax: MathUtils.degToRad(65),
  },
}

/** Tercera persona: a qué distancia y a qué altura de los pies mira la cámara. */
export const TERCERA = { distancia: 4.2, altura: 1.55, aireConParedes: 0.25, distanciaMinima: 0.6 }

/** Radianes que gira la vista por cada píxel arrastrado. */
export const SENSIBILIDAD = { raton: 0.0045, tactil: 0.0065 }

/** Dirección en la que mira la cámara según el giro y la inclinación. */
export function direccionMirada(giro: number, inclinacion: number, salida = new Vector3()) {
  const plano = Math.cos(inclinacion)
  return salida.set(Math.sin(giro) * plano, -Math.sin(inclinacion), Math.cos(giro) * plano)
}

export function limitarInclinacion(vista: VistaRecorrido, inclinacion: number) {
  const { inclinacionMin, inclinacionMax } = CAMARAS[vista]
  return MathUtils.clamp(inclinacion, inclinacionMin, inclinacionMax)
}

const objetivo = new Vector3()
const deseada = new Vector3()

/**
 * Tercera persona: la cámara va detrás y arriba del personaje, mirándolo. Si una pared o un
 * techo se interpone, se acerca para no quedar del otro lado.
 */
export function posicionTercera(
  indice: IndiceColisiones,
  pies: Vector3,
  mirada: Vector3,
  salida: { posicion: Vector3; objetivo: Vector3 },
) {
  objetivo.copy(pies).setY(pies.y + TERCERA.altura)
  deseada.copy(objetivo).addScaledVector(mirada, -TERCERA.distancia)
  const choque = indice.primerChoque(objetivo, deseada, false)
  const distancia = choque
    ? Math.max(TERCERA.distanciaMinima, choque.distancia - TERCERA.aireConParedes)
    : TERCERA.distancia
  salida.objetivo.copy(objetivo)
  salida.posicion.copy(objetivo).addScaledVector(mirada, -distancia)
  return salida
}
