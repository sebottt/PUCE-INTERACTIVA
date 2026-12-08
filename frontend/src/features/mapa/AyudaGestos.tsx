import { Icono } from '@/compartido/componentes/Icono'

type Props = { esTactil: boolean; alCerrar: () => void }

const GESTOS = {
  tactil: [
    ['Un dedo', 'desplazarte'],
    ['Dos dedos', 'acercar y girar'],
  ],
  puntero: [
    ['Arrastra', 'desplazarte'],
    ['Clic derecho', 'girar'],
    ['Rueda', 'acercar'],
  ],
} as const

/** Indicación breve de cómo moverse por el mapa. Se oculta al primer gesto o al cerrarla. */
export function AyudaGestos({ esTactil, alCerrar }: Props) {
  const gestos = esTactil ? GESTOS.tactil : GESTOS.puntero

  return (
    <aside className="ayuda-gestos" aria-label="Cómo moverse por el mapa">
      <ul>
        {gestos.map(([gesto, accion]) => (
          <li key={gesto}>
            <strong>{gesto}</strong> {accion}
          </li>
        ))}
      </ul>
      <button type="button" className="ayuda-gestos__cerrar" onClick={alCerrar}>
        <Icono nombre="cerrar" tamano={16} />
        <span className="solo-lectores">Ocultar ayuda</span>
      </button>
    </aside>
  )
}
