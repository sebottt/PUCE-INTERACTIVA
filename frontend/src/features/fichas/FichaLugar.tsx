import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useAhora } from '@/compartido/hooks/useAhora'
import { estaAbierto } from '@/compartido/utilidades/horario'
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
  MetaFicha,
} from './PartesFicha'
import { Pestanas } from './Pestanas'

/** Ficha de un edificio o área (RF-07, RF-08), con sus servicios y trámites (RF-09, RF-11). */
export function FichaLugar() {
  const { slug = '' } = useParams()
  const lugar = obtenerLugarPorSlug(slug)
  if (!lugar) return <FichaNoEncontrada mensaje="No encontramos este lugar" />
  // La clave reinicia la pestaña elegida al pasar a otro lugar.
  return <ContenidoLugar key={lugar.id} lugar={lugar} />
}

type Seccion = 'informacion' | 'servicios' | 'tramites'

function ContenidoLugar({ lugar }: { lugar: Lugar }) {
  const servicios = serviciosDeLugar(lugar.id)
  const tramites = tramitesDeLugar(lugar.id)
  const tieneInformacion = Boolean(lugar.descripcion || lugar.plantas?.length || lugar.horario)
  const [seccion, setSeccion] = useState<Seccion>('informacion')
  const ahora = useAhora()
  const categoria = NOMBRE_CATEGORIA[lugar.categoria].uno

  return (
    <article className="ficha" data-categoria={lugar.categoria}>
      <EnlaceVolver a="/lista">Directorio</EnlaceVolver>
      <p className="ficha__sobretitulo">
        {lugar.funcion ? `${categoria} · ${lugar.funcion}` : categoria}
      </p>
      <h2 className="ficha__titulo" tabIndex={-1}>
        {lugar.nombre}
      </h2>
      <MetaFicha horario={lugar.horario} ejemplo={lugar.ejemplo} />
      {lugar.etiquetas && (
        <ul className="ficha__etiquetas" aria-label="Qué hay aquí">
          {lugar.etiquetas.map((etiqueta) => (
            <li key={etiqueta}>{etiqueta}</li>
          ))}
        </ul>
      )}

      <Pestanas
        etiqueta="Secciones de la ficha"
        actual={seccion}
        alElegir={setSeccion}
        pestanas={[
          { id: 'informacion', texto: 'Información' },
          { id: 'servicios', texto: `Servicios (${servicios.length})` },
          { id: 'tramites', texto: `Trámites (${tramites.length})` },
        ]}
      >
        {seccion === 'informacion' &&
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

        {seccion === 'servicios' &&
          (servicios.length ? (
            <ul className="lista-enlaces">
              {servicios.map((servicio) => (
                <FilaEnlace
                  key={servicio.id}
                  a={rutaServicio(servicio)}
                  tipo="servicio"
                  titulo={servicio.nombre}
                  detalle={servicio.descripcion}
                  abierto={servicio.horario && estaAbierto(servicio.horario, ahora)}
                />
              ))}
            </ul>
          ) : (
            <p className="ficha__texto ficha__texto--suave">
              Este lugar no tiene servicios publicados.
            </p>
          ))}

        {seccion === 'tramites' &&
          (tramites.length ? (
            <ul className="lista-enlaces">
              {tramites.map((tramite) => (
                <FilaEnlace
                  key={tramite.id}
                  a={rutaTramite(tramite)}
                  tipo="tramite"
                  titulo={tramite.nombre}
                  detalle={tramite.ubicacion}
                />
              ))}
            </ul>
          ) : (
            <p className="ficha__texto ficha__texto--suave">
              Aquí no se hacen trámites publicados.
            </p>
          ))}
      </Pestanas>
    </article>
  )
}
