import { useLayoutEffect, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import { Box3, Mesh, MeshStandardMaterial, Object3D } from 'three'
import { MODELO_CAMPUS_URL, NUCLEO_ACADEMICO } from './camara'
import { CrecimientoEdificios } from './CrecimientoEdificios'
import { ProyectorEtiquetas, type Etiqueta, type NodosEtiquetas } from './EtiquetasLugares'
import { MATERIALES_CAMPUS } from './materiales'
import { SeleccionLugares } from './SeleccionLugares'

export type CajasCampus = { nucleo: Box3; terreno: Box3 }

/**
 * Objetos del modelo que no son parte del campus: el plano verde de 8 km que hacía de terreno
 * alrededor. Sin ellos el mapa muestra solo el lote, sobre el fondo de la página.
 */
const FUERA_DEL_MAPA = ['Fondo']

function quitarEntorno(escena: Object3D) {
  for (const nombre of FUERA_DEL_MAPA) escena.getObjectByName(nombre)?.removeFromParent()
}

/** Objetos que reciben sombra pero no la proyectan (suelos y superficies planas). */
const SOLO_RECIBEN_SOMBRA =
  /^(Lote_Campus|Terreno_Relieve|Verde_|Plaza_|Calle_|Via_|Parqueadero_|Estacionamiento_|Acera_|Cancha_|Camino_|Bordillos_)/

function aplicarPaleta(escena: Object3D) {
  const ajustados = new Set<string>()
  escena.traverse((objeto) => {
    if (!(objeto instanceof Mesh)) return
    const plano = SOLO_RECIBEN_SOMBRA.test(objeto.name)
    objeto.receiveShadow = true
    objeto.castShadow = !plano

    const materiales = Array.isArray(objeto.material) ? objeto.material : [objeto.material]
    for (const material of materiales) {
      if (!(material instanceof MeshStandardMaterial) || ajustados.has(material.uuid)) continue
      ajustados.add(material.uuid)
      const ajuste = MATERIALES_CAMPUS[material.name]
      if (!ajuste) continue
      material.color.set(ajuste.color)
      material.metalness = 0
      material.roughness = 0.92
      if (ajuste.opacidad !== undefined) {
        material.transparent = true
        material.opacity = ajuste.opacidad
        material.depthWrite = false
      }
    }
  })
}

function medirCampus(escena: Object3D): CajasCampus {
  const lote = escena.getObjectByName('Lote_Campus')
  const terreno = lote ? new Box3().setFromObject(lote) : new Box3().setFromObject(escena)
  const nucleo = new Box3()
  for (const nombre of NUCLEO_ACADEMICO) {
    const edificio = escena.getObjectByName(nombre)
    if (edificio) nucleo.expandByObject(edificio)
  }
  return { nucleo: nucleo.isEmpty() ? terreno.clone() : nucleo, terreno }
}

type Props = {
  alCargar: (cajas: CajasCampus) => void
  nodosEtiquetas: NodosEtiquetas
  alUbicarEtiquetas: (etiquetas: Etiqueta[]) => void
}

export function ModeloCampus({ alCargar, nodosEtiquetas, alUbicarEtiquetas }: Props) {
  const { scene } = useGLTF(MODELO_CAMPUS_URL)
  const cajas = useMemo(() => {
    quitarEntorno(scene)
    aplicarPaleta(scene)
    return medirCampus(scene)
  }, [scene])

  useLayoutEffect(() => {
    alCargar(cajas)
  }, [cajas, alCargar])

  return (
    <>
      <primitive object={scene} />
      <ProyectorEtiquetas escena={scene} nodos={nodosEtiquetas} alUbicar={alUbicarEtiquetas} />
      <SeleccionLugares escena={scene} />
      <CrecimientoEdificios escena={scene} nucleo={cajas.nucleo} />
    </>
  )
}

useGLTF.preload(MODELO_CAMPUS_URL)
