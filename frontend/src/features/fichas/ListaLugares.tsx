import { LUGARES, NOMBRE_CATEGORIA } from '@/datos/lugares'
import { SERVICIOS, TRAMITES } from '@/datos/servicios'
import { obtenerLugar, rutaLugar, rutaServicio, rutaTramite } from '@/servicios/contenido'
import type { CategoriaLugar } from '@/tipos/contenido'
import { FilaEnlace } from './PartesFicha'

const ORDEN: CategoriaLugar[] = ['edificio', 'servicio', 'comida', 'parqueo', 'area-verde']

const porNombre = (a: { nombre: string }, b: { nombre: string }) =>
  a.nombre.localeCompare(b.nombre, 'es', { numeric: true })

/**
 * Todo el contenido del mapa en texto (RNF-08): para quien no puede o no quiere usar el 3D,
 * con lector de pantalla, en un equipo sin aceleración gráfica o con datos limitados.
 */
export function ListaLugares() {
  return (
    <article className="ficha">
      <p className="ficha__sobretitulo">Vista en texto</p>
      <h2 className="ficha__titulo" tabIndex={-1}>
        Todo el campus
      </h2>
      <p className="ficha__texto">
        Los mismos lugares, servicios y trámites del mapa, en una lista. Elige uno para ver su
        ficha.
      </p>

      {ORDEN.map((categoria) => {
        const lugares = LUGARES.filter((lugar) => lugar.categoria === categoria).sort(porNombre)
        if (!lugares.length) return null
        return (
          <section key={categoria} className="ficha__grupo">
            <h3 className="ficha__subtitulo">
              {NOMBRE_CATEGORIA[categoria].varios} ({lugares.length})
            </h3>
            <ul className="lista-enlaces">
              {lugares.map((lugar) => (
                <FilaEnlace
                  key={lugar.id}
                  a={rutaLugar(lugar)}
                  icono="lugar"
                  titulo={lugar.nombre}
                  detalle={lugar.funcion}
                  categoria={lugar.categoria}
                />
              ))}
            </ul>
          </section>
        )
      })}

      <section className="ficha__grupo">
        <h3 className="ficha__subtitulo">Servicios ({SERVICIOS.length})</h3>
        <ul className="lista-enlaces">
          {[...SERVICIOS].sort(porNombre).map((servicio) => (
            <FilaEnlace
              key={servicio.id}
              a={rutaServicio(servicio)}
              icono="servicio"
              titulo={servicio.nombre}
              detalle={obtenerLugar(servicio.lugarId)?.nombre}
              categoria="servicio"
            />
          ))}
        </ul>
      </section>

      <section className="ficha__grupo">
        <h3 className="ficha__subtitulo">Trámites ({TRAMITES.length})</h3>
        <ul className="lista-enlaces">
          {[...TRAMITES].sort(porNombre).map((tramite) => (
            <FilaEnlace
              key={tramite.id}
              a={rutaTramite(tramite)}
              icono="tramite"
              titulo={tramite.nombre}
              detalle={obtenerLugar(tramite.lugarId)?.nombre}
              categoria="tramite"
            />
          ))}
        </ul>
      </section>
    </article>
  )
}
