import type { CategoriaLugar, Horario, Lugar } from '@/tipos/contenido'

/**
 * Lugares del campus. DATOS DE EJEMPLO tomados de los mockups: los nombres y fichas oficiales se
 * cargarán desde la administración (I5). Solo el uso del Aulario 2 sale de los planos.
 * `id` es el nombre del objeto en el modelo 3D (el mismo «elemento del mapa» de la administración).
 */

const LUNES_A_VIERNES = [1, 2, 3, 4, 5]
const JORNADA: Horario = { dias: LUNES_A_VIERNES, abre: '07:00', cierra: '21:00' }
const OFICINA: Horario = { dias: LUNES_A_VIERNES, abre: '08:00', cierra: '17:00' }

export const LUGARES: Lugar[] = [
  {
    id: 'PORTICO_INGRESO',
    nombre: 'Ingreso principal',
    categoria: 'edificio',
    importancia: 1,
    funcion: 'Acceso peatonal y vehicular',
    descripcion: 'Entrada principal del campus. Desde aquí se llega a la plaza central.',
    ejemplo: true,
  },
  {
    id: 'EDIF_01',
    nombre: 'Aulario 1 // Sala de audiencias',
    categoria: 'edificio',
    importancia: 1,
    funcion: 'Docencia',
    descripcion: 'Aulas de clase de varias carreras.',
    horario: JORNADA,
    etiquetas: ['Aulas', 'Baños'],
    ejemplo: true,
  },
  {
    id: 'EDIF_04',
    nombre: 'Aulario 2',
    categoria: 'edificio',
    importancia: 1,
    funcion: 'Docencia y simulación clínica',
    descripcion:
      'En la planta baja funciona el centro de simulación médica (UCI, emergencia, sala de partos y hospitalización simulados). En la planta alta hay aulas alrededor de un vacío central.',
    plantas: [
      {
        nivel: 'PB',
        nombre: 'Centro de simulación médica',
        detalle: 'UCI, emergencia, partos y hospitalización simulados',
      },
      { nivel: 'P1', nombre: 'Aulas', detalle: 'Alrededor del vacío central · baños' },
    ],
    horario: JORNADA,
    etiquetas: ['Aulas', 'Simulación médica', 'Baños'],
    ejemplo: true,
  },
  {
    id: 'EDIF_03',
    nombre: 'Aula magna Fernando Rielo // Laboratorios',
    categoria: 'edificio',
    importancia: 1,
    funcion: 'Auditorio',
    descripcion: 'Auditorio para ceremonias, conferencias y eventos institucionales. Laboratorio Bioquímica | Biología | Microbiología',
    ejemplo: true,
  },
  {
    id: 'EDIF_05',
    nombre: 'Centro Médico // Biblioteca',
    categoria: 'edificio',
    importancia: 1,
    funcion: 'Atención académica',
    descripcion: 'Aquí atiende la secretaría académica: matrículas, certificados y constancias. // Acceso a la biblioteca de la PUCESD',
    horario: OFICINA,
    ejemplo: true,
  },
  {
    id: 'CAFETERIA_TERRAZA',
    nombre: 'Cafetería',
    categoria: 'comida',
    importancia: 1,
    funcion: 'Comida',
    descripcion: 'Desayunos, almuerzos y refrigerios, con terraza al aire libre.',
    horario: { dias: LUNES_A_VIERNES, abre: '07:00', cierra: '19:00' },
    ejemplo: true,
  },
  {
    id: 'EDIF_02',
    nombre: 'San Ignacio de Loyola',
    categoria: 'edificio',
    importancia: 2,
    funcion: 'Vinculación con la comunidad',
    descripcion: 'Oficinas de vinculación, información y prácticas preprofesionales.',
    horario: OFICINA,
    ejemplo: true,
  },
  { 
    id: 'EDIF_06', 
    nombre: 'Emilio Lorenzo Stehle // Consultorio Jurídico Gratuito S. Tómas Moro ', 
    categoria: 'edificio', 
    importancia: 2,
    descripcion: 'Edificio Alfa y Omega' 
  },
  { id: 'EDIF_08', nombre: 'Edificio 8', categoria: 'edificio', importancia: 2 },
  { 
    id: 'EDIF_15',
    nombre: 'Clara de Asís', 
    categoria: 'edificio', 
    importancia: 2,
    descripcion: 'Laboratorios de computo //Ayuda con el portas' 
  },
  { id: 'EDIF_16', nombre: 'Edificio 16', categoria: 'edificio', importancia: 2 },
  {
    id: 'CHOZAS',
    nombre: 'Atrium',
    categoria: 'area-verde',
    importancia: 2,
    funcion: 'Zona de descanso',
    descripcion: 'Chozas de techo rojo para descansar y estudiar al aire libre.',
    ejemplo: true,
  },
  {
    id: 'COWORKING',
    nombre: 'Coworking',
    categoria: 'servicio',
    importancia: 2,
    funcion: 'Espacio de trabajo compartido',
    horario: JORNADA,
    ejemplo: true,
  },
  { id: 'Parqueadero_Oeste', nombre: 'Parqueadero oeste', categoria: 'parqueo', importancia: 2 },
  {
    id: 'Parqueadero_Cubierto',
    nombre: 'Parqueadero cubierto',
    categoria: 'parqueo',
    importancia: 2,
  },
  {
    id: 'Parqueadero_Arbolado',
    nombre: 'Parqueadero arbolado',
    categoria: 'parqueo',
    importancia: 2,
  },
  {
    id: 'Plaza_Academica',
    nombre: 'Palmario',
    categoria: 'area-verde',
    importancia: 1,
    descripcion: 'Zona Recreativa, Descanso, Estudio',
  },
  { id: 'Cancha_Futbol', nombre: 'Cancha de fútbol', categoria: 'area-verde', importancia: 2 },
  { id: 'EDIF_07', nombre: 'Bar', categoria: 'comida', importancia: 3 },
  { id: 'EDIF_10', nombre: 'Polideportivo', categoria: 'edificio', importancia: 3 },
  { id: 'EDIF_11', nombre: 'Edificio 11', categoria: 'edificio', importancia: 3 },
  { id: 'EDIF_12', nombre: 'Edificio 12', categoria: 'edificio', importancia: 3 },
  { id: 'EDIF_13', nombre: 'Edificio 13', categoria: 'edificio', importancia: 3 },
  { id: 'EDIF_14', nombre: 'Edificio 14', categoria: 'edificio', importancia: 3 },
  { id: 'Cancha_Multiple', nombre: 'Cancha múltiple', categoria: 'area-verde', importancia: 3 },
  {
    id: 'Parqueadero_SanJose',
    nombre: 'Parqueadero San José',
    categoria: 'parqueo',
    importancia: 3,
  },
  { id: 'Pileta', nombre: 'Zona de descanso', categoria: 'area-verde', importancia: 3 },
]

export const NOMBRE_CATEGORIA: Record<CategoriaLugar, { uno: string; varios: string }> = {
  edificio: { uno: 'Edificio', varios: 'Edificios' },
  servicio: { uno: 'Espacio de servicio', varios: 'Espacios de servicio' },
  comida: { uno: 'Comida', varios: 'Comida' },
  parqueo: { uno: 'Parqueadero', varios: 'Parqueaderos' },
  'area-verde': { uno: 'Área exterior', varios: 'Áreas exteriores' },
}
