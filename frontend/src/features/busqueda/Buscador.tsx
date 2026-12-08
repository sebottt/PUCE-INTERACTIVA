import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icono, type NombreIcono } from '@/compartido/componentes/Icono'
import {
  buscar,
  destacados,
  partesResaltadas,
  sugerirCorreccion,
  type Resultado,
  type TipoResultado,
} from './buscar'
import './busqueda.css'

const GRUPOS: { tipo: TipoResultado; titulo: string; vacio: string }[] = [
  { tipo: 'tramite', titulo: 'Trámites', vacio: 'Ningún trámite coincide.' },
  { tipo: 'servicio', titulo: 'Servicios', vacio: 'Ningún servicio coincide.' },
  { tipo: 'lugar', titulo: 'Lugares', vacio: 'Ningún lugar se llama así.' },
]

const ICONO: Record<TipoResultado, NombreIcono> = {
  tramite: 'tramite',
  servicio: 'servicio',
  lugar: 'lugar',
}

const plural = (cantidad: number, uno: string, varios: string) =>
  `${cantidad} ${cantidad === 1 ? uno : varios}`

/**
 * Buscador de lugares, servicios y trámites (RF-05). Al elegir un resultado se abre su ficha y el
 * mapa se centra en su edificio (RF-06). Sin coincidencias, lo dice y propone otra búsqueda (RF-20).
 */
