import { useSearchParams } from 'react-router-dom'
import { useAhora } from '@/compartido/hooks/useAhora'
import { estaAbierto } from '@/compartido/utilidades/horario'
import { LUGARES, NOMBRE_CATEGORIA } from '@/datos/lugares'
import { SERVICIOS, TRAMITES } from '@/datos/servicios'
import { obtenerLugar, rutaLugar, rutaServicio, rutaTramite } from '@/servicios/contenido'
import type { CategoriaLugar, Horario } from '@/tipos/contenido'
import { FilaEnlace } from './PartesFicha'
import { Pestanas } from './Pestanas'

const ORDEN: CategoriaLugar[] = ['edificio', 'servicio', 'comida', 'parqueo', 'area-verde']

type Vista = 'lugares' | 'servicios' | 'tramites'
const VISTAS: Vista[] = ['lugares', 'servicios', 'tramites']

const porNombre = (a: { nombre: string }, b: { nombre: string }) =>
  a.nombre.localeCompare(b.nombre, 'es', { numeric: true })

/**
 * Todo el contenido del mapa en texto (RNF-08): para quien no puede o no quiere usar el 3D,
 * con lector de pantalla, en un equipo sin aceleración gráfica o con datos limitados.
 * La pestaña elegida va en la dirección (`?ver=tramites`): se puede compartir y el botón
 * «atrás» del navegador vuelve a ella.
 */
export function ListaLugares() {
  const [parametros, setParametros] = useSearchParams()
  const pedida = parametros.get('ver') as Vista | null
  const vista: Vista = pedida && VISTAS.includes(pedida) ? pedida : 'lugares'
  const ahora = useAhora()
  const abierto = (horario?: Horario) => horario && estaAbierto(horario, ahora)

  const elegir = (nueva: Vista) =>
    setParametros(nueva === 'lugares' ? {} : { ver: nueva }, { replace: true })

  return (
    <article className="ficha">
      <h2 className="ficha__titulo" tabIndex={-1}>
        Directorio
      </h2>

      <Pestanas
        etiqueta="Qué mostrar"
        actual={vista}
        alElegir={elegir}
        pestanas={[
          { id: 'lugares', texto: `Lugares (${LUGARES.length})` },
          { id: 'servicios', texto: `Servicios (${SERVICIOS.length})` },
          { id: 'tramites', texto: `Trámites (${TRAMITES.length})` },
        ]}
      >
        {vista === 'lugares' &&
          ORDEN.map((categoria) => {
            const lugares = LUGARES.filter((lugar) => lugar.categoria === categoria).sort(porNombre)
            if (!lugares.length) return null
            return (
              <section key={categoria} className="lista__grupo">
                <h3 className="lista__titulo">
                  {NOMBRE_CATEGORIA[categoria].varios}
                  <span className="lista__cantidad">{lugares.length}</span>
                </h3>
                <ul className="lista-enlaces">
                  {lugares.map((lugar) => (
                    <FilaEnlace
                      key={lugar.id}
                      a={rutaLugar(lugar)}
                      tipo={lugar.categoria}
                      titulo={lugar.nombre}
                      detalle={lugar.funcion}
                      abierto={abierto(lugar.horario)}
                    />
                  ))}
                </ul>
              </section>
            )
          })}

        {vista === 'servicios' && (
          <ul className="lista-enlaces">
            {[...SERVICIOS].sort(porNombre).map((servicio) => (
              <FilaEnlace
                key={servicio.id}
                a={rutaServicio(servicio)}
                tipo="servicio"
                titulo={servicio.nombre}
                detalle={obtenerLugar(servicio.lugarId)?.nombre}
                abierto={abierto(servicio.horario)}
              />
            ))}
          </ul>
        )}

        {vista === 'tramites' && (
          <ul className="lista-enlaces">
            {[...TRAMITES].sort(porNombre).map((tramite) => (
              <FilaEnlace
                key={tramite.id}
                a={rutaTramite(tramite)}
                tipo="tramite"
                titulo={tramite.nombre}
                detalle={obtenerLugar(tramite.lugarId)?.nombre}
              />
            ))}
          </ul>
        )}
      </Pestanas>
    </article>
  )
}
