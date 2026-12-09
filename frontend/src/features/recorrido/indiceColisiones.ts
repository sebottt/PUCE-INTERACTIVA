import { Mesh, Ray, Vector3, type Object3D } from 'three'

/**
 * Índice de triángulos del campus en una cuadrícula vista desde arriba. Responde dos preguntas
 * sin librería de física: a qué altura está el suelo bajo un punto y si un tramo recto choca con
 * una pared. Cada consulta revisa solo los triángulos de las celdas cercanas.
 */

/** Más inclinado que esto (|normal.y| menor) es pared; menos, es suelo que se puede pisar. */
const LIMITE_PARED = 0.6
const EPSILON = 1e-6

export type Limites = { minX: number; minZ: number; maxX: number; maxZ: number }

export type Choque = { distancia: number; normal: Vector3 }

export class IndiceColisiones {
  readonly limites: Limites
  private readonly celda: number
  private readonly columnas: number
  private readonly filas: number
  /** Nueve números por triángulo: los tres vértices en coordenadas del mundo. */
  private readonly vertices: Float32Array
  private readonly esPared: Uint8Array
  private readonly celdas: Uint32Array[]
  /** Marca de la última consulta que revisó cada triángulo (evita revisarlo dos veces). */
  private readonly vistos: Uint32Array
  private consulta = 0

  private readonly a = new Vector3()
  private readonly b = new Vector3()
  private readonly c = new Vector3()
  private readonly punto = new Vector3()
  private readonly rayo = new Ray()

  constructor(vertices: Float32Array, limites: Limites, celda = 4) {
    this.vertices = vertices
    this.limites = limites
    this.celda = celda
    this.columnas = Math.max(1, Math.ceil((limites.maxX - limites.minX) / celda))
    this.filas = Math.max(1, Math.ceil((limites.maxZ - limites.minZ) / celda))
    const total = vertices.length / 9
    this.esPared = new Uint8Array(total)
    this.vistos = new Uint32Array(total)

    const listas: number[][] = Array.from({ length: this.columnas * this.filas }, () => [])
    for (let t = 0; t < total; t++) {
      this.cargar(t)
      const normal = this.b.sub(this.a).cross(this.c.sub(this.a))
      const largo = normal.length()
      if (largo < EPSILON) continue
      this.esPared[t] = Math.abs(normal.y / largo) < LIMITE_PARED ? 1 : 0
      const [x0, x1, z0, z1] = this.extremos(t)
      for (let fila = this.fila(z0); fila <= this.fila(z1); fila++)
        for (let col = this.columna(x0); col <= this.columna(x1); col++)
          listas[fila * this.columnas + col].push(t)
    }
    this.celdas = listas.map((lista) => Uint32Array.from(lista))
  }

  get triangulos() {
    return this.vertices.length / 9
  }

  /** Lleva un punto al interior de los límites, con un margen. */
  limitar(posicion: Vector3, margen = 1) {
    const { minX, minZ, maxX, maxZ } = this.limites
    posicion.x = Math.min(maxX - margen, Math.max(minX + margen, posicion.x))
    posicion.z = Math.min(maxZ - margen, Math.max(minZ + margen, posicion.z))
    return posicion
  }

  /**
   * Altura del suelo más alto bajo (x, z) que no pase de `alturaMaxima`: así se suben bordillos
   * y gradas, pero no techos ni mesas. Devuelve null si no hay suelo.
   */
  suelo(x: number, z: number, alturaMaxima: number): number | null {
    if (!this.dentro(x, z)) return null
    const lista = this.celdas[this.fila(z) * this.columnas + this.columna(x)]
    let mejor: number | null = null
    for (const t of lista) {
      if (this.esPared[t]) continue
      const altura = this.alturaEn(t, x, z)
      if (altura === null || altura > alturaMaxima + EPSILON) continue
      if (mejor === null || altura > mejor) mejor = altura
    }
    return mejor
  }