export function Buscador() {
  const navegar = useNavigate()
  const base = useId()
  const idLista = `${base}-lista`
  const campo = useRef<HTMLInputElement>(null)
  const [consulta, setConsulta] = useState('')
  const [abierto, setAbierto] = useState(false)
  const [activo, setActivo] = useState(-1)

  const hayTexto = consulta.trim().length > 0
  const resultados = useMemo(() => buscar(consulta), [consulta])
  const sinResultados = hayTexto && resultados.total === 0
  const sugerencia = useMemo(
    () => (sinResultados ? sugerirCorreccion(consulta) : null),
    [sinResultados, consulta],
  )

  // Lo que se puede elegir, en el orden en que se recorre con las flechas.
  const secciones = useMemo(() => {
    if (!hayTexto || sinResultados) {
      return [{ clave: 'destacados', titulo: 'Lo más buscado', vacio: '', opciones: destacados() }]
    }
    return GRUPOS.map(({ tipo, titulo, vacio }) => {
      const propios =
        tipo === 'tramite'
          ? resultados.tramites
          : tipo === 'servicio'
            ? resultados.servicios
            : resultados.lugares
      const relacionados = tipo === 'lugar' && !propios.length ? resultados.lugaresRelacionados : []
      return {
        clave: tipo,
        titulo: `${titulo} · ${propios.length}`,
        vacio: propios.length
          ? ''
          : relacionados.length
            ? `${vacio} Lo que encontraste está en:`
            : vacio,
        opciones: propios.length ? propios : relacionados,
      }
    })
  }, [hayTexto, sinResultados, resultados])
  const opciones = secciones.flatMap((seccion) => seccion.opciones)
  const inicios = secciones.map((_, i) =>
    secciones.slice(0, i).reduce((suma, seccion) => suma + seccion.opciones.length, 0),
  )

  const anuncio = !abierto
    ? ''
    : !hayTexto
      ? ''
      : sinResultados
        ? `No encontramos «${consulta.trim()}».${sugerencia ? ` Prueba con «${sugerencia}».` : ''}`
        : `${plural(resultados.tramites.length, 'trámite', 'trámites')}, ${plural(resultados.servicios.length, 'servicio', 'servicios')} y ${plural(resultados.lugares.length, 'lugar', 'lugares')}.`

  useEffect(() => {
    if (activo >= 0)
      document.getElementById(`${base}-${activo}`)?.scrollIntoView?.({ block: 'nearest' })
  }, [activo, base])

  const cambiarConsulta = (texto: string) => {
    setConsulta(texto)
    setActivo(-1)
    setAbierto(true)
  }

  const elegir = (resultado: Resultado) => {
    setAbierto(false)
    setActivo(-1)
    campo.current?.blur()
    navegar(resultado.ruta)
  }

  const alPresionar = (evento: KeyboardEvent<HTMLInputElement>) => {
    const total = opciones.length
    switch (evento.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        evento.preventDefault()
        if (!abierto) setAbierto(true)
        if (!total) return
        const paso = evento.key === 'ArrowDown' ? 1 : -1
        setActivo((actual) =>
          actual < 0 && paso < 0 ? total - 1 : (actual + paso + total) % total,
        )
        break
      }
      case 'Enter': {
        const elegido = opciones[activo] ?? (hayTexto && !sinResultados ? opciones[0] : undefined)
        if (elegido) {
          evento.preventDefault()
          elegir(elegido)
        }
        break
      }
      case 'Escape':
        // No llega a la ficha abierta: Escape aquí solo cierra la lista o borra el texto.
        evento.stopPropagation()
        if (abierto) setAbierto(false)
        else setConsulta('')
        setActivo(-1)
        break
    }
  }

  return (
    <div
      className="buscador"
      onBlur={(evento) => {
        if (!evento.currentTarget.contains(evento.relatedTarget)) setAbierto(false)
      }}
    >
      <div className="buscador__campo">
        <Icono nombre="buscar" tamano={20} />
        <input
          ref={campo}
          type="text"
          role="combobox"
          aria-label="Buscar en el campus"
          aria-expanded={abierto}
          aria-controls={idLista}
          aria-autocomplete="list"
          aria-activedescendant={activo >= 0 ? `${base}-${activo}` : undefined}
          placeholder="Busca un edificio, servicio o trámite"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="search"
          value={consulta}
          onChange={(evento) => cambiarConsulta(evento.target.value)}
          onFocus={() => setAbierto(true)}
          onClick={() => setAbierto(true)}
          onKeyDown={alPresionar}
        />
        {consulta && (
          <button
            type="button"
            className="buscador__borrar"
            aria-label="Borrar la búsqueda"
            onClick={() => {
              cambiarConsulta('')
              campo.current?.focus()
            }}
          >
            <Icono nombre="cerrar" tamano={18} />
          </button>
        )}
      </div>

      <div className="buscador__desplegable" hidden={!abierto}>
        {sinResultados && (
          <div className="buscador__sin-resultados">
            <p className="buscador__aviso">No encontramos «{consulta.trim()}»</p>
            <p className="buscador__consejo">
              Revisa cómo lo escribiste o prueba con otra palabra. También puedes buscar por
              servicio o trámite.
            </p>
            {sugerencia && (
              <p className="buscador__sugerencia">
                Prueba con{' '}
                <button
                  type="button"
                  className="buscador__chip"
                  onClick={() => {
                    cambiarConsulta(sugerencia)
                    campo.current?.focus()
                  }}
                >
                  {sugerencia}
                </button>
              </p>
            )}
          </div>
        )}

        <div id={idLista} role="listbox" aria-label="Resultados de la búsqueda">
          {secciones.map((seccion, numero) => (
            <div
              key={seccion.clave}
              role="group"
              aria-labelledby={`${base}-${seccion.clave}`}
              className="buscador__grupo"
            >
              <p id={`${base}-${seccion.clave}`} className="buscador__titulo-grupo">
                {seccion.titulo}
              </p>
              {seccion.vacio && (
                <p className="buscador__vacio" aria-hidden="true">
                  {seccion.vacio}
                </p>
              )}
              {seccion.opciones.map((opcion, i) => {
                const posicion = inicios[numero] + i
                return (
                  <div
                    key={`${opcion.tipo}-${opcion.id}`}
                    id={`${base}-${posicion}`}
                    role="option"
                    aria-selected={posicion === activo}
                    className="buscador__opcion"
                    data-categoria={opcion.categoria}
                    // El campo conserva el foco: el clic no debe cerrar la lista antes de elegir.
                    onMouseDown={(evento) => evento.preventDefault()}
                    onMouseMove={() => setActivo(posicion)}
                    // El foco vive en el campo (aria-activedescendant); si una opción llegara a
                    // tenerlo, Enter y Espacio también la eligen.
                    tabIndex={-1}
                    onClick={() => elegir(opcion)}
                    onKeyDown={(evento) => {
                      if (evento.key === 'Enter' || evento.key === ' ') {
                        evento.preventDefault()
                        elegir(opcion)
                      }
                    }}
                  >
                    <span className="buscador__icono" aria-hidden="true">
                      <Icono nombre={ICONO[opcion.tipo]} tamano={18} />
                    </span>
                    <span className="buscador__texto">
                      <span className="buscador__nombre">
                        {partesResaltadas(opcion.titulo, consulta).map((parte, i) =>
                          parte.marcado ? <mark key={i}>{parte.texto}</mark> : parte.texto,
                        )}
                      </span>
                      <span className="buscador__detalle">{opcion.detalle}</span>
                    </span>
                    <Icono nombre="siguiente" tamano={16} />
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>

      <p className="solo-lectores" aria-live="polite">
        {anuncio}
      </p>
    </div>
  )
}
