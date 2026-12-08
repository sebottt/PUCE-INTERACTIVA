import type { Horario, Servicio, Tramite } from '@/tipos/contenido'

/**
 * Servicios y trámites. DATOS DE EJEMPLO tomados de los mockups, para desarrollar las fichas y la
 * búsqueda antes de tener el backend: los reales los publica la administración (I5).
 */

const OFICINA: Horario = { dias: [1, 2, 3, 4, 5], abre: '08:00', cierra: '17:00' }

export const SERVICIOS: Servicio[] = [
  {
    id: 'centro-simulacion',
    nombre: 'Centro de simulación médica',
    descripcion:
      'Prácticas clínicas en escenarios simulados: UCI, emergencia, sala de partos y hospitalización.',
    lugarId: 'EDIF_04',
    ubicacion: 'Planta baja',
    horario: OFICINA,
    contacto: 'Coordinación del centro de simulación',
    ejemplo: true,
  },
  {
    id: 'secretaria-academica',
    nombre: 'Secretaría académica',
    descripcion: 'Emite certificados y constancias, y atiende matrículas.',
    lugarId: 'EDIF_05',
    horario: OFICINA,
    contacto: 'Ventanilla de la secretaría académica',
    ejemplo: true,
  },
  {
    id: 'vinculacion',
    nombre: 'Vinculación con la comunidad',
    descripcion: 'Coordina las prácticas preprofesionales y los proyectos con la comunidad.',
    lugarId: 'EDIF_02',
    horario: OFICINA,
    contacto: 'Coordinación de vinculación',
    ejemplo: true,
  },
  {
    id: 'cafeteria',
    nombre: 'Cafetería',
    descripcion: 'Desayunos, almuerzos y refrigerios.',
    lugarId: 'CAFETERIA_TERRAZA',
    horario: { dias: [1, 2, 3, 4, 5], abre: '07:00', cierra: '19:00' },
    ejemplo: true,
  },
  {
    id: 'coworking',
    nombre: 'Coworking estudiantil',
    descripcion: 'Mesas de trabajo, enchufes e internet para estudiar en grupo o emprender.',
    lugarId: 'COWORKING',
    horario: { dias: [1, 2, 3, 4, 5], abre: '07:00', cierra: '21:00' },
    ejemplo: true,
  },
]

export const TRAMITES: Tramite[] = [
  {
    id: 'reserva-simulacion',
    nombre: 'Reservar una práctica en el centro de simulación',
    servicioId: 'centro-simulacion',
    lugarId: 'EDIF_04',
    ubicacion: 'Planta baja',
    pasos: [
      'Acuerda la fecha de la práctica con tu docente.',
      'Llena el formulario de reserva con el grupo y el escenario.',
      'Espera la confirmación en tu correo institucional.',
      'Preséntate 10 minutos antes con ropa clínica.',
    ],
    requisitos: 'Estar matriculado en una carrera de salud y tener un docente responsable.',
    documentos: 'Formulario de reserva · carné estudiantil',
    horario: OFICINA,
    contacto: 'Coordinación del centro de simulación',
    condiciones: 'Máximo 12 estudiantes por grupo.',
    ejemplo: true,
  },
  {
    id: 'certificado-matricula',
    nombre: 'Solicitar certificado de matrícula',
    servicioId: 'secretaria-academica',
    lugarId: 'EDIF_05',
    pasos: [
      'Pide el certificado en la ventanilla de la secretaría académica.',
      'Indica tu número de cédula y tu carrera.',
      'Retira el certificado firmado cuando te avisen por correo.',
    ],
    documentos: 'Cédula de identidad',
    horario: OFICINA,
    contacto: 'Secretaría académica',
    ejemplo: true,
  },
  {
    id: 'certificado-notas',
    nombre: 'Certificado de notas',
    servicioId: 'secretaria-academica',
    lugarId: 'EDIF_05',
    pasos: [
      'Pide el certificado en la ventanilla de la secretaría académica.',
      'Indica los periodos académicos que necesitas.',
      'Retira el certificado firmado cuando te avisen por correo.',
    ],
    documentos: 'Cédula de identidad',
    horario: OFICINA,
    contacto: 'Secretaría académica',
    ejemplo: true,
  },
  {
    id: 'certificado-practicas',
    nombre: 'Certificado de prácticas preprofesionales',
    servicioId: 'vinculacion',
    lugarId: 'EDIF_02',
    pasos: [
      'Entrega el informe final de prácticas firmado por tu tutor.',
      'Espera la revisión de la coordinación de vinculación.',
      'Retira el certificado cuando te avisen por correo.',
    ],
    requisitos: 'Haber completado las horas de práctica de tu carrera.',
    documentos: 'Informe final de prácticas · cédula de identidad',
    horario: OFICINA,
    contacto: 'Coordinación de vinculación',
    ejemplo: true,
  },
]

/** «Lo más buscado»: se ofrece al abrir el buscador y cuando una búsqueda no encuentra nada. */
export const DESTACADOS = [
  { tipo: 'tramite', id: 'certificado-matricula' },
  { tipo: 'lugar', id: 'EDIF_04' },
  { tipo: 'servicio', id: 'cafeteria' },
] as const
