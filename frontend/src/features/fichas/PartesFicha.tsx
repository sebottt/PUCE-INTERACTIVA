import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Icono, type NombreIcono } from '@/compartido/componentes/Icono'
import { useAhora } from '@/compartido/hooks/useAhora'
import { describirHorario, estaAbierto } from '@/compartido/utilidades/horario'
import type { CategoriaLugar, Horario } from '@/tipos/contenido'
import { EnCabecera, EnPie } from './RanurasFicha'
import './lista.css'

export function HorarioAtencion({ horario }: { horario: Horario }) {
  return <span>{describirHorario(horario)}</span>
}

/**
 * Debajo del título: si atiende ahora y si el contenido es de ejemplo. Es lo primero que se
 * busca de un vistazo, así que va a la vista aun con la hoja del teléfono plegada.
 */
export function MetaFicha({ horario, ejemplo }: { horario?: Horario; ejemplo?: boolean }) {
  const ahora = useAhora()
  if (!horario && !ejemplo) return null
  const abierto = horario && estaAbierto(horario, ahora)
  return (
    <div className="ficha__meta">
      {horario && (
        <span className="ficha__estado" data-abierto={abierto ? '' : undefined}>
          {abierto ? 'Abierto ahora' : 'Cerrado ahora'}
        </span>
      )}
      {/* Aviso de que el contenido no es oficial todavía. */}
      {ejemplo && <span className="ficha__ejemplo">Contenido de ejemplo</span>}
    </div>
  )
}

/** Botón para volver a la ficha de la que se viene. Va en la cabecera, junto a la X. */
export function EnlaceVolver({ a, children }: { a: string; children: ReactNode }) {
  return (
    <EnCabecera>
      <Link className="ficha__volver" to={a}>
        <span className="ficha__volver-icono" aria-hidden="true">
          <Icono nombre="atras" tamano={16} />
        </span>
        <span className="ficha__volver-texto">{children}</span>
      </Link>
    </EnCabecera>
  )
}

/** Acciones principales: fijas al pie del panel, a la vista aunque la ficha sea larga. */
export function AccionesFicha({ children }: { children: ReactNode }) {
  return (
    <EnPie>
      <div className="ficha__acciones">{children}</div>
    </EnPie>
  )
}

/** Qué abre la fila: un tipo de lugar o un trámite. Decide su ícono y su color. */
export type TipoFila = CategoriaLugar | 'tramite'

const ICONOS: Record<TipoFila, NombreIcono> = {
  edificio: 'edificio',
  servicio: 'servicio',
  comida: 'comida',
  parqueo: 'parqueo',
  'area-verde': 'exterior',
  tramite: 'tramite',
}

type FilaProps = {
  a: string
  tipo: TipoFila
  titulo: string
  detalle?: string
  /** Si tiene horario: si atiende en este momento. Sin horario no se muestra nada. */
  abierto?: boolean
}

/** Fila que lleva a otra ficha: un servicio, un trámite o un lugar (RF-11). */
export function FilaEnlace({ a, tipo, titulo, detalle, abierto }: FilaProps) {
  return (
    <li>
      <Link className="fila-enlace" to={a} data-tipo={tipo}>
        <span className="fila-enlace__icono">
          <Icono nombre={ICONOS[tipo]} tamano={18} />
        </span>
        <span className="fila-enlace__texto">
          <span className="fila-enlace__titulo">{titulo}</span>
          {detalle && <span className="fila-enlace__detalle">{detalle}</span>}
        </span>
        {abierto !== undefined && (
          <span className="fila-enlace__estado" data-abierto={abierto ? '' : undefined}>
            {abierto ? 'Abierto' : 'Cerrado'}
          </span>
        )}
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
      <AccionesFicha>
        <Link className="boton-primario" to="/lista">
          <Icono nombre="lista" tamano={18} />
          Ver todo como lista
        </Link>
      </AccionesFicha>
    </article>
  )
}
