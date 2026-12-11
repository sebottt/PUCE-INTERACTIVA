import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Canvas, type RootState } from '@react-three/fiber'
import { CameraControls, type CameraControlsImpl } from '@react-three/drei'
import type { WebGLRenderer } from 'three'
import { useRecorrido } from '@/estado/recorrido'
import { configurarControles, encuadrarCampus } from './camara'
import { DesplazamientoVista } from './DesplazamientoVista'
import { CapaEtiquetas, type Etiqueta, type NodosEtiquetas } from './EtiquetasLugares'
import { CIELO, PALETA } from './materiales'
import { ModeloCampus, type CajasCampus } from './ModeloCampus'
import { PinSeleccion } from './PinSeleccion'

// PRUEBA: la escena del personaje se descarga solo al entrar al modo.
const EscenaRecorrido = lazy(() =>
  import('@/features/recorrido').then((modulo) => ({ default: modulo.EscenaRecorrido })),
)
const MarcadorPartida = lazy(() =>
  import('@/features/recorrido').then((modulo) => ({ default: modulo.MarcadorPartida })),
)

type Props = {
  esPantallaAngosta: boolean
  alListo: (controles: CameraControlsImpl) => void
  alInteractuar: () => void
  /** El navegador descartó el contexto WebGL (GPU reiniciada, ahorro de energía, cambio de GPU). */
  alPerderContexto: () => void
}

export function EscenaCampus({
  esPantallaAngosta,
  alListo,
  alInteractuar,
  alPerderContexto,
}: Props) {
  const controlesRef = useRef<CameraControlsImpl>(null)
  const rendererRef = useRef<WebGLRenderer | null>(null)
  const redibujar = useRef<(() => void) | null>(null)
  const [nodosEtiquetas] = useState<NodosEtiquetas>(() => new Map())
  const recorrido = useRecorrido((estado) => estado.activo)
  const arrastraPersonaje = useRecorrido((estado) => estado.arrastre !== null)
  const [etiquetas, setEtiquetas] = useState<Etiqueta[]>([])
  const desconectarLienzo = useRef<(() => void) | null>(null)

  // El aviso se lee desde un ref: el lienzo se escucha desde que nace, sin esperar a un efecto.
  const avisarPerdida = useRef(alPerderContexto)
  useLayoutEffect(() => {
    avisarPerdida.current = alPerderContexto
  }, [alPerderContexto])
  useEffect(() => () => desconectarLienzo.current?.(), [])
  // Las etiquetas recién montadas se ubican en el siguiente cuadro.
  useEffect(() => redibujar.current?.(), [etiquetas])

  // El encuadre se decide una sola vez, al cargar: si la ventana cambia de ancho después,
  // la vista de la persona no se reinicia sola.
  const [encuadreAngosto] = useState(esPantallaAngosta)

  const alCrearLienzo = useCallback(({ gl, invalidate }: RootState) => {
    rendererRef.current = gl
    redibujar.current = invalidate
    // La luz y el campus no se mueven: las sombras se calculan una vez al cargar el modelo
    // y no en cada cuadro. Desplazar el mapa cuesta la mitad de trabajo a la GPU.
    gl.shadowMap.autoUpdate = false

    const lienzo = gl.domElement
    const perder = (evento: Event) => {
      evento.preventDefault()
      console.warn('[mapa] El navegador descartó el contexto WebGL; se vuelve a montar la escena.')
      avisarPerdida.current()
    }
    lienzo.addEventListener('webglcontextlost', perder)
    desconectarLienzo.current = () => lienzo.removeEventListener('webglcontextlost', perder)

    // Si la GPU aún se está reiniciando, el contexto puede nacer perdido y sin evento.
    if (gl.getContext().isContextLost()) avisarPerdida.current()
    invalidate()
  }, [])

  const alCargarModelo = useCallback(
    (cajas: CajasCampus) => {
      const controles = controlesRef.current
      if (!controles) return
      if (rendererRef.current) rendererRef.current.shadowMap.needsUpdate = true
      configurarControles(controles)
      // Aunque la animación inicial falle, el mapa se entrega: sin esto el aviso de carga no se iría.
      const listo = () => alListo(controles)
      encuadrarCampus(controles, cajas, encuadreAngosto).then(listo, listo)
    },
    [alListo, encuadreAngosto],
  )

  return (
    <>
      <Canvas
        className="mapa__lienzo"
        // Solo se dibuja cuando algo cambia (cámara, carga): menos calor, batería y riesgo
        // de que el navegador descarte el contexto por uso de GPU.
        frameloop="demand"
        shadows="percentage"
        flat
        dpr={[1, 1.5]}
        // R3F pide «high-performance» por defecto. En laptops con dos GPU forzar la dedicada
        // provoca cambios de tarjeta que el navegador resuelve descartando el contexto.
        gl={{ antialias: true, powerPreference: 'default' }}
        camera={{ fov: 35, near: 1, far: 3000, position: [0, 300, 400] }}
        onCreated={alCrearLienzo}
        aria-hidden="true"
      >
        {/* La niebla funde el bosque lejano con el cielo: el campus sigue más allá de los bordes. */}
        <fog attach="fog" args={[CIELO.horizonte, 480, 1350]} />
        {/* En three.js la luz difusa se divide entre π: con estas intensidades una superficie
          horizontal al sol queda casi exacta (≈ 1,0) y el color se ve tal cual la paleta. */}
        <hemisphereLight args={[PALETA.blanco, CIELO.alto, 1.7]} />
        <directionalLight
          position={[-160, 260, 180]}
          intensity={1.95}
          castShadow
          shadow-mapSize={encuadreAngosto ? [1024, 1024] : [2048, 2048]}
          shadow-bias={-0.0004}
          shadow-normalBias={0.6}
          shadow-camera-left={-330}
          shadow-camera-right={330}
          shadow-camera-top={160}
          shadow-camera-bottom={-160}
          shadow-camera-near={50}
          shadow-camera-far={800}
        />
        {/* Los controles van antes del modelo: deben existir cuando el modelo avisa que cargó. */}
        <DesplazamientoVista />
        <CameraControls ref={controlesRef} makeDefault onControlStart={alInteractuar} />
        <Suspense fallback={null}>
          <ModeloCampus
            alCargar={alCargarModelo}
            nodosEtiquetas={nodosEtiquetas}
            alUbicarEtiquetas={setEtiquetas}
          />
        </Suspense>
        <PinSeleccion etiquetas={etiquetas} />
        {recorrido && (
          <Suspense fallback={null}>
            <EscenaRecorrido />
          </Suspense>
        )}
        {arrastraPersonaje && (
          <Suspense fallback={null}>
            <MarcadorPartida />
          </Suspense>
        )}
      </Canvas>
      <CapaEtiquetas etiquetas={etiquetas} nodos={nodosEtiquetas} />
    </>
  )
}
