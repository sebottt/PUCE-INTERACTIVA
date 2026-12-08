import { useLayoutEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import type { CameraControlsImpl } from '@react-three/drei'
import { Box3, Vector3, type Object3D } from 'three'
import { LUGARES } from '@/datos/lugares'
import type { Lugar } from '@/tipos/contenido'
import { useSeleccion } from '@/estado/seleccion'
import { nivelDeDetalle } from './camara'
import { elegirEtiquetasVisibles, type CajaEnPantalla } from './etiquetas'

export type Etiqueta = Lugar & { ancla: Vector3; alta: boolean }

/** Nodo HTML de cada etiqueta, por id de lugar. Lo llena la capa y lo mueve el proyector. */
export type NodosEtiquetas = Map<string, HTMLElement>

/** Ancla de cada etiqueta: el centro del techo del objeto en el modelo. */
function ubicarEtiquetas(escena: Object3D): Etiqueta[] {
  const caja = new Box3()
  return LUGARES.flatMap((lugar) => {
    const objeto = escena.getObjectByName(lugar.id)
    if (!objeto) return []
    caja.setFromObject(objeto)
    const centro = caja.getCenter(new Vector3())
    const alto = caja.max.y - caja.min.y
    return [{ ...lugar, ancla: centro.setY(caja.max.y), alta: alto > 4 }]
  })
}

// Medidas aproximadas de la píldora (texto de 12,5 px) para detectar choques en pantalla.
const ANCHO_LETRA = 7.4
const ANCHO_EXTRA = 38
const ALTO_PILDORA = 28
const SEPARACION = 6
/** La etiqueta del lugar seleccionado usa texto más grande (14 px) y más relleno. */
const ESCALA_SELECCIONADA = 1.15

/** Ubica la etiqueta en pantalla, o la oculta si no le toca mostrarse en este cuadro. */
function mostrarEtiqueta(nodo: HTMLElement, posicion: { x: number; y: number } | undefined) {
  if (posicion) {
    nodo.style.transform = `translate(${posicion.x}px, ${posicion.y}px)`
    nodo.dataset.visible = ''
  } else if (nodo.dataset.visible !== undefined) {
    delete nodo.dataset.visible
  }
}

/**
 * Dentro del lienzo: proyecta cada ancla en cada cuadro y decide qué etiquetas caben.
 * Como en un mapa: de lejos solo los lugares principales y, si dos se pisan, queda el más
 * importante. Escribe la posición directo en el DOM, sin volver a renderizar React.
 */
export function ProyectorEtiquetas({
  escena,
  nodos,
  alUbicar,
}: {
  escena: Object3D
  nodos: NodosEtiquetas
  alUbicar: (etiquetas: Etiqueta[]) => void
}) {
  const etiquetas = useMemo(() => ubicarEtiquetas(escena), [escena])
  const proyeccion = useMemo(() => new Vector3(), [])

  useLayoutEffect(() => alUbicar(etiquetas), [etiquetas, alUbicar])

  useFrame(({ camera, controls, size }) => {
    const distancia = (controls as CameraControlsImpl | null)?.distance
    if (distancia === undefined) return
    const nivel = nivelDeDetalle(distancia)
    const { seleccionado } = useSeleccion.getState()

    const candidatas: CajaEnPantalla[] = []
    const posiciones = new Map<string, { x: number; y: number }>()
    for (const etiqueta of etiquetas) {
      const elegida = etiqueta.id === seleccionado
      // La del lugar seleccionado se ve a cualquier distancia y gana a las demás.
      if (!elegida && etiqueta.importancia > nivel) continue
      proyeccion.copy(etiqueta.ancla).project(camera)
      // Detrás de la cámara o fuera de la pantalla: no compite por espacio.
      if (proyeccion.z > 1 || Math.abs(proyeccion.x) > 1.2 || Math.abs(proyeccion.y) > 1.2) continue
      const x = Math.round(((proyeccion.x + 1) / 2) * size.width)
      const y = Math.round(((1 - proyeccion.y) / 2) * size.height)
      const base = y - (etiqueta.alta ? 33 : 19)
      const ancho =
        (etiqueta.nombre.length * ANCHO_LETRA + ANCHO_EXTRA) * (elegida ? ESCALA_SELECCIONADA : 1)
      // Una etiqueta cortada por el borde se lee mal: aparece cuando cabe entera.
      if (x - ancho / 2 < 0 || x + ancho / 2 > size.width || base - ALTO_PILDORA < 0) continue
      posiciones.set(etiqueta.id, { x, y })
      candidatas.push({
        id: etiqueta.id,
        importancia: elegida ? 0 : etiqueta.importancia,
        izquierda: x - ancho / 2 - SEPARACION,
        derecha: x + ancho / 2 + SEPARACION,
        arriba: base - ALTO_PILDORA - SEPARACION,
        abajo: base + SEPARACION,
      })
    }

    const elegidas = elegirEtiquetasVisibles(candidatas)
    for (const [id, nodo] of nodos) {
      const posicion = posiciones.get(id)
      mostrarEtiqueta(nodo, elegidas.has(id) ? posicion : undefined)
    }
  })

  return null
}

/**
 * Fuera del lienzo: todas las etiquetas en una sola capa HTML. Así el navegador compone un
 * único plano sobre el mapa en vez de una capa por etiqueta que se mueve en cada cuadro.
 */
export function CapaEtiquetas({
  etiquetas,
  nodos,
}: {
  etiquetas: Etiqueta[]
  nodos: NodosEtiquetas
}) {
  const seleccionado = useSeleccion((estado) => estado.seleccionado)
  const seleccionar = useSeleccion((estado) => estado.seleccionar)
  return (
    // Rótulos visuales: la vista en texto para lectores de pantalla llega con I2 (RNF-08).
    <div className="mapa__etiquetas" aria-hidden="true">
      {etiquetas.map((etiqueta) => (
        <span
          key={etiqueta.id}
          ref={(nodo) => {
            if (!nodo) return
            nodos.set(etiqueta.id, nodo)
            return () => {
              nodos.delete(etiqueta.id)
            }
          }}
          className={[
            'etiqueta-lugar',
            etiqueta.alta && 'etiqueta-lugar--alta',
            etiqueta.id === seleccionado && 'etiqueta-lugar--seleccionada',
          ]
            .filter(Boolean)
            .join(' ')}
          data-categoria={etiqueta.categoria}
        >
          {/* Tocar el nombre también selecciona el lugar. Es un atajo para el puntero: la capa
              está oculta a los lectores de pantalla y fuera del orden del tabulador, porque con
              teclado se llega a los lugares desde la búsqueda y la vista en texto. */}
          <button
            type="button"
            tabIndex={-1}
            className="etiqueta-lugar__texto"
            onClick={() => seleccionar(etiqueta.id)}
          >
            {etiqueta.nombre}
          </button>
          <span className="etiqueta-lugar__linea" />
          <span className="etiqueta-lugar__punto" />
        </span>
      ))}
    </div>
  )
}
