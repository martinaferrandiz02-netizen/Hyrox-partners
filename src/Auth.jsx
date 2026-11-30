import { useState } from 'react'
import { supabase } from './supabase'
import { CampoCiudad } from './Ciudad'
import { CampoClub } from './Club'
import { clubCanonico } from './clubs'
import { Volver } from './Volver'
import { CampoContrasena, RequisitosContrasena } from './CampoContrasena'
import { contrasenaValida, MENSAJE_REQUISITOS } from './contrasena'
import { URL_PRIVACIDAD, URL_TERMINOS, urlLegal } from './legal'
import { SelectorIdioma } from './SelectorIdioma'
import { idioma, t } from './i18n'

// Al abrir el enlace del email de recuperación se vuelve a la app con ?recuperar=1
const URL_RECUPERAR = 'https://pairx-app.vercel.app/?recuperar=1'

// Pantalla de acceso: iniciar sesión, crear cuenta o recuperar la contraseña
export function Acceso() {
  const [modo, setModo] = useState('entrar')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [estado, setEstado] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [acepta, setAcepta] = useState(false)

  const enviar = async (e) => {
    e.preventDefault()
    setEnviando(true)
    setEstado('')
    if (modo === 'recuperar') {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: URL_RECUPERAR })
      setEstado(error && !/rate|limit/i.test(error.message) && error.status !== 429
        ? t('No se ha podido enviar el email ({error}).', { error: error.message })
        : error
          ? t('Has pedido varios enlaces seguidos. Espera unos minutos y vuelve a intentarlo.')
          : t('Si hay una cuenta con ese email, te hemos enviado un enlace para crear una contraseña nueva. Revisa también la carpeta de spam.'))
    } else if (modo === 'entrar') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setEstado(error.message.includes('Invalid') ? t('Email o contraseña incorrectos.') : t('No se ha podido iniciar sesión ({error}).', { error: error.message }))
    } else {
      if (!acepta) {
        setEstado(t('Para crear la cuenta tienes que aceptar los Términos y la Política de privacidad.'))
        setEnviando(false)
        return
      }
      if (!contrasenaValida(password)) {
        setEstado(MENSAJE_REQUISITOS())
        setEnviando(false)
        return
      }
      const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin, data: { idioma: idioma() } } })
      if (error) {
        console.error('signUp', error)
        setEstado(error.message.includes('registered') ? t('Ya existe una cuenta con este email. Pulsa "Entra".') : t('No se ha podido crear la cuenta ({error}).', { error: error.message }))
      }
      else if (!data.session) setEstado(t('Te hemos enviado un email para confirmar tu cuenta. Ábrelo y vuelve aquí.'))
    }
    setEnviando(false)
  }

  return (
    <div className="screen acceso">
      <div className="acceso-marca">
        <div className="acceso-logo">PAIRX</div>
        <div className="acceso-sub">{t('Encuentra tu pareja')}<br />{t('de Doubles')}</div>
      </div>
      <form className="acceso-form" onSubmit={enviar}>
        <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" autoComplete="email" />
        {modo !== 'recuperar' && <CampoContrasena required value={password} onChange={e => setPassword(e.target.value)} placeholder={t('Contraseña')} autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'} />}
        {modo === 'registro' && <RequisitosContrasena valor={password} />}
        {modo === 'entrar' && <button type="button" className="link-btn apagado acceso-olvido" onClick={() => { setModo('recuperar'); setEstado('') }}>{t('¿Has olvidado tu contraseña?')}</button>}
        {modo === 'recuperar' && <div className="acceso-ayuda">{t('Escribe el email de tu cuenta y te enviaremos un enlace para crear una contraseña nueva.')}</div>}
        {modo === 'registro' && (
          <label className="acceso-acepto">
            <input type="checkbox" checked={acepta} onChange={e => setAcepta(e.target.checked)} />
            <span>{t('Tengo 18 años o más y acepto los')} <a href={urlLegal(URL_TERMINOS)} target="_blank" rel="noreferrer">{t('Términos de uso')}</a> {t('y la')} <a href={urlLegal(URL_PRIVACIDAD)} target="_blank" rel="noreferrer">{t('Política de privacidad')}</a>.</span>
          </label>
        )}
        {estado && <div className="acceso-estado">{estado}</div>}
        <button className="btn-match" type="submit" disabled={enviando}>{enviando ? '…' : modo === 'entrar' ? t('Entrar') : modo === 'recuperar' ? t('Enviar enlace') : t('Crear cuenta')}</button>
      </form>
      <button className="link-btn acceso-cambio" onClick={() => { setModo(m => m === 'entrar' ? 'registro' : 'entrar'); setEstado('') }}>
        {modo === 'entrar' ? t('¿No tienes cuenta? Regístrate') : modo === 'recuperar' ? t('Volver a entrar') : t('¿Ya tienes cuenta? Entra')}
      </button>
      <div className="acceso-legal"><a href={urlLegal(URL_TERMINOS)} target="_blank" rel="noreferrer">{t('Términos')}</a> · <a href={urlLegal(URL_PRIVACIDAD)} target="_blank" rel="noreferrer">{t('Privacidad')}</a></div>
      <SelectorIdioma compacto />
    </div>
  )
}

