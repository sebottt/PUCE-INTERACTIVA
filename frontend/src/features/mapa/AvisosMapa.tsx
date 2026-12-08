import type { ReactNode } from 'react'
import { useProgress } from '@react-three/drei'
import { Icono } from '@/compartido/componentes/Icono'

export function CargaMapa() {
  const { progress } = useProgress()
  const porcentaje = Math.round(progress)

  return (
    <div className="aviso-mapa" role="status">
      <p className="aviso-mapa__titulo">Cargando el campus</p>
      <div
        className="aviso-mapa__barra"
        role="progressbar"
        aria-label="Progreso de carga del mapa"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={porcentaje}
      >
        <span style={{ width: `${porcentaje}%` }} />
      </div>
      <p className="aviso-mapa__detalle">{porcentaje} %</p>
    </div>
  )
}

export function RecuperandoMapa() {
  return (
    <div className="aviso-mapa" role="status">
      <p className="aviso-mapa__titulo">Recuperando el mapa…</p>
      <p className="aviso-mapa__detalle">La tarjeta gráfica se reinició. Un momento.</p>
    </div>
  )
}

type AvisoProps = {
  titulo: string
  detalle: string
  alReintentar?: () => void
  textoBoton?: string
  /** Otra salida, como ver el contenido en texto. */
  children?: ReactNode
}

export function AvisoMapa({
  titulo,
  detalle,
  alReintentar,
  textoBoton = 'Reintentar',
  children,
}: AvisoProps) {
  return (
    <div className="aviso-mapa aviso-mapa--problema" role="alert">
      <p className="aviso-mapa__titulo">{titulo}</p>
      <p className="aviso-mapa__detalle">{detalle}</p>
      {alReintentar && (
        <button type="button" className="boton-primario" onClick={alReintentar}>
          <Icono nombre="reintentar" tamano={18} />
          {textoBoton}
        </button>
      )}
      {children}
    </div>
  )
}
