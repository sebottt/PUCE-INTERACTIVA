import { distanciaEdicion, normalizar, palabras } from '@/compartido/utilidades/texto'
import { LUGARES, NOMBRE_CATEGORIA } from '@/datos/lugares'
import { DESTACADOS, SERVICIOS, TRAMITES } from '@/datos/servicios'
import {
  obtenerLugar,
  obtenerServicio,
  obtenerTramite,
  rutaLugar,
  rutaServicio,
  rutaTramite,
} from '@/servicios/contenido'
import type { CategoriaLugar } from '@/tipos/contenido'

export type TipoResultado = 'tramite' | 'servicio' | 'lugar'

export type Resultado = {
  tipo: TipoResultado
  id: string
  titulo: string
  detalle: string
  ruta: string
  /** Para el color del ícono: la categoría del lugar, o el tipo si es servicio o trámite. */
  categoria: CategoriaLugar | 'tramite'
}

export type Resultados = {
  tramites: Resultado[]
  servicios: Resultado[]
  lugares: Resultado[]
  total: number
  /** Si ningún lugar coincide pero sí servicios o trámites: los lugares donde se hacen. */
  lugaresRelacionados: Resultado[]
}

type Entrada = Resultado & { enTitulo: string[]; enTexto: string[] }

/* ---------- Índice ---------- */

const desdeLugar = (id: string): Resultado | null => {
  const lugar = obtenerLugar(id)
  if (!lugar) return null
  return {
    tipo: 'lugar',
    id: lugar.id,
    titulo: lugar.nombre,
    detalle: lugar.funcion ?? NOMBRE_CATEGORIA[lugar.categoria].uno,
    ruta: rutaLugar(lugar),
    categoria: lugar.categoria,
  }
}

const desdeServicio = (id: string): Resultado | null => {
  const servicio = obtenerServicio(id)
  if (!servicio) return null
  return {
    tipo: 'servicio',
    id: servicio.id,
    titulo: servicio.nombre,
    detalle: servicio.descripcion,
    ruta: rutaServicio(servicio),
    categoria: 'servicio',
  }
}

const desdeTramite = (id: string): Resultado | null => {
  const tramite = obtenerTramite(id)
  if (!tramite) return null
  const servicio = tramite.servicioId ? obtenerServicio(tramite.servicioId) : undefined
  const lugar = obtenerLugar(tramite.lugarId)
  return {
    tipo: 'tramite',
    id: tramite.id,
    titulo: tramite.nombre,
    detalle: [servicio?.nombre, lugar?.nombre].filter(Boolean).join(' · '),
    ruta: rutaTramite(tramite),
    categoria: 'tramite',
  }
}

function crearIndice(): Entrada[] {
  const entradas: Entrada[] = []
  const agregar = (resultado: Resultado | null, textos: (string | undefined)[]) => {
    if (!resultado) return
    entradas.push({
      ...resultado,
      enTitulo: palabras(resultado.titulo),
      enTexto: palabras(textos.filter(Boolean).join(' ')),
    })
  }

  for (const lugar of LUGARES) {
    const categoria = NOMBRE_CATEGORIA[lugar.categoria]
    agregar(desdeLugar(lugar.id), [
      categoria.uno,
      categoria.varios,
      lugar.funcion,
      lugar.descripcion,
      ...(lugar.etiquetas ?? []),
      ...(lugar.plantas ?? []).map((planta) => planta.nombre),
    ])
  }
  for (const servicio of SERVICIOS) {
    agregar(desdeServicio(servicio.id), [
      servicio.descripcion,
      servicio.ubicacion,
      obtenerLugar(servicio.lugarId)?.nombre,
    ])
  }
  for (const tramite of TRAMITES) {
    const resultado = desdeTramite(tramite.id)
    agregar(resultado, [resultado?.detalle, tramite.documentos])
  }
  return entradas
}

const INDICE = crearIndice()
const VOCABULARIO = [...new Set(INDICE.flatMap((e) => [...e.enTitulo, ...e.enTexto]))].filter(
  (palabra) => palabra.length >= 3,
)

/* ---------- Coincidencias ---------- */

/** Palabras que no ayudan a encontrar nada: «certificado de notas» busca «certificado» y «notas». */
const VACIAS = new Set([
  'de',
  'del',
  'la',
  'las',
  'el',
  'los',
  'y',
  'en',
  'a',
  'al',
  'para',
  'un',
  'una',
])

/** Errores de escritura que se perdonan según el largo de la palabra. */
const tolerancia = (largo: number) => (largo <= 3 ? 0 : largo <= 6 ? 1 : 2)

function terminos(consulta: string): string[] {
  const todas = palabras(consulta)
  const utiles = todas.filter((palabra) => !VACIAS.has(palabra))
  return utiles.length ? utiles : todas
}

/** 3 = palabra exacta · 2 = empieza así (se está escribiendo) · 1 = con un error · 0 = no. */
function coincidencia(termino: string, palabra: string): number {
  if (palabra === termino) return 3
  if (palabra.startsWith(termino)) return 2
  const permitido = tolerancia(termino.length)
  if (!permitido) return 0
  const completa = distanciaEdicion(termino, palabra)
  const inicio =
    palabra.length > termino.length
      ? distanciaEdicion(termino, palabra.slice(0, termino.length))
      : Infinity
  return Math.min(completa, inicio) <= permitido ? 1 : 0
}

