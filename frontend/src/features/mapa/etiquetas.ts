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

/** Lo que la interfaz tapa del mapa, en píxeles del lienzo (ver `usePanel`). */
export type ZonasTapadas = {
  /** Borde de abajo y borde derecho de la barra de arriba (marca y buscador). */
  barraAbajo: number
  barraDerecha: number
  /** Borde derecho de la ficha en computadora; 0 si no hay. */
  panelDerecha: number
  /** Alto que tapa la hoja de la ficha en teléfono; 0 si no hay. */
  panelAbajo: number
}

/**
 * Una etiqueta que cae debajo de la barra o de la ficha se vería cortada o asomando por el
 * borde: no se muestra, igual que las que se salen de la pantalla.
 */
export function quedaBajoLaInterfaz(caja: CajaEnPantalla, zonas: ZonasTapadas, alto: number) {
  const bajoLaBarra = caja.arriba < zonas.barraAbajo && caja.izquierda < zonas.barraDerecha
  const bajoElPanel = caja.izquierda < zonas.panelDerecha || caja.abajo > alto - zonas.panelAbajo
  return bajoLaBarra || bajoElPanel
}
