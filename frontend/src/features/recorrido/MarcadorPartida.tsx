import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { Raycaster, Vector2, Vector3, type Mesh, type MeshBasicMaterial } from 'three'
import { useRecorrido } from '@/estado/recorrido'
import { MODELO_CAMPUS_URL } from '@/features/mapa/camara'
import { PALETA } from '@/features/mapa/materiales'
import { destinoDe, giroHacia } from './partida'

/** El anillo mide siempre lo mismo en pantalla: este tanto de la distancia a la cámara. */
const TAMANO = 0.018

const rayo = new Raycaster()
const puntero = new Vector2()
const mirada = new Vector3()

/**
 * PRUEBA: mientras se arrastra la personita, marca en el suelo dónde aparecería el personaje,
 * en cian si ahí se puede caminar y en gris si no (techo, árbol, agua). Solo existe durante el
 * arrastre, así que no pesa en el mapa normal.
 */
export function MarcadorPartida() {
  const { scene: campus } = useGLTF(MODELO_CAMPUS_URL)
  const camara = useThree((estado) => estado.camera)
  const lienzo = useThree((estado) => estado.gl.domElement)
  const invalidate = useThree((estado) => estado.invalidate)
  const anillo = useRef<Mesh>(null)
  const ultimo = useRef<{ x: number; y: number } | null>(null)

  // El mapa solo dibuja cuando algo cambia: al aparecer el marcador (el código llega a mitad
  // del arrastre) y con cada movimiento del dedo se pide un cuadro.
  useEffect(() => {
    invalidate()
    return useRecorrido.subscribe((estado, antes) => {
      if (estado.arrastre !== antes.arrastre) invalidate()
    })
  }, [invalidate])
  useEffect(() => () => useRecorrido.getState().marcarDestino(null), [])

  // Un rayo por cuadro como mucho, aunque el puntero se mueva más seguido.
  useFrame(() => {
    const { arrastre, marcarDestino } = useRecorrido.getState()
    const marca = anillo.current
    if (!arrastre || !marca || arrastre === ultimo.current) return
    ultimo.current = arrastre

    // Sobre los botones o fuera del mapa no se suelta en ningún lado.
    const encima = document.elementFromPoint(arrastre.x, arrastre.y)
    const caja = lienzo.getBoundingClientRect()
    puntero.set(
      ((arrastre.x - caja.left) / caja.width) * 2 - 1,
      -((arrastre.y - caja.top) / caja.height) * 2 + 1,
    )
    rayo.setFromCamera(puntero, camara)
    camara.getWorldDirection(mirada)
    const destino =
      encima === lienzo
        ? destinoDe(rayo.intersectObject(campus, true), giroHacia(mirada.x, mirada.z))
        : null
    marcarDestino(destino)

    marca.visible = destino !== null
    if (!destino) return
    marca.position.set(destino.x, destino.y + 0.05, destino.z)
    marca.scale.setScalar(camara.position.distanceTo(marca.position) * TAMANO)
    ;(marca.material as MeshBasicMaterial).color.set(destino.valido ? PALETA.cian : PALETA.gris)
  })

  return (
    <mesh ref={anillo} rotation-x={-Math.PI / 2} renderOrder={10} visible={false}>
      <ringGeometry args={[0.55, 1, 40]} />
      <meshBasicMaterial transparent opacity={0.9} depthTest={false} depthWrite={false} />
    </mesh>
  )
}
