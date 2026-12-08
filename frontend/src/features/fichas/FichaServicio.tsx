import { Link, useParams } from 'react-router-dom'
import {
  obtenerLugar,
  obtenerServicio,
  rutaLugar,
  rutaTramite,
  tramitesDeServicio,
} from '@/servicios/contenido'
import {
  EnlaceVolver,
  FichaNoEncontrada,
  FilaEnlace,
  HorarioAtencion,
  MarcaEjemplo,
} from './PartesFicha'

/** Ficha de un servicio: qué ofrece, dónde, cuándo y sus trámites (RF-09, RF-11). */
export function FichaServicio() {
  const { id = '' } = useParams()
  const servicio = obtenerServicio(id)
  if (!servicio) return <FichaNoEncontrada mensaje="No encontramos este servicio" />
  const lugar = obtenerLugar(servicio.lugarId)
  const tramites = tramitesDeServicio(servicio.id)

  return (
    <article className="ficha" data-categoria="servicio">
      {lugar && <EnlaceVolver a={rutaLugar(lugar)}>{lugar.nombre}</EnlaceVolver>}
      <p className="ficha__sobretitulo">Servicio</p>
      <h2 className="ficha__titulo" tabIndex={-1}>
        {servicio.nombre}
      </h2>
      {servicio.ejemplo && <MarcaEjemplo />}
      <p className="ficha__texto">{servicio.descripcion}</p>

      <dl className="ficha__datos">
        {lugar && (
          <>
            <dt>Dónde</dt>
            <dd>
              <Link to={rutaLugar(lugar)}>{lugar.nombre}</Link>
              {servicio.ubicacion && ` · ${servicio.ubicacion}`}
            </dd>
          </>
        )}
        {servicio.horario && (
          <>
            <dt>Horario</dt>
            <dd>
              <HorarioAtencion horario={servicio.horario} />
            </dd>
          </>
        )}
        {servicio.contacto && (
          <>
            <dt>Contacto</dt>
            <dd>{servicio.contacto}</dd>
          </>
        )}
      </dl>

      <h3 className="ficha__subtitulo">Trámites ({tramites.length})</h3>
      {tramites.length ? (
        <ul className="lista-enlaces">
          {tramites.map((tramite) => (
            <FilaEnlace
              key={tramite.id}
              a={rutaTramite(tramite)}
              icono="tramite"
              titulo={tramite.nombre}
              categoria="tramite"
            />
          ))}
        </ul>
      ) : (
        <p className="ficha__texto ficha__texto--suave">
          Este servicio no tiene trámites publicados.
        </p>
      )}
    </article>
  )
}
