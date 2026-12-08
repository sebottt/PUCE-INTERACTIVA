export type CajaEnPantalla = {
  id: string
  importancia: number
  izquierda: number
  derecha: number
  arriba: number
  abajo: number
}

function sePisan(a: CajaEnPantalla, b: CajaEnPantalla) {
  return (
    a.izquierda < b.derecha && b.izquierda < a.derecha && a.arriba < b.abajo && b.arriba < a.abajo
  )
}

/**
 * Elige qué etiquetas mostrar sin que se tapen: recorre de la más importante a la menos
 * (a igual importancia, en el orden de la lista) y descarta la que choca con una ya elegida.
 */
export function elegirEtiquetasVisibles(candidatas: CajaEnPantalla[]): Set<string> {
  const ordenadas = [...candidatas].sort((a, b) => a.importancia - b.importancia)
  const elegidas: CajaEnPantalla[] = []
  for (const caja of ordenadas) {
    if (!elegidas.some((otra) => sePisan(caja, otra))) elegidas.push(caja)
  }
  return new Set(elegidas.map((caja) => caja.id))
}
