import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Icono, type NombreIcono } from '@/compartido/componentes/Icono'
import { describirHorario, estaAbierto } from '@/compartido/utilidades/horario'
import type { Horario } from '@/tipos/contenido'

/** La hora actual, al minuto: «Abierto ahora» cambia solo si la ficha queda abierta. */
function useAhora() {
  const [ahora, setAhora] = useState(() => new Date())
  useEffect(() => {
    const reloj = window.setInterval(() => setAhora(new Date()), 60_000)
    return () => window.clearInterval(reloj)
  }, [])
  return ahora
}

export function HorarioAtencion({ horario }: { horario: Horario }) {
  const abierto = estaAbierto(horario, useAhora())
  return (
    <span className="horario">
      <span>{describirHorario(horario)}</span>
      <span className="horario__estado" data-abierto={abierto ? '' : undefined}>
        {abierto ? 'Abierto ahora' : 'Cerrado ahora'}
      </span>
    </span>
  )
}

/** Aviso de que el contenido no es oficial todavía. */
export function MarcaEjemplo() {
  return <p className="ficha__ejemplo">Contenido de ejemplo</p>
}

/** Enlace a la ficha de la que se viene: «← Aulario 2». */
export function EnlaceVolver({ a, children }: { a: string; children: ReactNode }) {
  return (
    <Link className="ficha__volver" to={a}>
      <Icono nombre="atras" tamano={16} />
      {children}
    </Link>
  )
}

type FilaProps = {
  a: string
  icono: NombreIcono
  titulo: string
  detalle?: string
  /** Para el color del ícono */
  categoria: string
}

/** Fila que lleva a otra ficha: un servicio, un trámite o un lugar (RF-11). */
export function FilaEnlace({ a, icono, titulo, detalle, categoria }: FilaProps) {
  return (
    <li>
      <Link className="fila-enlace" to={a} data-categoria={categoria}>
        <span className="fila-enlace__icono" aria-hidden="true">
          <Icono nombre={icono} tamano={18} />
        </span>
        <span className="fila-enlace__texto">
          <span className="fila-enlace__titulo">{titulo}</span>
          {detalle && <span className="fila-enlace__detalle">{detalle}</span>}
        </span>
        <Icono nombre="siguiente" tamano={16} />
      </Link>
    </li>
  )
}

/** Ficha que no existe: dirección vieja, mal copiada o contenido desactivado. */
export function FichaNoEncontrada({ mensaje }: { mensaje: string }) {
  return (
    <article className="ficha">
      <p className="ficha__sobretitulo">Sin resultados</p>
      <h2 className="ficha__titulo" tabIndex={-1}>
        {mensaje}
      </h2>
      <p className="ficha__texto">
        Puede que la dirección esté incompleta o que la ficha ya no esté publicada. Búscala por su
        nombre o revisa la lista completa.
      </p>
      <div className="ficha__acciones">
        <Link className="boton-primario" to="/lista">
          <Icono nombre="lista" tamano={18} />
          Ver todo como lista
        </Link>
      </div>
    </article>
  )
}
