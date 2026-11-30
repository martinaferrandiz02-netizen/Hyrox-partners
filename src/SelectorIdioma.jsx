import { Check } from 'lucide-react'
import { cambiarIdioma, IDIOMAS, useIdioma } from './i18n'
import { supabase } from './supabase'

// Elegir idioma. "compacto": fila ES · EN · FR · IT (pantalla de acceso). Si no, lista (Ajustes).
export function SelectorIdioma({ compacto = false }) {
  const actual = useIdioma()
  const elegir = async (codigo) => {
    cambiarIdioma(codigo)
    // Se guarda en la cuenta para que los correos lleguen en este idioma
    const { data } = await supabase.auth.getSession()
    if (data.session) supabase.auth.updateUser({ data: { idioma: codigo } }).catch(() => {})
  }
  if (compacto) {
    return (
      <div className="idiomas-compacto" role="group" aria-label="Idioma / Language">
        {IDIOMAS.map(i => (
          <button key={i.codigo} type="button" className={i.codigo === actual ? 'activo' : ''} aria-pressed={i.codigo === actual}
            aria-label={i.nombre} onClick={() => elegir(i.codigo)}>{i.codigo.toUpperCase()}</button>
        ))}
      </div>
    )
  }
  return (
    <div className="lista">
      {IDIOMAS.map(i => (
        <button key={i.codigo} type="button" className="fila" onClick={() => elegir(i.codigo)}>
          <div className="fila-cuerpo"><div className="fila-titulo">{i.nombre}</div></div>
          {i.codigo === actual && <Check size={18} className="fila-chevron" style={{ color: 'var(--accent)' }} />}
        </button>
      ))}
    </div>
  )
}
