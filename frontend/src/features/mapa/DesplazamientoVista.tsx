import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import type { Camera } from 'three'
import { usePanel } from '@/estado/panel'

type Desplazamiento = { x: number; y: number; ancho: number; alto: number }

/** El centro no sube más que esto aunque la hoja ocupe casi toda la pantalla. */
const ABAJO_MAXIMO = 0.6

/**
 * Corre el centro de la imagen sin mover la cámara: con `setViewOffset` la proyección se desplaza
 * en píxeles, igual a cualquier distancia. Etiquetas y toques usan la misma proyección, así que
 * siguen alineados.
 */
function aplicar(camara: Camera, { x, y, ancho, alto }: Desplazamiento) {
  if (!('setViewOffset' in camara) || !('clearViewOffset' in camara)) return
  const perspectiva = camara as Camera & {
    setViewOffset: (fw: number, fh: number, x: number, y: number, w: number, h: number) => void
    clearViewOffset: () => void
  }
  if (x === 0 && y === 0) perspectiva.clearViewOffset()
  else perspectiva.setViewOffset(ancho, alto, x, y, ancho, alto)
}

/**
 * Con una ficha abierta, el centro del mapa pasa a la parte que el panel deja libre: el edificio
 * enfocado queda a la vista y no debajo del panel. El cambio se anima unos cuadros.
 */
export function DesplazamientoVista() {
  const camara = useThree((estado) => estado.camera)
  const { width, height } = useThree((estado) => estado.size)
  const invalidate = useThree((estado) => estado.invalidate)
  const actual = useRef({ x: 0, y: 0 })
  const aplicado = useRef<Desplazamiento | null>(null)

  useEffect(() => usePanel.subscribe(() => invalidate()), [invalidate])

  // Antes que el proyector de etiquetas (se registra primero): todo el cuadro usa la misma vista.
  useFrame((_, delta) => {
    const { izquierda, abajo, arriba } = usePanel.getState()
    // x negativo corre la imagen a la derecha; y positivo, hacia arriba. En teléfono, el centro
    // queda entre la barra de arriba y la hoja de la ficha.
    const tapadoAbajo = Math.min(abajo, height * ABAJO_MAXIMO)
    const objetivo = { x: -izquierda / 2, y: tapadoAbajo ? (tapadoAbajo - arriba) / 2 : 0 }
    const paso = 1 - Math.exp(-Math.min(delta, 0.1) * 9)
    const posicion = actual.current
    posicion.x += (objetivo.x - posicion.x) * paso
    posicion.y += (objetivo.y - posicion.y) * paso
    const llego = Math.abs(objetivo.x - posicion.x) < 0.5 && Math.abs(objetivo.y - posicion.y) < 0.5
    if (llego) {
      posicion.x = objetivo.x
      posicion.y = objetivo.y
    }

    const nuevo = {
      x: Math.round(posicion.x),
      y: Math.round(posicion.y),
      ancho: width,
      alto: height,
    }
    const previo = aplicado.current
    if (
      !previo ||
      previo.x !== nuevo.x ||
      previo.y !== nuevo.y ||
      previo.ancho !== nuevo.ancho ||
      previo.alto !== nuevo.alto
    ) {
      aplicar(camara, nuevo)
      aplicado.current = nuevo
    }
    if (!llego) invalidate()
  })

  return null
}
