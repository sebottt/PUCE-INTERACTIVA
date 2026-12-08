/**
 * Entrada del mapa: los edificios crecen desde el suelo con un rebote «de gelatina», uno tras
 * otro, del centro del campus hacia afuera. Se ve una sola vez por pestaña (se guarda en
 * sessionStorage) y nunca si la persona pidió reducir el movimiento.
 */

/** Objetos del modelo que crecen: los edificios y sus cubiertas, no el suelo ni los árboles. */
export const EDIFICIOS_QUE_CRECEN =
  /^(EDIF_|QUIOSCO_|PORTICO_|PORCHE_|ESCALERA_|CAFETERIA_|COWORKING|CHOZAS|CORREDOR_|GARITA)/

/** Tiempos en segundos: cada edificio crece en `crecer` y el último empieza `escalonado` después. */
export const INTRO = { crecer: 0.9, escalonado: 0.6 }

export const CLAVE_INTRO = 'puce:intro-campus'

/** Cuánto rebota la curva: amortiguación y frecuencia de la oscilación. */
const AMORTIGUACION = 5
const FRECUENCIA = 9.5
/** Al aplastarse el edificio se ensancha un poco, y al estirarse se adelgaza. */
const ENSANCHE = 0.3
const ANCHO_MINIMO = 0.92
const ANCHO_MAXIMO = 1.12

/**
 * Altura relativa de un edificio según su avance (0 a 1): sube, se pasa un 13 % y se asienta.
 * Llega a 1 exactamente al terminar, sin saltos.
 */
export function alturaElastica(avance: number) {
  if (avance <= 0) return 0
  if (avance >= 1) return 1
  return 1 - (1 - avance) * Math.exp(-AMORTIGUACION * avance) * Math.cos(FRECUENCIA * avance)
}

/** Ancho relativo que acompaña a la altura: conserva la sensación de volumen. */
export function anchoElastico(altura: number) {
  const ancho = 1 + (1 - altura) * ENSANCHE
  return Math.min(ANCHO_MAXIMO, Math.max(ANCHO_MINIMO, ancho))
}

/** Escala de un edificio a los `segundos` de empezada la entrada, según su retraso. */
export function escalaEdificio(segundos: number, retraso: number) {
  const altura = alturaElastica((segundos - retraso) / INTRO.crecer)
  return { altura, ancho: anchoElastico(altura) }
}

/** La entrada termina cuando el último edificio se asentó. */
export function introTerminada(segundos: number) {
  return segundos >= INTRO.crecer + INTRO.escalonado
}

type Punto = { x: number; z: number }

/**
 * Retraso de cada punto, del más cercano al centro (0 s) al más lejano (`INTRO.escalonado`).
 * Se reparte por orden y no por distancia: así la onda avanza pareja aunque haya edificios
 * muy apartados del núcleo.
 */
export function retrasosDesdeCentro(puntos: Punto[], centro: Punto): number[] {
  const distancias = puntos.map((punto) => Math.hypot(punto.x - centro.x, punto.z - centro.z))
  const orden = distancias.map((_, indice) => indice).sort((a, b) => distancias[a] - distancias[b])
  const retrasos = new Array<number>(puntos.length).fill(0)
  const pasos = Math.max(1, puntos.length - 1)
  orden.forEach((indice, posicion) => {
    retrasos[indice] = (posicion / pasos) * INTRO.escalonado
  })
  return retrasos
}

type Almacen = Pick<Storage, 'getItem' | 'setItem'>

/** sessionStorage, o nada si el navegador lo bloquea (modo privado estricto, iframes). */
export function almacenSesion(): Almacen | null {
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

/** Se anima si en esta pestaña aún no se vio. Sin almacenamiento, se anima siempre. */
export function debeAnimarIntro(almacen: Almacen | null, sinMovimiento: boolean) {
  if (sinMovimiento) return false
  try {
    return almacen?.getItem(CLAVE_INTRO) !== 'vista'
  } catch {
    return true
  }
}

export function marcarIntroVista(almacen: Almacen | null) {
  try {
    almacen?.setItem(CLAVE_INTRO, 'vista')
  } catch {
    // Sin espacio o bloqueado: la entrada se volverá a ver al recargar, nada más.
  }
}

export function prefiereSinMovimiento() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}