// Tras abrir el enlace del email: elegir una contraseña nueva
export function NuevaContrasena({ listo }) {
  const [p1, setP1] = useState('')
  const [p2, setP2] = useState('')
  const [estado, setEstado] = useState('')
  const [enviando, setEnviando] = useState(false)
  const guardar = async (e) => {
    e.preventDefault()
    if (!contrasenaValida(p1)) { setEstado(MENSAJE_REQUISITOS()); return }
    if (p1 !== p2) { setEstado(t('Las dos contraseñas no coinciden.')); return }
    setEnviando(true)
    const { error } = await supabase.auth.updateUser({ password: p1 })
    setEnviando(false)
    if (error) { setEstado(/same|different/i.test(error.message) ? t('La contraseña nueva tiene que ser distinta de la anterior.') : t('No se ha podido cambiar ({error}). Pide otro enlace si ha caducado.', { error: error.message })); return }
    listo()
  }
  return (
    <div className="screen acceso">
      <div className="acceso-marca">
        <div className="acceso-logo">PAIRX</div>
        <div className="acceso-sub">{t('Crea tu contraseña')}<br />{t('nueva')}</div>
      </div>
      <form className="acceso-form" onSubmit={guardar}>
        <CampoContrasena required value={p1} onChange={e => setP1(e.target.value)} placeholder={t('Contraseña nueva')} autoComplete="new-password" />
        <RequisitosContrasena valor={p1} />
        <CampoContrasena required value={p2} onChange={e => setP2(e.target.value)} placeholder={t('Repite la contraseña')} autoComplete="new-password" />
        {estado && <div className="acceso-estado">{estado}</div>}
        <button className="btn-match" type="submit" disabled={enviando}>{enviando ? '…' : t('Guardar y entrar')}</button>
      </form>
    </div>
  )
}

const PERFIL_VACIO = { nombre: '', ciudad: '', sexo: 'Mujer', categoria: 'Open', club: '', compitio: false }

// Formulario de perfil: alta inicial y edición. Las carreras se añaden aparte, desde el perfil.
export function FormPerfil({ userId, perfil, onGuardado, onCancelar }) {
  const [f, setF] = useState(perfil ? { ...PERFIL_VACIO, ...perfil, club: perfil.club || '' } : PERFIL_VACIO)
  const [estado, setEstado] = useState('')
  const set = (k, v) => setF(prev => ({ ...prev, [k]: v }))

  const guardar = async (e) => {
    e.preventDefault()
    const nombre = f.nombre.trim().replace(/\s+/g, ' ')
    if (nombre.split(' ').filter(p => p.length >= 2).length < 2) { setEstado(t('Escribe tu nombre y al menos un apellido, como aparecen en tus certificados.')); return }
    if (!f.ciudad.trim()) { setEstado(t('Elige tu ciudad de la lista.')); return }
    setEstado(t('Guardando…'))
    const fila = {
      id: userId,
      nombre,
      nombre_completo: nombre,   // el certificado se comprueba siempre con el nombre de la cuenta
      ciudad: f.ciudad.trim(),
      sexo: f.sexo,
      categoria: f.categoria,
      club: await clubCanonico(f.club),
      compitio: f.compitio,
    }
    const { data, error } = await supabase.from('profiles').upsert(fila).select().single()
    if (error) { setEstado(t('No se ha podido guardar ({error}).', { error: error.message })); return }
    onGuardado(data)
  }

  return (
    <div className="screen">
      {onCancelar ? <Volver onClick={onCancelar} /> : <div style={{ height: 24 }} />}
      <div className="screen-title">{perfil ? t('Editar perfil') : t('Crea tu perfil')}</div>
      <div className="screen-sub">{perfil ? t('Así te verán otros atletas') : t('Para que otros atletas puedan encontrarte')}</div>
      <form className="perfil-form" onSubmit={guardar}>
        <label>{t('Nombre y apellidos')}<input value={f.nombre} onChange={e => set('nombre', e.target.value)} placeholder={t('Ej. Laura García López')} maxLength={60} autoComplete="name" />
          <span className="ayuda">{t('Escríbelo como aparece en tus certificados de carrera: lo usamos para verificar tus tiempos.')}</span>
        </label>
        <label>{t('Ciudad')}<CampoCiudad valor={f.ciudad} onChange={v => set('ciudad', v)} /></label>
        <label>Club <span>{t('(opcional)')}</span><CampoClub valor={f.club} onChange={v => set('club', v)} /></label>
        <div className="form-grupo">
          <div className="filtro-titulo">{t('Sexo')}</div>
          <div className="chips">{['Mujer', 'Hombre'].map(o => <button type="button" key={o} className={f.sexo === o ? 'chip active' : 'chip'} onClick={() => set('sexo', o)}>{t(o)}</button>)}</div>
        </div>
        <div className="form-grupo">
          <div className="filtro-titulo">{t('Categoría')}</div>
          <div className="chips">{['Open', 'Pro'].map(o => <button type="button" key={o} className={f.categoria === o ? 'chip active' : 'chip'} onClick={() => set('categoria', o)}>{o}</button>)}</div>
        </div>
        <div className="form-grupo">
          <div className="filtro-titulo">{t('¿Has competido ya?')}</div>
          <div className="chips">{[['Sí', true], ['Todavía no', false]].map(([l, v]) => <button type="button" key={l} className={f.compitio === v ? 'chip active' : 'chip'} onClick={() => set('compitio', v)}>{t(l)}</button>)}</div>
        </div>
        {f.compitio && <div className="ayuda-form">{t('Después, desde tu perfil, pulsa "+ Añadir carrera" y sube tu certificado para verificar tus tiempos.')}</div>}
        {estado && <div className="acceso-estado">{estado}</div>}
        <div className="upload-actions">
          {onCancelar && <button type="button" className="btn-secondary" onClick={onCancelar}>{t('Cancelar')}</button>}
          <button className="btn-match" type="submit" style={{ flex: 1 }}>{t('Guardar')}</button>
        </div>
      </form>
    </div>
  )
}
