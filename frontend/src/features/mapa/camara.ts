import { Box3, MathUtils, Matrix4, Vector3 } from 'three'
import { CameraControlsImpl } from '@react-three/drei'

const { ACTION } = CameraControlsImpl

export const MODELO_CAMPUS_URL = '/modelos/PUCESD_mapa3d.glb'

/**
 * Edificios que encuadra la vista inicial: el núcleo académico, donde está la mayoría de
 * aulas y servicios. El resto del campus (canchas, edificios del este) se alcanza desplazando.
 */
export const NUCLEO_ACADEMICO = [
  'EDIF_01',
  'EDIF_02',
  'EDIF_03',
  'EDIF_04',
  'EDIF_05',
  'EDIF_06',
  'EDIF_07',
  'EDIF_08',
  'EDIF_15',
  'EDIF_16',
]

/**
 * Vista inicial: desde el sur, inclinada como quien mira el campus desde una loma,
 * no desde arriba de una maqueta. Algo girada para que se lean las fachadas.
 */
export const VISTA_INICIAL = {
  azimut: MathUtils.degToRad(-18),
  polar: MathUtils.degToRad(60),
  /** En pantalla vertical una vista tan inclinada aplasta el campus en una franja. */
  polarAngosta: MathUtils.degToRad(42),
}

export const LIMITES_CAMARA = {
  distanciaMinima: 30,
  distanciaMaxima: 560,
  // De casi cenital (plano) a bastante inclinada. Más abajo, los nombres se amontonan en la
  // línea del horizonte y un giro pequeño los barre por toda la pantalla.
  polarMinimo: MathUtils.degToRad(6),
  polarMaximo: MathUtils.degToRad(72),
  /** La cámara no baja de aquí: el techo más alto (Edificio 5) está a unos 14 m. */
  alturaMinima: 24,
}

/**
 * Inclinación máxima según la distancia. La mira está en el suelo, así que la cámara queda a
 * `distancia · cos(polar)` de altura: de cerca debe mirar más desde arriba para no entrar a
 * un edificio.
 */
export function polarMaximoPara(distancia: number) {
  const { alturaMinima, polarMaximo } = LIMITES_CAMARA
  if (!(distancia > alturaMinima)) return 0
  return Math.min(polarMaximo, Math.acos(alturaMinima / distancia))
}

const conAlturaMinima = new WeakSet<CameraControlsImpl>()

/**
 * camera-controls solo respeta `maxPolarAngle` al girar. Al acercarse con la rueda o al enfocar
 * un lugar la inclinación no cambia, así que aquí se endereza la cámara a medida que se acerca.
 */
function mantenerSobreLosTechos(controles: CameraControlsImpl) {
  if (conAlturaMinima.has(controles)) return
  conAlturaMinima.add(controles)
  controles.addEventListener('update', () => {
    const maximo = polarMaximoPara(controles.distance)
    controles.maxPolarAngle = maximo
    if (controles.polarAngle > maximo + 1e-3) void controles.rotatePolarTo(maximo, true)
  })
}

/** Paso de los botones y del teclado. */
export const PASOS = {
  zoom: 0.35,
  giro: MathUtils.degToRad(45),
  /** Fracción de la distancia de la cámara que se desplaza con cada flecha. */
  desplazamiento: 0.18,
}

/**
 * Cuántas etiquetas se muestran según lo cerca que esté la cámara:
 * de lejos solo los lugares principales, de cerca todos.
 */
export function nivelDeDetalle(distancia: number): 1 | 2 | 3 {
  if (distancia < 170) return 3
  if (distancia < 360) return 2
  return 1
}

function estadoValido(controles: CameraControlsImpl) {
  const { x, y, z } = controles.camera.position
  return [x, y, z, controles.distance, controles.azimuthAngle, controles.polarAngle].every(
    Number.isFinite,
  )
}

/**
 * Teclado (con el mapa enfocado): flechas desplazan, Mayús + ←/→ gira, + y − acercan y alejan,
 * Inicio restablece. Devuelve si la tecla se usó.
 */
export function moverConTeclado(
  controles: CameraControlsImpl,
  tecla: string,
  conMayusculas: boolean,
): boolean {
  const paso = controles.distance * PASOS.desplazamiento
  switch (tecla) {
    case 'ArrowUp':
      controles.forward(paso, true)
      return true
    case 'ArrowDown':
      controles.forward(-paso, true)
      return true
    case 'ArrowLeft':
      if (conMayusculas) controles.rotate(PASOS.giro, 0, true)
      else controles.truck(-paso, 0, true)
      return true
    case 'ArrowRight':
      if (conMayusculas) controles.rotate(-PASOS.giro, 0, true)
      else controles.truck(paso, 0, true)
      return true
    case '+':
    case '=':
      controles.dolly(controles.distance * PASOS.zoom, true)
      return true
    case '-':
      controles.dolly(-controles.distance * PASOS.zoom, true)
      return true
    case 'Home':
      restablecerVista(controles)
      return true
    default:
      return false
  }
}

/**
 * Vuelve a la vista inicial. Si la cámara quedó en un estado inválido, el salto es inmediato:
 * una transición desde valores no numéricos nunca llegaría a destino.
 */
