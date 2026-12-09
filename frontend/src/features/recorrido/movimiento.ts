import { Vector3 } from 'three'
import type { IndiceColisiones } from './indiceColisiones'

/**
 * Velocidades en metros por segundo (el campus está en metros). Las animaciones del personaje
 * son en el sitio: a esta velocidad se reproducen a su ritmo normal y, más lento o más rápido,
 * se aceleran en la misma proporción.
 */
export const VELOCIDAD = { caminar: 1.4, correr: 4.2 }

/** Medidas del cuerpo para los choques, en metros. */
export const CUERPO = {
  /** Distancia que guarda de las paredes. */
  radio: 0.35,
  /** Lo más alto que sube de un paso: bordillos, gradas, escalones. */
  paso: 0.45,
  /** Alturas (sobre los pies) a las que se buscan paredes. Más abajo de la primera se sube. */
  alturasChoque: [0.5, 1.3],
  /** Velocidad máxima de bajada al pasar a un suelo más bajo (m/s). */
  caida: 8,
  /** Altura de los ojos en primera persona cuando no se usa el nodo de la cabeza. */
  ojos: 1.6,
}

/** Con el joystick, desde esta inclinación (0 a 1) el personaje corre. */
export const UMBRAL_CORRER = 0.9

/**
 * Dirección en el mundo a partir de la entrada (x a la derecha, y hacia adelante) y del giro de
 * la vista. El personaje mira hacia +Z con giro 0, igual que el modelo.
 */
export function direccionMundo(x: number, y: number, giro: number, salida = new Vector3()) {
  const seno = Math.sin(giro)
  const coseno = Math.cos(giro)
  // adelante = (sen, 0, cos); derecha = (−cos, 0, sen)
  salida.set(seno * y - coseno * x, 0, coseno * y + seno * x)
  const largo = salida.length()
  return largo > 1 ? salida.divideScalar(largo) : salida
}

/** Teclado: camina, o corre con Mayúsculas. */
export function velocidadTeclado(correr: boolean) {
  return correr ? VELOCIDAD.correr : VELOCIDAD.caminar
}

/** Joystick: según cuánto se empuja (0 a 1). Al borde, corre. */
export function velocidadJoystick(magnitud: number) {
  const empuje = Math.min(1, Math.max(0, magnitud))
  if (empuje < 0.05) return 0
  if (empuje >= UMBRAL_CORRER) return VELOCIDAD.correr
  // Con el joystick a medias camina más lento, pero no tan lento que parezca patinar.
  return VELOCIDAD.caminar * Math.max(0.45, empuje / UMBRAL_CORRER)
}

export type NombreAnimacion = 'Reposo' | 'Caminar' | 'Correr'

/** Animación y ritmo que corresponden a una velocidad. */
export function animacionPara(velocidad: number): { nombre: NombreAnimacion; ritmo: number } {
  if (velocidad < 0.15) return { nombre: 'Reposo', ritmo: 1 }
  const limite = (VELOCIDAD.caminar + VELOCIDAD.correr) / 2
  if (velocidad < limite) return { nombre: 'Caminar', ritmo: velocidad / VELOCIDAD.caminar }
  return { nombre: 'Correr', ritmo: velocidad / VELOCIDAD.correr }
}

/** Acerca un ángulo a otro por el camino más corto. `factor` 1 = llega de una vez. */
export function acercarAngulo(actual: number, objetivo: number, factor: number) {
  let diferencia = (objetivo - actual) % (Math.PI * 2)
  if (diferencia > Math.PI) diferencia -= Math.PI * 2
  if (diferencia < -Math.PI) diferencia += Math.PI * 2
  return actual + diferencia * Math.min(1, Math.max(0, factor))
}

const desde = new Vector3()
const hasta = new Vector3()
const normal = new Vector3()
const tramo = new Vector3()

/** Pared más cercana en la dirección del movimiento, a cualquiera de las alturas del cuerpo. */
function paredDelante(indice: IndiceColisiones, pies: Vector3, movimiento: Vector3) {
  const largo = movimiento.length()
  let cercana: { distancia: number; normal: Vector3 } | null = null
  for (const altura of CUERPO.alturasChoque) {
    desde.copy(pies).setY(pies.y + altura)
    hasta
      .copy(movimiento)
      .multiplyScalar((largo + CUERPO.radio) / largo)
      .add(desde)
    const choque = indice.primerChoque(desde, hasta)
    if (choque && (!cercana || choque.distancia < cercana.distancia)) cercana = choque
  }
  return cercana
}

/**
 * Mueve los pies en `movimiento` (metros, en el plano) sin atravesar paredes: al chocar se
 * desliza a lo largo de ellas. Después ajusta la altura al suelo: sube escalones bajos y baja
 * de a poco. Modifica `pies`.
 */
export function avanzar(
  indice: IndiceColisiones,
  pies: Vector3,
  movimiento: Vector3,
  segundos: number,
) {
  const anterior = pies.clone()
  const resto = tramo.copy(movimiento).setY(0)
  for (let intento = 0; intento < 3 && resto.lengthSq() > 1e-10; intento++) {
    const choque = paredDelante(indice, pies, resto)
    if (!choque) {
      pies.add(resto)
      resto.set(0, 0, 0)
      break
    }
    normal.copy(choque.normal).setY(0)
    if (normal.lengthSq() < 1e-8) break
    normal.normalize()
    if (normal.dot(resto) > 0) normal.negate()
    // Avanza hasta quedar a un radio de la pared y desliza lo que falta a lo largo de ella.
    const largo = resto.length()
    const libre = Math.min(largo, Math.max(0, choque.distancia - CUERPO.radio))
    pies.addScaledVector(resto, libre / largo)
    resto.multiplyScalar(1 - libre / largo)
    resto.addScaledVector(normal, -normal.dot(resto))
  }
  indice.limitar(pies)

  const suelo = indice.suelo(pies.x, pies.z, pies.y + CUERPO.paso)
  if (suelo === null) {
    pies.copy(anterior)
  } else if (suelo >= pies.y) {
    pies.y = suelo
  } else {
    pies.y = Math.max(suelo, pies.y - CUERPO.caida * segundos)
  }
  return pies
}
