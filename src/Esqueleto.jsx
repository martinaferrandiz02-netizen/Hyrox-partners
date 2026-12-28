// Pairx · marcador de carga: filas grises que laten mientras llegan los datos
export function Esqueleto({ filas = 3, avatar = false }) {
  return (
    <div className="esqueleto" aria-busy="true" aria-label="…">
      {Array.from({ length: filas }, (_, i) => (
        <div className="esq-fila" key={i}>
          {avatar && <div className="esq-circulo" />}
          <div className="esq-cuerpo"><div className="esq-linea" /><div className="esq-linea corta" /></div>
        </div>
      ))}
    </div>
  )
}
