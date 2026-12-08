/**
 * Colores del modelo 3D derivados de la paleta PUCE.
 * Cada material del .glb toma un color de la paleta, aclarado con blanco o
 * oscurecido con negro (los dos también son colores de marca). No se usan otros tonos.
 */
export const PALETA = {
  azul: '#164284',
  cian: '#00a0dd',
  gris: '#575756',
  blanco: '#ffffff',
  negro: '#000000',
  azulTexto: '#0073a8',
  azulOscuro: '#0b4478',
  verde: '#00853c',
  turquesa: '#009d88',
  naranja: '#e2630f',
  ambar: '#eaa100',
  rojizo: '#db4f14',
  magenta: '#a32165',
} as const

type HexPaleta = (typeof PALETA)[keyof typeof PALETA]

/** Mezcla un color de la paleta con blanco. `fuerza` 1 = color puro, 0 = blanco. */
export function tinte(hex: HexPaleta, fuerza: number): string {
  return mezclar(hex, PALETA.blanco, fuerza)
}

/** Mezcla un color de la paleta con negro. `fuerza` 1 = color puro, 0 = negro. */
export function sombra(hex: HexPaleta, fuerza: number): string {
  return mezclar(hex, PALETA.negro, fuerza)
}

/**
 * Mezcla `hex` sobre `con` en sRGB (canal por canal sobre el hexadecimal), igual que un color
 * con transparencia en CSS. `fuerza` 1 = `hex` puro. No se usa THREE.Color.lerp porque mezcla
 * en espacio lineal y el resultado sale más claro y más gris.
 */
export function mezclar(hex: string, con: string, fuerza: number): string {
  const f = Math.min(1, Math.max(0, fuerza))
  const a = Number.parseInt(hex.slice(1), 16)
  const b = Number.parseInt(con.slice(1), 16)
  let resultado = 0
  for (const desplazamiento of [16, 8, 0]) {
    const ca = (a >> desplazamiento) & 0xff
    const cb = (b >> desplazamiento) & 0xff
    resultado |= Math.round(cb + (ca - cb) * f) << desplazamiento
  }
  return `#${resultado.toString(16).padStart(6, '0')}`
}

/** Cielo y horizonte: el cian institucional muy suave. La niebla usa el color del horizonte. */
export const CIELO = {
  alto: tinte(PALETA.cian, 0.22),
  horizonte: tinte(PALETA.cian, 0.07),
}

type AjusteMaterial = { color: string; opacidad?: number }

/** Color por material del modelo (nombres tal como salen de Blender). */
export const MATERIALES_CAMPUS: Record<string, AjusteMaterial> = {
  // Edificios: muros blancos, ventanas y cubiertas en tintes del azul
  M_Edificio: { color: PALETA.blanco },
  M_Ventanas: { color: tinte(PALETA.azul, 0.5) },
  M_Cubierta: { color: tinte(PALETA.azul, 0.14) },
  M_CubiertaTranslucida: { color: tinte(PALETA.cian, 0.3), opacidad: 0.35 },
  M_Atrio: { color: tinte(PALETA.azul, 0.08) },
  M_Escalera: { color: tinte(PALETA.gris, 0.3) },
  M_Estructura: { color: tinte(PALETA.gris, 0.75) },
  M_Torniquete: { color: PALETA.gris },
  M_Reja: { color: PALETA.gris, opacidad: 0.35 },
  M_Letrero: { color: tinte(PALETA.gris, 0.55) },
  M_Cruz: { color: PALETA.gris },

  // Suelo y circulación: tintes fríos del azul
  M_Plaza: { color: tinte(PALETA.azul, 0.06) },
  M_Acera: { color: tinte(PALETA.azul, 0.1) },
  M_Bordillo: { color: tinte(PALETA.azul, 0.2) },
  M_Calle: { color: tinte(PALETA.azulOscuro, 0.2) },
  M_LineaBlanca: { color: PALETA.blanco },
  M_Terraza: { color: tinte(PALETA.ambar, 0.18) },
  M_Fondo: { color: tinte(PALETA.verde, 0.12) },
  M_Terreno: { color: tinte(PALETA.verde, 0.16) },

  // Vegetación y deporte: verde de énfasis
  M_AreaVerde: { color: tinte(PALETA.verde, 0.32) },
  M_Arbol: { color: tinte(PALETA.verde, 0.78) },
  M_Arbol_Sombra: { color: sombra(PALETA.verde, 0.82) },
  M_Tronco: { color: tinte(PALETA.gris, 0.7) },
  M_Cancha: { color: tinte(PALETA.verde, 0.62) },
  M_CanchaMultiple: { color: tinte(PALETA.azulTexto, 0.55) },
  M_Flores: { color: tinte(PALETA.magenta, 0.45) },

  // Detalles: tejas en tinte del naranja, agua en tinte del cian
  M_TejaRoja: { color: tinte(PALETA.naranja, 0.7) },
  M_Madera: { color: tinte(PALETA.naranja, 0.55) },
  M_Agua: { color: tinte(PALETA.cian, 0.55) },
  M_Hidrante: { color: PALETA.rojizo },
}
