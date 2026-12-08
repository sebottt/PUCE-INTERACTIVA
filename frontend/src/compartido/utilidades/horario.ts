import type { Horario } from '@/tipos/contenido'

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

const aMinutos = (hora: string) => {
  const [h, m] = hora.split(':').map(Number)
  return h * 60 + m
}

const mayuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)

/** «Lunes a viernes» · «Lunes, miércoles y viernes» · «Sábado». */
export function describirDias(dias: number[]): string {
  const ordenados = [...new Set(dias)].sort((a, b) => a - b)
  if (!ordenados.length) return ''
  const seguidos = ordenados.every((dia, i) => i === 0 || dia === ordenados[i - 1] + 1)
  if (ordenados.length > 2 && seguidos) {
    return mayuscula(`${DIAS[ordenados[0]]} a ${DIAS[ordenados[ordenados.length - 1]]}`)
  }
  const nombres = ordenados.map((dia) => DIAS[dia])
  const ultimo = nombres.pop()
  return mayuscula(nombres.length ? `${nombres.join(', ')} y ${ultimo}` : (ultimo ?? ''))
}

/** «Lunes a viernes, 07:00 – 21:00» */
export function describirHorario(horario: Horario): string {
  return `${describirDias(horario.dias)}, ${horario.abre} – ${horario.cierra}`
}

/** Si atiende en este momento (hora local del dispositivo, que en el campus es la de Ecuador). */
export function estaAbierto(horario: Horario, ahora = new Date()): boolean {
  if (!horario.dias.includes(ahora.getDay())) return false
  const minutos = ahora.getHours() * 60 + ahora.getMinutes()
  return minutos >= aMinutos(horario.abre) && minutos < aMinutos(horario.cierra)
}
