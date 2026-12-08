import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import type { ExtrudeGeometryOptions, Group, Mesh, PerspectiveCamera } from 'three'
import { useIntro } from '@/estado/intro'
import { useSeleccion } from '@/estado/seleccion'
import { prefiereSinMovimiento } from './crecimiento'
import type { Etiqueta } from './EtiquetasLugares'
import { PALETA } from './materiales'
import { CENTRO_CABEZA, escalaEnPantalla, formaPin, PIN, posturaPin, rebote } from './pin'

/**
 * Se dibuja después del campus y sin prueba de profundidad: como el nombre del lugar
 * seleccionado, el pin se ve aunque otro edificio quede delante. Todo va en la pasada de
 * transparentes para que la sombra no tape la punta.
 */
const ORDEN = { sombra: 1000, gota: 1001, centro: 1002 }
const ENCIMA = { transparent: true, depthTest: false, depthWrite: false, fog: false } as const

const EXTRUSION: ExtrudeGeometryOptions = {
  depth: PIN.grosor,
  bevelEnabled: true,
  bevelThickness: PIN.bisel,
  bevelSize: PIN.bisel,
  // El bisel crece hacia adentro: la silueta conserva la forma de la gota.
  bevelOffset: -PIN.bisel,
  bevelSegments: 4,
  curveSegments: 32,
}

/**
 * Pin 3D sobre el techo del lugar seleccionado. Mide siempre lo mismo en pantalla, gira para
 * dar el frente a la cámara y cae con un rebote al elegir un lugar. Después queda quieto: con el
 * mapa dibujando a demanda, una animación sin fin lo redibujaría todo el tiempo.
 */
export function PinSeleccion({ etiquetas }: { etiquetas: Etiqueta[] }) {
  const seleccionado = useSeleccion((estado) => estado.seleccionado)
  const ancla = etiquetas.find((etiqueta) => etiqueta.id === seleccionado)?.ancla
  // Durante la entrada del mapa el pin espera, y cae cuando los edificios ya crecieron.
  const introActiva = useIntro((estado) => estado.activa)
  const invalidate = useThree((estado) => estado.invalidate)
  const forma = useMemo(() => formaPin(), [])
  const grupo = useRef<Group>(null)
  const gota = useRef<Group>(null)
  const sombra = useRef<Mesh>(null)
  const inicioCaida = useRef<number | null>(null)

  useLayoutEffect(() => {
    if (!ancla || introActiva) return
    inicioCaida.current = prefiereSinMovimiento() ? null : performance.now()
    invalidate()
  }, [ancla, introActiva, invalidate])

  useFrame(({ camera, size }) => {
    if (!ancla || !grupo.current || !gota.current || !sombra.current) return
    const escala = escalaEnPantalla(
      camera.position.distanceTo(ancla),
      (camera as PerspectiveCamera).fov,
      PIN.altoEnPantalla,
      size.height,
    )
    const dx = camera.position.x - ancla.x
    const dz = camera.position.z - ancla.z
    grupo.current.position.copy(ancla)
    grupo.current.scale.setScalar(escala)
    // De frente a la cámara; desde muy arriba, recostado para que no se vea de canto. Se estira
    // solo a lo largo de su eje: en pantalla conserva su forma y su alto.
    const postura = posturaPin(Math.atan2(camera.position.y - ancla.y, Math.hypot(dx, dz)))
    grupo.current.rotation.y = Math.atan2(dx, dz)
    gota.current.rotation.x = -postura.inclinacion
    gota.current.scale.y = postura.alargue

    let avance = 1
    if (inicioCaida.current !== null) {
      avance = (performance.now() - inicioCaida.current) / 1000 / PIN.duracion
      if (avance < 1) invalidate()
      else inicioCaida.current = null
    }
    const apoyo = rebote(avance)
    gota.current.position.y = (1 - apoyo) * PIN.caida
    // La sombra crece a medida que el pin se acerca al techo.
    sombra.current.scale.setScalar(0.4 + 0.6 * apoyo)
  })

  if (!ancla || introActiva) return null
  return (
    <group ref={grupo}>
      <mesh ref={sombra} rotation-x={-Math.PI / 2} renderOrder={ORDEN.sombra}>
        <circleGeometry args={[0.17, 32]} />
        <meshBasicMaterial color={PALETA.negro} opacity={0.28} {...ENCIMA} />
      </mesh>
      <group ref={gota}>
        <mesh position-z={-PIN.grosor / 2} renderOrder={ORDEN.gota}>
          <extrudeGeometry args={[forma, EXTRUSION]} />
          <meshStandardMaterial color={PALETA.rojizo} roughness={0.45} {...ENCIMA} />
        </mesh>
        <mesh
          position={[0, CENTRO_CABEZA, PIN.grosor / 2 + PIN.bisel + 0.002]}
          renderOrder={ORDEN.centro}
        >
          <circleGeometry args={[PIN.radioCentro, 32]} />
          <meshBasicMaterial color={PALETA.blanco} {...ENCIMA} />
        </mesh>
      </group>
    </group>
  )
}
