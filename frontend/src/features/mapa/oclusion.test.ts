import { describe, expect, it } from 'vitest'
import { BoxGeometry, Group, Mesh, Vector3 } from 'three'
import { estaTapada, medirObstaculos } from './oclusion'

/** Edificio de 10 m de lado y 10 m de alto, apoyado en el suelo en (x, z). */
function edificio(nombre: string, x: number, z: number) {
  const malla = new Mesh(new BoxGeometry(10, 10, 10))
  malla.name = nombre
  malla.position.set(x, 5, z)
  return malla
}

function escena() {
  const grupo = new Group()
  grupo.add(edificio('EDIF_01', 0, 0), edificio('EDIF_02', 0, -40), edificio('Lote_Campus', 0, 40))
  grupo.updateMatrixWorld(true)
  return grupo
}

// Cámara al sur, baja, mirando hacia el norte (z negativo).
const camara = new Vector3(0, 8, 80)

describe('medirObstaculos', () => {
  it('solo cuenta las construcciones, no el terreno', () => {
    expect(medirObstaculos(escena()).map(({ id }) => id)).toEqual(['EDIF_01', 'EDIF_02'])
  })
})

describe('estaTapada', () => {
  const obstaculos = medirObstaculos(escena())

  it('un lugar detrás de otro edificio queda tapado', () => {
    expect(estaTapada(camara, new Vector3(0, 6, -40), 'EDIF_02', obstaculos)).toBe(true)
  })

  it('el edificio propio no tapa su nombre', () => {
    expect(estaTapada(camara, new Vector3(0, 6, 0), 'EDIF_01', obstaculos)).toBe(false)
  })

  it('desde arriba el mismo lugar se ve', () => {
    const desdeArriba = new Vector3(0, 200, -30)
    expect(estaTapada(desdeArriba, new Vector3(0, 6, -40), 'EDIF_02', obstaculos)).toBe(false)
  })
})
