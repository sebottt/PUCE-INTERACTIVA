import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import type { CameraControlsImpl } from '@react-three/drei'
import {
  Box3,
  Material,
  Mesh,
  MeshStandardMaterial,
  Raycaster,
  Vector2,
  type Object3D,
} from 'three'
import { useSeleccion } from '@/estado/seleccion'
import { enfocarLugar } from './camara'
import { colorResaltado, esToque, IDS_LUGARES, lugarDeObjeto } from './seleccion'

const CLAVE_ORIGINAL = 'materialOriginal'

/** Cambia los materiales de un lugar por su versión resaltada. Devuelve cómo deshacerlo. */
function resaltar(lugar: Object3D): () => void {
  const copias = new Map<Material, Material>()
  const mallas: Mesh[] = []
  lugar.traverse((objeto) => {
    if (!(objeto instanceof Mesh) || Array.isArray(objeto.material)) return
    const original = objeto.material as Material
    let copia = copias.get(original)
    if (!copia) {
      copia = original.clone()
      if (copia instanceof MeshStandardMaterial) {
        copia.color.set(colorResaltado(original.name, `#${copia.color.getHexString()}`))
      }
      copias.set(original, copia)
    }
    objeto.userData[CLAVE_ORIGINAL] = original
    objeto.material = copia
    mallas.push(objeto)
  })
  return () => {
    for (const malla of mallas) {
      malla.material = malla.userData[CLAVE_ORIGINAL] as Material
      delete malla.userData[CLAVE_ORIGINAL]
    }
    for (const copia of copias.values()) copia.dispose()
  }
}

/**
 * Selección de lugares en el mapa (RF-04): un toque sobre un edificio o área lo selecciona,
 * un toque fuera de los lugares la quita. El lugar elegido se resalta y la cámara lo enfoca.
 * Un arrastre sigue siendo desplazar: solo cuenta como toque si el dedo casi no se movió.
 */
export function SeleccionLugares({ escena }: { escena: Object3D }) {
  const camara = useThree((estado) => estado.camera)
  const controles = useThree((estado) => estado.controls) as CameraControlsImpl | null
  const lienzo = useThree((estado) => estado.gl.domElement)
  // camera-controls captura el puntero en el elemento conectado a los eventos de R3F (el
  // contenedor del lienzo): el «pointerup» de un toque llega ahí y no al lienzo.
  const superficie = useThree((estado) => estado.events.connected) as HTMLElement | undefined
  const invalidate = useThree((estado) => estado.invalidate)
  const seleccionado = useSeleccion((estado) => estado.seleccionado)

  useEffect(() => {
    const objetivo = superficie ?? lienzo
    const rayo = new Raycaster()
    const punto = new Vector2()
    const activos = new Map<number, { x: number; y: number; t: number }>()
    let varios = false

    const bajar = (evento: PointerEvent) => {
      activos.set(evento.pointerId, { x: evento.clientX, y: evento.clientY, t: evento.timeStamp })
      if (activos.size > 1) varios = true
    }
    const subir = (evento: PointerEvent) => {
      const inicio = activos.get(evento.pointerId)
      activos.delete(evento.pointerId)
      const eraGesto = varios
      if (activos.size === 0) varios = false
      if (!inicio || eraGesto || evento.button > 0) return
      const dx = evento.clientX - inicio.x
      const dy = evento.clientY - inicio.y
      if (!esToque(dx, dy, evento.timeStamp - inicio.t)) return

      const caja = lienzo.getBoundingClientRect()
      punto.set(
        ((evento.clientX - caja.left) / caja.width) * 2 - 1,
        -((evento.clientY - caja.top) / caja.height) * 2 + 1,
      )
      rayo.setFromCamera(punto, camara)
      const [cercano] = rayo.intersectObject(escena, true)
      useSeleccion.getState().seleccionar(lugarDeObjeto(cercano?.object ?? null, IDS_LUGARES))
    }
    const cancelar = (evento: PointerEvent) => activos.delete(evento.pointerId)

    objetivo.addEventListener('pointerdown', bajar)
    objetivo.addEventListener('pointerup', subir)
    objetivo.addEventListener('pointercancel', cancelar)
    return () => {
      objetivo.removeEventListener('pointerdown', bajar)
      objetivo.removeEventListener('pointerup', subir)
      objetivo.removeEventListener('pointercancel', cancelar)
    }
  }, [camara, escena, lienzo, superficie])

  useEffect(() => {
    const lugar = seleccionado ? escena.getObjectByName(seleccionado) : undefined
    if (!lugar) return
    const deshacer = resaltar(lugar)
    // La transición de cámara no se espera: otra selección puede interrumpirla.
    if (controles) void enfocarLugar(controles, new Box3().setFromObject(lugar))
    invalidate()
    return () => {
      deshacer()
      invalidate()
    }
  }, [seleccionado, escena, controles, invalidate])

  return null
}
