import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { useParams } from 'react-router-dom'
import { NOMBRE_CATEGORIA } from '@/datos/lugares'
import {
  obtenerLugarPorSlug,
  rutaServicio,
  rutaTramite,
  serviciosDeLugar,
  tramitesDeLugar,
} from '@/servicios/contenido'
import type { Lugar } from '@/tipos/contenido'
import {
  EnlaceVolver,
  FichaNoEncontrada,
  FilaEnlace,
  HorarioAtencion,
  MarcaEjemplo,
} from './PartesFicha'

/** Ficha de un edificio o área (RF-07, RF-08), con sus servicios y trámites (RF-09, RF-11). */
export function FichaLugar() {
  const { slug = '' } = useParams()
  const lugar = obtenerLugarPorSlug(slug)
  if (!lugar) return <FichaNoEncontrada mensaje="No encontramos este lugar" />
  // La clave reinicia la pestaña elegida al pasar a otro lugar.
  return <ContenidoLugar key={lugar.id} lugar={lugar} />
}

type Pestana = 'informacion' | 'servicios' | 'tramites'

function ContenidoLugar({ lugar }: { lugar: Lugar }) {
  const base = useId()
  const servicios = serviciosDeLugar(lugar.id)
  const tramites = tramitesDeLugar(lugar.id)
  const tieneInformacion = Boolean(lugar.descripcion || lugar.plantas?.length || lugar.horario)
  const [pestana, setPestana] = useState<Pestana>('informacion')
  const botones = useRef(new Map<Pestana, HTMLButtonElement>())

  const pestanas: { id: Pestana; texto: string }[] = [
    { id: 'informacion', texto: 'Información' },
    { id: 'servicios', texto: `Servicios (${servicios.length})` },
    { id: 'tramites', texto: `Trámites (${tramites.length})` },
  ]

  // Flechas entre pestañas, como en cualquier grupo de pestañas accesible.
  const alPresionar = (evento: KeyboardEvent) => {
    const actual = pestanas.findIndex(({ id }) => id === pestana)
    const destino =
      evento.key === 'ArrowRight'
        ? (actual + 1) % pestanas.length
        : evento.key === 'ArrowLeft'
          ? (actual - 1 + pestanas.length) % pestanas.length
          : evento.key === 'Home'
            ? 0
            : evento.key === 'End'
              ? pestanas.length - 1
              : -1
    if (destino < 0) return
    evento.preventDefault()
    const id = pestanas[destino].id
    setPestana(id)
    botones.current.get(id)?.focus()
  }

  const categoria = NOMBRE_CATEGORIA[lugar.categoria].uno

  return (
    <article className="ficha" data-categoria={lugar.categoria}>
      <EnlaceVolver a="/lista">Todos los lugares</EnlaceVolver>
      <p className="ficha__sobretitulo">
        {lugar.funcion ? `${categoria} · ${lugar.funcion}` : categoria}
      </p>
      <h2 className="ficha__titulo" tabIndex={-1}>
        {lugar.nombre}
      </h2>
      {lugar.ejemplo && <MarcaEjemplo />}
      {lugar.etiquetas && (
        <ul className="ficha__etiquetas" aria-label="Qué hay aquí">
          {lugar.etiquetas.map((etiqueta) => (
            <li key={etiqueta}>{etiqueta}</li>
          ))}
        </ul>
      )}

      <div className="pestanas" role="tablist" aria-label="Secciones de la ficha">
        {pestanas.map(({ id, texto }) => (
          <button
            key={id}
            ref={(boton) => {
              if (boton) botones.current.set(id, boton)
              else botones.current.delete(id)
            }}
            type="button"
            role="tab"
            id={`${base}-${id}`}
            aria-selected={pestana === id}
            aria-controls={`${base}-${id}-panel`}
            tabIndex={pestana === id ? 0 : -1}
            className="pestanas__pestana"
            onClick={() => setPestana(id)}
            onKeyDown={alPresionar}
          >
            {texto}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`${base}-${pestana}-panel`}
        aria-labelledby={`${base}-${pestana}`}
        className="ficha__seccion"
      >
        {pestana === 'informacion' &&
          (tieneInformacion ? (
            <>
              {lugar.descripcion && <p className="ficha__texto">{lugar.descripcion}</p>}
              {lugar.plantas && (
                <ul className="plantas" aria-label="Plantas">
                  {lugar.plantas.map((planta) => (
                    <li key={planta.nivel} className="plantas__planta">
                      <span className="plantas__nivel">{planta.nivel}</span>
                      <span>
                        <span className="plantas__nombre">{planta.nombre}</span>
                        {planta.detalle && (
                          <span className="plantas__detalle">{planta.detalle}</span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {lugar.horario && (
                <dl className="ficha__datos">
                  <dt>Horario</dt>
                  <dd>
                    <HorarioAtencion horario={lugar.horario} />
                  </dd>
                </dl>
              )}
            </>
          ) : (
            <p className="ficha__texto ficha__texto--suave">
              Todavía no hay información publicada de este lugar.
            </p>
          ))}

        {pestana === 'servicios' &&
          (servicios.length ? (
            <ul className="lista-enlaces">
              {servicios.map((servicio) => (
                <FilaEnlace
                  key={servicio.id}
                  a={rutaServicio(servicio)}
                  icono="servicio"
                  titulo={servicio.nombre}
                  detalle={servicio.descripcion}
                  categoria="servicio"
                />
              ))}
            </ul>
          ) : (
            <p className="ficha__texto ficha__texto--suave">
              Este lugar no tiene servicios publicados.
            </p>
          ))}

        {pestana === 'tramites' &&
          (tramites.length ? (
            <ul className="lista-enlaces">
              {tramites.map((tramite) => (
                <FilaEnlace
                  key={tramite.id}
                  a={rutaTramite(tramite)}
                  icono="tramite"
                  titulo={tramite.nombre}
                  detalle={tramite.ubicacion}
                  categoria="tramite"
                />
              ))}
            </ul>
          ) : (
            <p className="ficha__texto ficha__texto--suave">
              Aquí no se hacen trámites publicados.
            </p>
          ))}
      </div>
    </article>
  )
}