export function restablecerVista(controles: CameraControlsImpl) {
  return controles.reset(estadoValido(controles))
}

/**
 * Gestos:
 * - computadora: arrastrar desplaza sobre el suelo, clic derecho gira, rueda acerca hacia el cursor.
 * - teléfono: un dedo desplaza, dos dedos acercan y giran.
 */
export function configurarControles(controles: CameraControlsImpl) {
  controles.mouseButtons.left = ACTION.SCREEN_PAN
  controles.mouseButtons.right = ACTION.ROTATE
  controles.mouseButtons.middle = ACTION.DOLLY
  controles.mouseButtons.wheel = ACTION.DOLLY
  controles.touches.one = ACTION.TOUCH_SCREEN_PAN
  controles.touches.two = ACTION.TOUCH_DOLLY_ROTATE
  controles.touches.three = ACTION.TOUCH_DOLLY_ROTATE

  controles.dollyToCursor = true
  controles.dollySpeed = 0.6
  controles.minDistance = LIMITES_CAMARA.distanciaMinima
  controles.maxDistance = LIMITES_CAMARA.distanciaMaxima
  controles.minPolarAngle = LIMITES_CAMARA.polarMinimo
  controles.maxPolarAngle = LIMITES_CAMARA.polarMaximo
  mantenerSobreLosTechos(controles)
  controles.smoothTime = 0.35
  controles.draggingSmoothTime = 0.12
  // Sin fricción en el borde: con fricción camera-controls divide entre el producto del
  // desplazamiento y la corrección del límite. Como el límite es plano (altura 0), un resto
  // de coma flotante en la altura deja ese producto en 0 y la cámara salta al infinito:
  // el mapa desaparecía al desplazar con ciertos ángulos y distancias.
  controles.boundaryFriction = 0
}

/**
 * Encuadra la zona de edificios en la vista inicial y la guarda como punto de
 * «Restablecer». El desplazamiento queda limitado al terreno del campus.
 */
export async function encuadrarCampus(
  controles: CameraControlsImpl,
  { nucleo, terreno }: { nucleo: Box3; terreno: Box3 },
  esPantallaAngosta: boolean,
) {
  const limite = terreno.clone().expandByVector(new Vector3(20, 0, 20))
  limite.min.y = 0
  limite.max.y = 0
  controles.setBoundary(limite)

  // fitToBox de camera-controls endereza la cámara a múltiplos de 90°, así que el
  // encuadre se calcula a mano para conservar la inclinación de la vista inicial.
  const { azimut } = VISTA_INICIAL
  const polar = esPantallaAngosta ? VISTA_INICIAL.polarAngosta : VISTA_INICIAL.polar
  const centro = nucleo.getCenter(new Vector3())
  centro.y = 0
  const { ancho, alto, fondo } = medidasVistas(nucleo, azimut, polar)
  // El núcleo llena la pantalla y el campus sigue más allá de los bordes, como en un mapa.
  // En teléfono se recorta más por los lados para que los edificios no queden diminutos.
  const margen = esPantallaAngosta ? 0.55 : 0.94
  const distancia = controles.getDistanceToFitBox(ancho * margen, alto * margen, fondo)
  // Siempre se puede alejar un poco más que la vista inicial, para ver el campus completo.
  controles.maxDistance = Math.max(LIMITES_CAMARA.distanciaMaxima, distancia * 1.5)

  await Promise.all([
    controles.setTarget(centro.x, centro.y, centro.z, false),
    controles.rotateTo(azimut, polar, false),
    controles.dollyTo(distancia, false),
  ])
  controles.saveState()
}

/** Distancias entre las que se acerca la cámara al enfocar un lugar seleccionado. */
export const ENFOQUE = { margen: 1.7, minima: 55, maxima: 300 }

/**
 * Acerca la cámara al lugar seleccionado sin cambiar el giro ni la inclinación que eligió la
 * persona: solo centra el lugar y ajusta la distancia para que se vea entero con aire alrededor.
 */
export function enfocarLugar(controles: CameraControlsImpl, caja: Box3) {
  const centro = caja.getCenter(new Vector3())
  const medida = caja.getSize(new Vector3())
  const ajuste = controles.getDistanceToFitBox(medida.x, medida.y, medida.z) * ENFOQUE.margen
  const distancia = MathUtils.clamp(ajuste, ENFOQUE.minima, ENFOQUE.maxima)
  return Promise.all([
    controles.moveTo(centro.x, 0, centro.z, true),
    controles.dollyTo(distancia, true),
  ])
}

/** Medidas de una caja tal como se ve desde una dirección de cámara (ancho y alto en pantalla). */
function medidasVistas(caja: Box3, azimut: number, polar: number) {
  const direccion = new Vector3().setFromSphericalCoords(1, polar, azimut)
  const giro = new Matrix4().lookAt(direccion, new Vector3(), new Vector3(0, 1, 0)).invert()
  const vista = new Box3()
  const { min, max } = caja
  for (const x of [min.x, max.x])
    for (const y of [min.y, max.y])
      for (const z of [min.z, max.z]) vista.expandByPoint(new Vector3(x, y, z).applyMatrix4(giro))
  const medida = vista.getSize(new Vector3())
  return { ancho: medida.x, alto: medida.y, fondo: medida.z }
}
