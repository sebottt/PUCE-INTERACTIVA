import type { CameraControlsImpl } from '@react-three/drei'
import { Icono, type NombreIcono } from '@/compartido/componentes/Icono'
import { useIntro } from '@/estado/intro'
import { useRecorrido } from '@/estado/recorrido'
import { PASOS, restablecerVista } from './camara'

type Accion = {
  etiqueta: string
  icono: NombreIcono
  ejecutar: (controles: CameraControlsImpl) => void
}

const ZOOM: Accion[] = [
  {
    etiqueta: 'Acercar',
    icono: 'mas',
    ejecutar: (c) => c.dolly(c.distance * PASOS.zoom, true),
  },
  {
    etiqueta: 'Alejar',
    icono: 'menos',
    ejecutar: (c) => c.dolly(-c.distance * PASOS.zoom, true),
  },
]

const VISTA: Accion[] = [
  {
    etiqueta: 'Girar la vista',
    icono: 'girar',
    ejecutar: (c) => c.rotate(PASOS.giro, 0, true),
  },
  {
    etiqueta: 'Restablecer la vista',
    icono: 'inicio',
    ejecutar: restablecerVista,
  },
]

// TEMPORAL, para pruebas: repite la entrada de los edificios. Solo existe con «npm run dev»;
// ni el build ni las pruebas lo incluyen. Quitar cuando la animación quede aprobada.
const ENSAYO: Accion[] =
  import.meta.env.MODE === 'development'
    ? [
        {
          etiqueta: 'Repetir la entrada (pruebas)',
          icono: 'edificio',
          ejecutar: () => useIntro.getState().repetir(),
        },
      ]
    : []
// PRUEBA: recorrer el campus con el personaje. Decidir si se queda tras probarlo.
const PERSONAJE: Accion[] = [
  {
    etiqueta: 'Recorrer con personaje (prueba)',
    icono: 'persona',
    ejecutar: () => {
      if (!useIntro.getState().activa) useRecorrido.getState().entrar()
    },
  },
]

type Props = { controles: CameraControlsImpl | null }

/** Botones de cámara (RF-02, RF-03). Quedan desactivados hasta que el mapa termina de cargar. */
export function ControlesCamara({ controles }: Props) {
  const boton = ({ etiqueta, icono, ejecutar }: Accion) => (
    <button
      key={etiqueta}
      type="button"
      className="controles-camara__boton"
      aria-label={etiqueta}
      disabled={!controles}
      onClick={() => controles && ejecutar(controles)}
    >
      <Icono nombre={icono} />
      <span className="controles-camara__etiqueta" aria-hidden="true">
        {etiqueta}
      </span>
    </button>
  )

  return (
    <div
      className="controles-camara"
      role="toolbar"
      aria-label="Controles del mapa"
      aria-orientation="vertical"
    >
      {ZOOM.map(boton)}
      <span className="controles-camara__separador" aria-hidden="true" />
      {VISTA.map(boton)}
      {ENSAYO.map(boton)}
      <span className="controles-camara__separador" aria-hidden="true" />
      {PERSONAJE.map(boton)}
    </div>
  )
}
