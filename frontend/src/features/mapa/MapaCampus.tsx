import { lazy, Suspense, useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Link } from 'react-router-dom'
import { useGLTF, type CameraControlsImpl } from '@react-three/drei'
import { Icono } from '@/compartido/componentes/Icono'
import { LimiteError } from '@/compartido/componentes/LimiteError'
import { useConsultaMedios } from '@/compartido/hooks/useConsultaMedios'
import { useRecorrido } from '@/estado/recorrido'
import { AvisoMapa, CargaMapa, RecuperandoMapa } from './AvisosMapa'
import { AyudaGestos } from './AyudaGestos'
import { MODELO_CAMPUS_URL, moverConTeclado } from './camara'
import { ControlesCamara } from './ControlesCamara'
import { EscenaCampus } from './EscenaCampus'
import './mapa.css'

// PRUEBA: el modo personaje se descarga solo al entrar.
const ControlesRecorrido = lazy(() =>
  import('@/features/recorrido').then((modulo) => ({ default: modulo.ControlesRecorrido })),
)

function navegadorTieneWebGL(): boolean {
  try {
    const lienzo = document.createElement('canvas')
    return Boolean(lienzo.getContext('webgl2') ?? lienzo.getContext('webgl'))
  } catch {
    return false
  }
}

/** Mapa 3D del campus a pantalla completa, con sus controles de cámara (I1 · RF-01 a RF-03). */
export function MapaCampus() {
  const [tieneWebGL] = useState(navegadorTieneWebGL)
  const [controles, setControles] = useState<CameraControlsImpl | null>(null)
  const [ayudaVisible, setAyudaVisible] = useState(true)
  // Cambiar la clave vuelve a montar la escena con un contexto WebGL nuevo.
  const [claveEscena, setClaveEscena] = useState(0)
  const [contexto, setContexto] = useState<'activo' | 'recuperando' | 'detenido'>('activo')
  const esPantallaAngosta = useConsultaMedios('(max-width: 720px)')
  const esTactil = useConsultaMedios('(pointer: coarse)')
  const recorrido = useRecorrido((estado) => estado.activo)

  const ocultarAyuda = useCallback(() => setAyudaVisible(false), [])

  const espera = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(espera.current), [])

  const recargarEscena = useCallback(() => {
    window.clearTimeout(espera.current)
    setControles(null)
    setContexto('activo')
    setClaveEscena((clave) => clave + 1)
  }, [])

  // Un lienzo que perdió el contexto ya no vuelve a dibujar: se retira enseguida (con sus
  // etiquetas) y, tras dar tiempo a que la GPU se reinicie, se monta uno nuevo. Si vuelve a
  // pasar en poco tiempo se avisa y la persona decide cuándo recargar (evita un ciclo sin fin).
  const ultimaPerdida = useRef(Number.NEGATIVE_INFINITY)
  const perderContexto = useCallback(() => {
    const ahora = performance.now()
    const seguida = ahora - ultimaPerdida.current < 15_000
    ultimaPerdida.current = ahora
    setControles(null)
    window.clearTimeout(espera.current)
    if (seguida) {
      setContexto('detenido')
    } else {
      setContexto('recuperando')
      espera.current = window.setTimeout(recargarEscena, 1500)
    }
  }, [recargarEscena])

  const alPresionarTecla = (evento: KeyboardEvent<HTMLElement>) => {
    if (!controles || recorrido || evento.target !== evento.currentTarget) return
    if (moverConTeclado(controles, evento.key, evento.shiftKey)) {
      evento.preventDefault()
      ocultarAyuda()
    }
  }

  if (!tieneWebGL) {
    return (
      <section className="mapa" aria-label="Mapa 3D del campus">
        <AvisoMapa
          titulo="Este navegador no puede mostrar el mapa 3D"
          detalle="Prueba con una versión reciente de Chrome, Edge, Firefox o Safari, o activa la aceleración por hardware. Mientras tanto, toda la información está disponible en texto."
        >
          <Link className="boton-primario" to="/lista">
            <Icono nombre="lista" tamano={18} />
            Ver todo como lista
          </Link>
        </AvisoMapa>
      </section>
    )
  }

  return (
    <section
      className="mapa"
      aria-label="Mapa 3D del campus"
      aria-describedby="mapa-teclado"
      aria-busy={!controles}
      tabIndex={0}
      data-recorrido={recorrido || undefined}
      onKeyDown={alPresionarTecla}
      // La rueda no dispara «controlstart» en camera-controls; se escucha aquí.
      onWheel={ayudaVisible ? ocultarAyuda : undefined}
    >
      <p id="mapa-teclado" className="solo-lectores">
        Con el mapa enfocado: flechas para desplazarte, Mayúsculas más flecha izquierda o derecha
        para girar, más y menos para acercar o alejar, Inicio para restablecer la vista.
      </p>

      <LimiteError
        alerta={(reintentar) => (
          <AvisoMapa
            titulo="No se pudo cargar el mapa"
            detalle="Revisa tu conexión e inténtalo de nuevo."
            alReintentar={() => {
              useGLTF.clear(MODELO_CAMPUS_URL)
              recargarEscena()
              reintentar()
            }}
          />
        )}
      >
        {contexto === 'detenido' && (
          <AvisoMapa
            titulo="El mapa se detuvo"
            detalle="El navegador liberó la tarjeta gráfica, algo que pasa al ahorrar batería o con muchas pestañas abiertas. Vuelve a cargarlo para seguir explorando."
            textoBoton="Volver a cargar el mapa"
            alReintentar={recargarEscena}
          />
        )}
        {contexto === 'recuperando' && <RecuperandoMapa />}
        {contexto === 'activo' && (
          <EscenaCampus
            key={claveEscena}
            esPantallaAngosta={esPantallaAngosta}
            alListo={setControles}
            alInteractuar={ocultarAyuda}
            alPerderContexto={perderContexto}
          />
        )}
        {contexto === 'activo' && !controles && <CargaMapa />}
      </LimiteError>

      <ControlesCamara controles={controles} />
      {recorrido && controles && (
        <Suspense fallback={null}>
          <ControlesRecorrido />
        </Suspense>
      )}
      {controles && ayudaVisible && <AyudaGestos esTactil={esTactil} alCerrar={ocultarAyuda} />}
    </section>
  )
}