  /**
   * Primer triángulo que cruza el tramo de `desde` a `hasta`. Con `soloParedes` ignora suelos y
   * techos (para caminar); sin él, sirve para que la cámara no atraviese nada.
   */
  primerChoque(desde: Vector3, hasta: Vector3, soloParedes = true): Choque | null {
    const largo = desde.distanceTo(hasta)
    if (largo < EPSILON) return null
    this.rayo.origin.copy(desde)
    this.rayo.direction.subVectors(hasta, desde).divideScalar(largo)
    this.consulta = (this.consulta + 1) >>> 0

    let mejor: Choque | null = null
    const c0 = this.columna(Math.min(desde.x, hasta.x))
    const c1 = this.columna(Math.max(desde.x, hasta.x))
    const f0 = this.fila(Math.min(desde.z, hasta.z))
    const f1 = this.fila(Math.max(desde.z, hasta.z))
    for (let fila = f0; fila <= f1; fila++) {
      for (let col = c0; col <= c1; col++) {
        for (const t of this.celdas[fila * this.columnas + col]) {
          if (this.vistos[t] === this.consulta || (soloParedes && !this.esPared[t])) continue
          this.vistos[t] = this.consulta
          this.cargar(t)
          const cruce = this.rayo.intersectTriangle(this.a, this.b, this.c, false, this.punto)
          if (!cruce) continue
          const distancia = cruce.distanceTo(desde)
          if (distancia > largo || (mejor && distancia >= mejor.distancia)) continue
          const normal = new Vector3().subVectors(this.b, this.a).cross(this.c.sub(this.a))
          mejor = { distancia, normal: normal.normalize() }
        }
      }
    }
    return mejor
  }

  private cargar(t: number) {
    const v = this.vertices
    const i = t * 9
    this.a.set(v[i], v[i + 1], v[i + 2])
    this.b.set(v[i + 3], v[i + 4], v[i + 5])
    this.c.set(v[i + 6], v[i + 7], v[i + 8])
  }

  private extremos(t: number): [number, number, number, number] {
    const v = this.vertices
    const i = t * 9
    return [
      Math.min(v[i], v[i + 3], v[i + 6]),
      Math.max(v[i], v[i + 3], v[i + 6]),
      Math.min(v[i + 2], v[i + 5], v[i + 8]),
      Math.max(v[i + 2], v[i + 5], v[i + 8]),
    ]
  }

  /** Altura del triángulo en (x, z), o null si el punto cae fuera de él visto desde arriba. */
  private alturaEn(t: number, x: number, z: number): number | null {
    const v = this.vertices
    const i = t * 9
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = v.subarray(i, i + 9)
    const det = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz)
    if (Math.abs(det) < EPSILON) return null
    const l1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / det
    const l2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / det
    const l3 = 1 - l1 - l2
    if (l1 < -EPSILON || l2 < -EPSILON || l3 < -EPSILON) return null
    return l1 * ay + l2 * by + l3 * cy
  }

  private dentro(x: number, z: number) {
    const { minX, minZ, maxX, maxZ } = this.limites
    return x >= minX && x <= maxX && z >= minZ && z <= maxZ
  }

  private columna(x: number) {
    const col = Math.floor((x - this.limites.minX) / this.celda)
    return Math.min(this.columnas - 1, Math.max(0, col))
  }

  private fila(z: number) {
    const fila = Math.floor((z - this.limites.minZ) / this.celda)
    return Math.min(this.filas - 1, Math.max(0, fila))
  }
}

/** Copia los triángulos de las mallas de `raiz` a coordenadas del mundo. */
export function triangulosDe(raiz: Object3D, incluir: (malla: Mesh) => boolean): Float32Array {
  raiz.updateMatrixWorld(true)
  const salida: number[] = []
  const vertice = new Vector3()
  raiz.traverse((objeto) => {
    if (!(objeto instanceof Mesh) || !incluir(objeto)) return
    const posiciones = objeto.geometry.getAttribute('position')
    if (!posiciones) return
    const indices = objeto.geometry.getIndex()
    const cantidad = indices ? indices.count : posiciones.count
    for (let k = 0; k < cantidad; k++) {
      const indice = indices ? indices.getX(k) : k
      vertice.fromBufferAttribute(posiciones, indice).applyMatrix4(objeto.matrixWorld)
      salida.push(vertice.x, vertice.y, vertice.z)
    }
  })
  return Float32Array.from(salida)
}
