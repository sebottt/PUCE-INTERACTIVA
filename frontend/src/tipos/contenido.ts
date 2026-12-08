/**
 * Contenido que consulta la aplicación: lugares del campus, sus servicios y los trámites que se
 * hacen en ellos. Hoy viene de `datos/` (ejemplo); desde I5 lo publica la administración.
 */

export type CategoriaLugar = 'edificio' | 'servicio' | 'comida' | 'parqueo' | 'area-verde'

/** 1 = siempre visible · 2 = al acercarse · 3 = solo de cerca */
export type Importancia = 1 | 2 | 3

/** Días de atención (0 = domingo … 6 = sábado) y horas en formato 24 h, «07:00». */
export type Horario = {
  dias: number[]
  abre: string
  cierra: string
}

export type Planta = {
  /** «PB», «P1»… */
  nivel: string
  nombre: string
  detalle?: string
}

export type Lugar = {
  /** Nombre del objeto en el modelo 3D: el «elemento del mapa» que asocia la administración. */
  id: string
  nombre: string
  categoria: CategoriaLugar
  importancia: Importancia
  /** Para qué sirve, en pocas palabras: «Docencia y simulación clínica». */
  funcion?: string
  descripcion?: string
  plantas?: Planta[]
  horario?: Horario
  etiquetas?: string[]
  /** Contenido de ejemplo: la ficha lo dice para que nadie lo tome por oficial. */
  ejemplo?: boolean
}

export type Servicio = {
  id: string
  nombre: string
  descripcion: string
  lugarId: string
  /** Dónde dentro del lugar: «Planta baja». */
  ubicacion?: string
  horario?: Horario
  contacto?: string
  ejemplo?: boolean
}

export type Tramite = {
  id: string
  nombre: string
  servicioId?: string
  lugarId: string
  ubicacion?: string
  pasos: string[]
  requisitos?: string
  documentos?: string
  horario?: Horario
  contacto?: string
  condiciones?: string
  ejemplo?: boolean
}
