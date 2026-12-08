import './MarcaPuce.css'

/**
 * Marca PUCE horizontal de la sede, tal como la entrega el manual de marca 2022: es la versión
 * para formatos de poca altura. Se usa el archivo oficial sin recolorear ni deformar.
 */
export function MarcaPuce() {
  return (
    <img
      className="marca-puce"
      src="/marca/puce-santo-domingo.png"
      alt="PUCE Santo Domingo"
      width={1002}
      height={204}
    />
  )
}
