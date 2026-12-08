import { Box3, Raycaster, Vector3, type Object3D } from 'three'

/**
 * Construcciones que tapan la vista. Árboles, postes y superficies planas no cuentan: detrás de
 * ellos el lugar se sigue reconociendo.
 */
const TAPAN_LA_VISTA = /^(EDIF_|QUIOSCO_|ESCALERA_|PORCHE_)/

/** Tolerancia para que el propio techo o una arista vecina no tapen el ancla. */
const MARGEN = 1

export type Obstaculo = { id: string; objeto: Object3D; caja: Box3 }

/** Reúne las construcciones del modelo que pueden tapar una etiqueta. */
export function medirObstaculos(escena: Object3D): Obstaculo[] {
  return escena.children
    .filter((objeto) => TAPAN_LA_VISTA.test(objeto.name))
    .map((objeto) => ({ id: objeto.name, objeto, caja: new Box3().setFromObject(objeto) }))
}

const rayos = new Raycaster()
const direccion = new Vector3()

/**
 * ¿Hay una construcción entre la cámara y el ancla de la etiqueta? Primero descarta con la caja
 * de cada construcción, que es barato, y solo entonces prueba contra su geometría real: así un
 * edificio en «L» no tapa lo que se ve por su patio.
 */
export function estaTapada(
  camara: Vector3,
  ancla: Vector3,
  idPropio: string,
  obstaculos: Obstaculo[],
): boolean {
  direccion.subVectors(ancla, camara)
  const distancia = direccion.length()
  if (distancia <= MARGEN) return false
  rayos.set(camara, direccion.divideScalar(distancia))
  rayos.far = distancia - MARGEN

  return obstaculos.some(
    ({ id, objeto, caja }) =>
      id !== idPropio &&
      rayos.ray.intersectsBox(caja) &&
      rayos.intersectObject(objeto, true).length > 0,
  )
}
