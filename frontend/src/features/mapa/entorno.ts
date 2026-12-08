import type { Box3 } from 'three'

export type ArbolEntorno = { x: number; z: number; escala: number; giro: number; tipo: 0 | 1 }

/** Generador pseudoaleatorio con semilla: el bosque sale igual en cada visita. */
function aleatorio(semilla: number) {
  let estado = semilla % 2147483647 || 1
  return () => (estado = (estado * 16807) % 2147483647) / 2147483647
}

/**
 * Árboles alrededor del lote para que el campus se lea como un lugar y no como una maqueta
 * sobre una mesa. Más denso detrás (norte) y con claros, nunca dentro del terreno del campus.
 */
export function generarArboles(terreno: Box3, cantidadIntentos = 9000, semilla = 20261208) {
  const azar = aleatorio(semilla)
  const margen = 14
  const zona = {
    minX: terreno.min.x - 420,
    maxX: terreno.max.x + 420,
    minZ: terreno.min.z - 360,
    maxZ: terreno.max.z + 300,
  }
  const arboles: ArbolEntorno[] = []

  for (let i = 0; i < cantidadIntentos; i++) {
    const x = zona.minX + azar() * (zona.maxX - zona.minX)
    const z = zona.minZ + azar() * (zona.maxZ - zona.minZ)

    const dentroDelLote =
      x > terreno.min.x - margen &&
      x < terreno.max.x + margen &&
      z > terreno.min.z - margen &&
      z < terreno.max.z + margen
    if (dentroDelLote) continue

    // Densidad: bosque cerrado atrás, más abierto adelante y a los lados.
    const densidad = z < terreno.min.z ? 0.95 : z > terreno.max.z ? 0.62 : 0.7
    // Manchas de bosque con claros entre ellas, para que se lea como vegetación y no como
    // árboles sueltos al azar. Cerca del lote hay una franja más abierta (cercas, calles).
    const mancha = Math.sin(x * 0.017) + Math.cos(z * 0.021) + Math.sin((x - z) * 0.009)
    const cercaDelLote =
      x > terreno.min.x - 45 &&
      x < terreno.max.x + 45 &&
      z > terreno.min.z - 45 &&
      z < terreno.max.z + 45
    if (azar() > densidad || mancha < -0.35 || (cercaDelLote && azar() < 0.7)) continue

    arboles.push({
      x,
      z,
      escala: 0.9 + azar() * 0.9,
      giro: azar() * Math.PI * 2,
      tipo: azar() < 0.62 ? 0 : 1,
    })
  }
  return arboles
}
