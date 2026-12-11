import { useLayoutEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useGLTF, type CameraControlsImpl } from '@react-three/drei'
import type { PerspectiveCamera } from 'three'
import { useConsultaMedios } from '@/compartido/hooks/useConsultaMedios'
import { useRecorrido } from '@/estado/recorrido'
import { MODELO_CAMPUS_URL } from '@/features/mapa/camara'
import { prefiereSinMovimiento } from '@/features/mapa/crecimiento'
import { SENSIBILIDAD } from './camaraRecorrido'
import { ControladorRecorrido, crearIndice, pausarMapa } from './controlador'
import { useArrastreVista, useTeclado } from './entrada'
import { MODELO_PERSONAJE_URL, Personaje } from './personaje'

/**
 * PRUEBA: el personaje recorre el campus. Mientras está montada, la cámara del mapa queda en
 * pausa y esta escena la coloca en cada cuadro, después de los controles (que se registran antes).
 */
export function EscenaRecorrido() {
  const { scene: campus } = useGLTF(MODELO_CAMPUS_URL)
  const { scene: modelo, animations } = useGLTF(MODELO_PERSONAJE_URL)
  const vista = useRecorrido((estado) => estado.vista)
  const camara = useThree((estado) => estado.camera) as PerspectiveCamera
  const controles = useThree((estado) => estado.controls) as CameraControlsImpl | null
  const superficie = useThree((estado) => estado.events.connected) as HTMLElement | undefined
  const setFrameloop = useThree((estado) => estado.setFrameloop)
  const setDpr = useThree((estado) => estado.setDpr)
  const dprInicial = useThree((estado) => estado.viewport.initialDpr)
  const esTactil = useConsultaMedios('(pointer: coarse)')

  const indice = useMemo(() => crearIndice(campus), [campus])
  const controlador = useMemo(
    () =>
      new ControladorRecorrido(
        indice,
        new Personaje(modelo, animations),
        prefiereSinMovimiento(),
        useRecorrido.getState().partida ?? undefined,
      ),
    [indice, modelo, animations],
  )

  useTeclado()
  useArrastreVista(superficie ?? null, esTactil ? SENSIBILIDAD.tactil : SENSIBILIDAD.raton)

  // Al entrar, la escena se dibuja en cada cuadro y, en teléfono, con menos resolución. Al salir
  // todo vuelve como estaba: los controles retoman su vista y el mapa dibuja solo al cambiar algo.
  useLayoutEffect(() => {
    controlador.partirDesde(camara)
    const reanudarMapa = pausarMapa(camara, controles)
    setFrameloop('always')
    if (esTactil) setDpr(1)
    return () => {
      reanudarMapa()
      setDpr(dprInicial)
      setFrameloop('demand')
    }
  }, [controlador, camara, controles, esTactil, setFrameloop, setDpr, dprInicial])

  // Al salir se recuerda dónde quedó: la próxima vez aparece ahí y no en el ingreso.
  useLayoutEffect(
    () => () => {
      useRecorrido.getState().recordar(controlador.posicion())
      controlador.detener()
    },
    [controlador],
  )
  useFrame((_, delta) => controlador.paso(delta, vista, camara))

  return (
    <>
      <primitive object={modelo} />
      {/* Sombra simple bajo los pies: las sombras del mapa están congeladas (ver EscenaCampus). */}
      <primitive object={controlador.sombra} />
    </>
  )
}
