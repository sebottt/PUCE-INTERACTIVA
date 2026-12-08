import { Link, useParams } from 'react-router-dom'
import { Icono } from '@/compartido/componentes/Icono'
import {
  obtenerLugar,
  obtenerServicio,
  obtenerTramite,
  rutaLugar,
  rutaServicio,
} from '@/servicios/contenido'
import {
  AccionesFicha,
  EnlaceVolver,
  FichaNoEncontrada,
  HorarioAtencion,
  MetaFicha,
} from './PartesFicha'

/**
 * Detalle de un trámite (RF-10): pasos numerados y, cuando aplica, requisitos, documentos,
 * horario, contacto y condiciones. Lleva al lugar y al servicio relacionados (RF-11).
 */
export function FichaTramite() {
  const { id = '' } = useParams()
  const tramite = obtenerTramite(id)
  if (!tramite) return <FichaNoEncontrada mensaje="No encontramos este trámite" />
  const lugar = obtenerLugar(tramite.lugarId)
  const servicio = tramite.servicioId ? obtenerServicio(tramite.servicioId) : undefined

  const datos = [
    { termino: 'Requisitos', valor: tramite.requisitos },
    { termino: 'Documentos', valor: tramite.documentos },
    {
      termino: 'Horario',
      valor: tramite.horario && <HorarioAtencion horario={tramite.horario} />,
    },
    { termino: 'Contacto', valor: tramite.contacto },
    { termino: 'Condiciones', valor: tramite.condiciones },
  ].filter(({ valor }) => valor)

  return (
    <article className="ficha" data-categoria="tramite">
      {lugar && <EnlaceVolver a={rutaLugar(lugar)}>{lugar.nombre}</EnlaceVolver>}
      <p className="ficha__sobretitulo">Trámite</p>
      <h2 className="ficha__titulo ficha__titulo--largo" tabIndex={-1}>
        {tramite.nombre}
      </h2>
      <MetaFicha horario={tramite.horario} ejemplo={tramite.ejemplo} />
      {lugar && (
        <p className="ficha__donde">
          Se realiza en:{' '}
          <strong>
            <Link to={rutaLugar(lugar)}>{lugar.nombre}</Link>
            {tramite.ubicacion && ` · ${tramite.ubicacion.toLowerCase()}`}
          </strong>
        </p>
      )}

      <h3 className="ficha__subtitulo">Pasos</h3>
      <ol className="pasos">
        {tramite.pasos.map((paso) => (
          <li key={paso}>{paso}</li>
        ))}
      </ol>

      {datos.length > 0 && (
        <dl className="ficha__datos">
          {datos.map(({ termino, valor }) => (
            <div key={termino} className="ficha__dato">
              <dt>{termino}</dt>
              <dd>{valor}</dd>
            </div>
          ))}
        </dl>
      )}

      <AccionesFicha>
        {lugar && (
          <Link className="boton-primario" to={rutaLugar(lugar)}>
            <Icono nombre="lugar" tamano={18} />
            Ver el lugar
          </Link>
        )}
        {servicio && (
          <Link className="boton-secundario" to={rutaServicio(servicio)}>
            <Icono nombre="servicio" tamano={18} />
            Ver el servicio
          </Link>
        )}
      </AccionesFicha>
    </article>
  )
}