const mejor = (termino: string, lista: string[]) =>
  lista.reduce((maximo, palabra) => Math.max(maximo, coincidencia(termino, palabra)), 0)

function puntuar(entrada: Entrada, buscados: string[], consulta: string): number {
  let total = 0
  for (const termino of buscados) {
    const puntos = Math.max(mejor(termino, entrada.enTitulo) * 2, mejor(termino, entrada.enTexto))
    if (!puntos) return 0
    total += puntos
  }
  if (normalizar(entrada.titulo).startsWith(normalizar(consulta.trim()))) total += 3
  return total
}

const LIMITE_POR_GRUPO = 6

/** Búsqueda de lugares, servicios y trámites (RF-05), tolerante a tildes y errores de escritura. */
export function buscar(consulta: string): Resultados {
  const buscados = terminos(consulta)
  const vacio = { tramites: [], servicios: [], lugares: [], total: 0, lugaresRelacionados: [] }
  if (!buscados.length) return vacio

  const encontrados = INDICE.map((entrada) => ({
    entrada,
    puntos: puntuar(entrada, buscados, consulta),
  }))
    .filter(({ puntos }) => puntos > 0)
    .sort((a, b) => b.puntos - a.puntos || a.entrada.titulo.localeCompare(b.entrada.titulo, 'es'))
    .map(({ entrada }): Resultado => ({
      tipo: entrada.tipo,
      id: entrada.id,
      titulo: entrada.titulo,
      detalle: entrada.detalle,
      ruta: entrada.ruta,
      categoria: entrada.categoria,
    }))

  const de = (tipo: TipoResultado) =>
    encontrados.filter((r) => r.tipo === tipo).slice(0, LIMITE_POR_GRUPO)
  const tramites = de('tramite')
  const servicios = de('servicio')
  const lugares = de('lugar')

  let lugaresRelacionados: Resultado[] = []
  if (!lugares.length) {
    const ids = new Set(
      [...tramites.map((t) => obtenerTramite(t.id)), ...servicios.map((s) => obtenerServicio(s.id))]
        .map((contenido) => contenido?.lugarId)
        .filter((id): id is string => Boolean(id)),
    )
    lugaresRelacionados = [...ids]
      .map(desdeLugar)
      .filter((r): r is Resultado => r !== null)
      .slice(0, 3)
  }

  return {
    tramites,
    servicios,
    lugares,
    total: tramites.length + servicios.length + lugares.length,
    lugaresRelacionados,
  }
}

/**
 * Otra forma de escribir la búsqueda que sí encuentra algo (RF-20): corrige cada palabra que no
 * coincide con nada por la más parecida del contenido. «cafteria» → «cafeteria».
 */
export function sugerirCorreccion(consulta: string): string | null {
  const buscados = terminos(consulta)
  if (!buscados.length) return null
  let cambio = false
  const corregidos = buscados.map((termino) => {
    if (VOCABULARIO.some((palabra) => coincidencia(termino, palabra) > 0)) return termino
    let cercana: string | null = null
    // Un error más de los que se perdonan al buscar (y al menos dos).
    let distancia = Math.max(2, tolerancia(termino.length) + 1) + 1
    for (const palabra of VOCABULARIO) {
      const d = distanciaEdicion(termino, palabra)
      if (d < distancia) {
        distancia = d
        cercana = palabra
      }
    }
    if (cercana) cambio = true
    return cercana ?? termino
  })
  if (!cambio) return null
  const corregida = corregidos.join(' ')
  return buscar(corregida).total ? corregida : null
}

/** «Lo más buscado», listo para mostrarse como resultados. */
export function destacados(): Resultado[] {
  return DESTACADOS.map(({ tipo, id }) =>
    tipo === 'lugar' ? desdeLugar(id) : tipo === 'servicio' ? desdeServicio(id) : desdeTramite(id),
  ).filter((r): r is Resultado => r !== null)
}

/**
 * Partes del título que coinciden con lo escrito, para resaltarlas en la lista.
 * Devuelve trozos `{ texto, marcado }` en orden.
 */
export function partesResaltadas(titulo: string, consulta: string) {
  const buscados = terminos(consulta).filter((termino) => termino.length >= 2)
  const partes: { texto: string; marcado: boolean }[] = []
  for (const trozo of titulo.split(/([\p{L}\p{N}]+)/u)) {
    if (!trozo) continue
    const normal = normalizar(trozo)
    const termino = buscados.find((t) => normal.startsWith(t))
    if (termino && normal.length === trozo.length) {
      partes.push({ texto: trozo.slice(0, termino.length), marcado: true })
      if (trozo.length > termino.length) {
        partes.push({ texto: trozo.slice(termino.length), marcado: false })
      }
    } else {
      partes.push({ texto: trozo, marcado: false })
    }
  }
  return partes
}
