import { useLayoutEffect, useMemo, useRef } from 'react'
import { InstancedMesh, Matrix4, Mesh, Quaternion, Vector3, type Box3, type Object3D } from 'three'
import { generarArboles } from './entorno'

/** Árboles del propio modelo que sirven de molde: uno redondo y uno cónico. */
const MOLDES = ['Arbol_001', 'Arbol_002'] as const

function piezasDelMolde(escena: Object3D, nombre: string): Mesh[] {
  const molde = escena.getObjectByName(nombre)
  if (!molde) return []
  if (molde instanceof Mesh) return [molde]
  return molde.children.filter((hijo): hijo is Mesh => hijo instanceof Mesh)
}

/**
 * Bosque alrededor del campus dibujado con instancias (una sola llamada de dibujo por pieza),
 * reutilizando la geometría y los materiales de los árboles del modelo.
 */
export function BosqueEntorno({ escena, terreno }: { escena: Object3D; terreno: Box3 }) {
  const arboles = useMemo(() => generarArboles(terreno), [terreno])
  const piezas = useMemo(
    () => MOLDES.map((nombre, tipo) => ({ tipo, mallas: piezasDelMolde(escena, nombre) })),
    [escena],
  )

  return piezas.flatMap(({ tipo, mallas }) => {
    const propios = arboles.filter((arbol) => arbol.tipo === tipo)
    return mallas.map((malla) => (
      <PiezaInstanciada key={`${tipo}-${malla.uuid}`} malla={malla} arboles={propios} />
    ))
  })
}

function PiezaInstanciada({
  malla,
  arboles,
}: {
  malla: Mesh
  arboles: ReturnType<typeof generarArboles>
}) {
  const ref = useRef<InstancedMesh>(null)

  useLayoutEffect(() => {
    const instancias = ref.current
    if (!instancias) return
    const matriz = new Matrix4()
    const giro = new Quaternion()
    const eje = new Vector3(0, 1, 0)
    const posicion = new Vector3()
    const escala = new Vector3()
    arboles.forEach((arbol, i) => {
      giro.setFromAxisAngle(eje, arbol.giro)
      posicion.set(arbol.x, 0, arbol.z)
      escala.setScalar(arbol.escala)
      instancias.setMatrixAt(i, matriz.compose(posicion, giro, escala))
    })
    instancias.instanceMatrix.needsUpdate = true
    instancias.computeBoundingSphere()
  }, [arboles])

  return (
    <instancedMesh
      ref={ref}
      args={[malla.geometry, malla.material, arboles.length]}
      castShadow
      frustumCulled={false}
    />
  )
}
