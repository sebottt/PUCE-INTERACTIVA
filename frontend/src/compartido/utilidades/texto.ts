/** Minúsculas y sin tildes: «Secretaría» y «secretaria» se buscan igual. */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

/** Palabras de un texto, ya normalizadas. */
export function palabras(texto: string): string[] {
  return normalizar(texto).match(/[\p{L}\p{N}]+/gu) ?? []
}

/** Texto apto para una dirección web: «Aulario 2» → «aulario-2». */
export function aSlug(texto: string): string {
  return palabras(texto).join('-')
}

/**
 * Cuántas letras hay que cambiar, agregar, quitar o intercambiar para pasar de `a` a `b`
 * (distancia de Damerau-Levenshtein restringida). «certifcado» → «certificado» = 1.
 */
export function distanciaEdicion(a: string, b: string): number {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length

  let antepenultima = new Array<number>(b.length + 1).fill(0)
  let anterior = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const actual = [i]
    for (let j = 1; j <= b.length; j++) {
      const costo = a[i - 1] === b[j - 1] ? 0 : 1
      let valor = Math.min(anterior[j] + 1, actual[j - 1] + 1, anterior[j - 1] + costo)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        valor = Math.min(valor, antepenultima[j - 2] + 1)
      }
      actual.push(valor)
    }
    antepenultima = anterior
    anterior = actual
  }
  return anterior[b.length]
}
