// Pairx · capa de avisos: ventana de confirmación (abajo, estilo iOS) y aviso breve arriba
import { useEffect } from 'react'
import { AlertCircle, CheckCircle2 } from 'lucide-react'
import { cerrarAviso, useAvisos } from './avisos'
import { t } from './i18n'

export function CapaAvisos() {
  const { dialogo, toast } = useAvisos()
  useEffect(() => {
    if (!dialogo) return
    const tecla = (e) => { if (e.key === 'Escape') dialogo.responder(false) }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [dialogo])
  return (
    <>
      {toast && (
        <button type="button" key={toast.id} className={`toast ${toast.tipo}`} role="status" onClick={cerrarAviso}>
          {toast.tipo === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
          <span>{toast.texto}</span>
        </button>
      )}
      {dialogo && (
        <div className="hoja-fondo confirmacion" onClick={() => dialogo.responder(false)}>
          <div className="hoja" role="alertdialog" aria-modal="true" aria-label={dialogo.titulo || dialogo.texto} onClick={e => e.stopPropagation()}>
            {dialogo.titulo && <div className="dialogo-titulo">{dialogo.titulo}</div>}
            {dialogo.texto && <p className="dialogo-texto">{dialogo.texto}</p>}
            <div className="dialogo-acciones">
              <button type="button" className={dialogo.peligro ? 'btn-peligro btn-block' : 'btn-primary btn-block'} onClick={() => dialogo.responder(true)}>
                {dialogo.aceptar || t('Aceptar')}
              </button>
              <button type="button" className="btn-secondary btn-block" onClick={() => dialogo.responder(false)}>{dialogo.cancelar || t('Cancelar')}</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
