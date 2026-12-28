import { useState } from 'react'
import { Ban, Ellipsis, Flag } from 'lucide-react'
import { bloquear, denunciar, MOTIVOS } from './bloqueos'
import { t } from './i18n'
import { avisar, confirmar } from './avisos'

// Botón ⋯ con "Denunciar" y "Bloquear" para el perfil o el chat de otra persona
export function MenuUsuario({ yoId, persona, contexto, onBloqueado }) {
  const [abierto, setAbierto] = useState(false)
  const [denunciando, setDenunciando] = useState(false)
  const [motivo, setMotivo] = useState('')
  const [detalle, setDetalle] = useState('')
  const [tambienBloquear, setTambienBloquear] = useState(true)
  const [estado, setEstado] = useState('')
  const nombre = persona.nombre.split(' ')[0]

  const hacerBloqueo = async () => {
    if (!await confirmar({ titulo: t('¿Bloquear a {nombre}?', { nombre: persona.nombre }), texto: t('No podrá escribirte ni enviarte solicitudes, y dejaréis de veros en la app. Puedes desbloquearle desde Ajustes.'), aceptar: t('Bloquear'), peligro: true })) return
    if (await bloquear(yoId, persona.userId)) { setAbierto(false); onBloqueado?.() }
    else avisar(t('No se ha podido bloquear. Inténtalo de nuevo.'), 'error')
  }

  const enviarDenuncia = async () => {
    if (!motivo) { setEstado(t('Elige un motivo.')); return }
    setEstado(t('Enviando…'))
    const ok = await denunciar(yoId, persona.userId, motivo, detalle, contexto)
    if (!ok) { setEstado(t('No se ha podido enviar. Inténtalo de nuevo.')); return }
    if (tambienBloquear) await bloquear(yoId, persona.userId)
    setDenunciando(false); setAbierto(false)
    avisar(t('Gracias. Hemos recibido tu denuncia y la revisaremos.'))
    if (tambienBloquear) onBloqueado?.()
  }

  return (
    <>
      <button className="menu-usuario-btn" onClick={() => setAbierto(true)} aria-label={t('Más opciones')}><Ellipsis size={20} /></button>

      {abierto && !denunciando && (
        <div className="hoja-fondo" onClick={() => setAbierto(false)}>
          <div className="hoja" onClick={e => e.stopPropagation()}>
            <button className="hoja-opcion" onClick={() => { setDenunciando(true); setEstado('') }}><Flag size={18} /> {t('Denunciar a {nombre}', { nombre })}</button>
            <button className="hoja-opcion peligro" onClick={hacerBloqueo}><Ban size={18} /> {t('Bloquear a {nombre}', { nombre })}</button>
            <button className="hoja-opcion cancelar" onClick={() => setAbierto(false)}>{t('Cancelar')}</button>
          </div>
        </div>
      )}

      {denunciando && (
        <div className="hoja-fondo" onClick={() => setDenunciando(false)}>
          <div className="hoja" onClick={e => e.stopPropagation()}>
            <div className="hoja-titulo">{t('Denunciar a {nombre}', { nombre: persona.nombre })}</div>
            <div className="hoja-sub">{t('Tu denuncia es anónima: {nombre} no sabrá quién la ha hecho.', { nombre })}</div>
            <div className="chips" style={{ margin: '8px 0' }}>
              {MOTIVOS.map(m => <button key={m} className={motivo === m ? 'chip active' : 'chip'} onClick={() => setMotivo(m)}>{t(m)}</button>)}
            </div>
            <textarea className="hoja-texto" value={detalle} onChange={e => setDetalle(e.target.value)} placeholder={t('Cuéntanos qué ha pasado (opcional)')} maxLength={1000} />
            <label className="hoja-check">
              <input type="checkbox" checked={tambienBloquear} onChange={e => setTambienBloquear(e.target.checked)} /> {t('Bloquear también a {nombre}', { nombre })}
            </label>
            {estado && <div className="acceso-estado">{estado}</div>}
            <div className="upload-actions">
              <button className="btn-secondary" onClick={() => setDenunciando(false)}>{t('Cancelar')}</button>
              <button className="btn-peligro" onClick={enviarDenuncia}>{t('Enviar denuncia')}</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
