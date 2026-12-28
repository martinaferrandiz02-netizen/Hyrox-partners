import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { Avatar } from './Avatar'
import { URL_PRIVACIDAD, URL_SOPORTE, URL_TERMINOS, urlLegal } from './legal'
import { SelectorIdioma } from './SelectorIdioma'
import { Ban, ChevronRight, FileText, KeyRound, Languages, LifeBuoy, LogOut, Mail, Pencil, ScrollText, ShieldAlert, Smartphone, Trash2 } from 'lucide-react'
import { Volver } from './Volver'
import { CampoContrasena, RequisitosContrasena } from './CampoContrasena'
import { contrasenaValida, MENSAJE_REQUISITOS } from './contrasena'
import { desbloquear, misBloqueados } from './bloqueos'
import { useEsAdmin } from './datosModeracion'
import { Moderacion } from './Moderacion'
import { confirmar } from './avisos'
import { IDIOMAS, t, useIdioma } from './i18n'
import { Esqueleto } from './Esqueleto'

const iniciales = (n) => n.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0].toUpperCase()).join('')

// Reduce la foto a 400×400 (recorte cuadrado centrado) para que cargue rápido
async function prepararFoto(archivo) {
  const bmp = await createImageBitmap(archivo)
  const lado = Math.min(bmp.width, bmp.height)
  const c = document.createElement('canvas')
  c.width = c.height = 400
  c.getContext('2d').drawImage(bmp, (bmp.width - lado) / 2, (bmp.height - lado) / 2, lado, lado, 0, 0, 400, 400)
  return new Promise(res => c.toBlob(res, 'image/jpeg', 0.85))
}

function Fila({ icono, titulo, valor, onClick, peligro }) {
  return (
    <button className={`aj-fila ${peligro ? 'peligro' : ''}`} onClick={onClick}>
      <span className="aj-icono">{icono}</span>
      <span className="aj-titulo">{titulo}</span>
      {valor && <span className="aj-valor">{valor}</span>}
      <span className="aj-flecha"><ChevronRight size={18} /></span>
    </button>
  )
}

export function Ajustes({ perfil, setPerfil, volver, editarPerfil }) {
  const idiomaActual = useIdioma()
  const [vista, setVista] = useState(null)
  const [email, setEmail] = useState('')
  const [telefono, setTelefono] = useState('')
  const [estado, setEstado] = useState('')
  const [campo1, setCampo1] = useState('')
  const [campo2, setCampo2] = useState('')
  const [bloqueados, setBloqueados] = useState(null)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email || ''))
    supabase.from('datos_privados').select('telefono').eq('id', perfil.id).maybeSingle()
      .then(({ data }) => setTelefono(data?.telefono || ''))
  }, [perfil.id])

  const esAdmin = useEsAdmin(perfil.id)
  const abrir = (v, inicial = '') => { setVista(v); setEstado(''); setCampo1(inicial); setCampo2('') }

  const cambiarFoto = async (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    setEstado(t('Subiendo foto…'))
    try {
      const blob = await prepararFoto(f)
      const ruta = `${perfil.id}/${Date.now()}.jpg`
      const { error } = await supabase.storage.from('avatares').upload(ruta, blob, { contentType: 'image/jpeg' })
      if (error) throw error
      const url = supabase.storage.from('avatares').getPublicUrl(ruta).data.publicUrl
      const anterior = perfil.foto_url?.split('/avatares/')[1]
      const { data } = await supabase.from('profiles').update({ foto_url: url }).eq('id', perfil.id).select().single()
      if (data) setPerfil(data)
      if (anterior) await supabase.storage.from('avatares').remove([anterior])
      setEstado('')
    } catch {
      setEstado(t('No se ha podido subir la foto. Prueba con otra imagen.'))
    }
  }

  const quitarFoto = async () => {
    const anterior = perfil.foto_url?.split('/avatares/')[1]
    const { data } = await supabase.from('profiles').update({ foto_url: null }).eq('id', perfil.id).select().single()
    if (data) setPerfil(data)
    if (anterior) await supabase.storage.from('avatares').remove([anterior])
  }

  const guardarEmail = async () => {
    const nuevo = campo1.trim()
    if (!/^\S+@\S+\.\S+$/.test(nuevo)) { setEstado(t('Escribe un email válido.')); return }
    const { error } = await supabase.auth.updateUser({ email: nuevo }, { emailRedirectTo: window.location.origin })
    setEstado(error ? t('No se ha podido cambiar ({error}).', { error: error.message }) : t('Te hemos enviado un email al nuevo correo para confirmar el cambio.'))
  }

  const guardarPassword = async () => {
    if (!contrasenaValida(campo1)) { setEstado(MENSAJE_REQUISITOS()); return }
    if (campo1 !== campo2) { setEstado(t('Las contraseñas no coinciden.')); return }
    const { error } = await supabase.auth.updateUser({ password: campo1 })
    if (error) { setEstado(t('No se ha podido cambiar ({error}).', { error: error.message })); return }
    setEstado(t('Contraseña cambiada.')); setCampo1(''); setCampo2('')
  }

  const guardarTelefono = async () => {
    const tel = campo1.trim()
    if (tel && !/^\+?[0-9 ]{6,20}$/.test(tel)) { setEstado(t('Escribe el teléfono con prefijo, por ejemplo +41 79 123 45 67.')); return }
    const { error } = await supabase.from('datos_privados').upsert({ id: perfil.id, telefono: tel || null, updated_at: new Date().toISOString() })
    if (error) { setEstado(t('No se ha podido guardar. Inténtalo de nuevo.')); return }
    setTelefono(tel); setVista(null)
  }

  const borrarCuenta = async () => {
    if (campo1.trim().toUpperCase() !== t('BORRAR')) { setEstado(t('Escribe la palabra BORRAR (no tu email) para confirmar.')); return }
    setEstado(t('Borrando cuenta…'))
    const { data, error } = await supabase.functions.invoke('borrar-cuenta')
    if (error || !data?.ok) {
      let detalle = data?.error || ''
      try { detalle = (await error?.context?.json())?.error || detalle } catch { /* sin detalle */ }
      setEstado(t('No se ha podido borrar la cuenta. Inténtalo de nuevo.') + (detalle ? ` (${detalle})` : ''))
      return
    }
    await supabase.auth.signOut()
  }

  const abrirBloqueados = async () => { abrir('bloqueados'); setBloqueados(await misBloqueados(perfil.id)) }
  const quitarBloqueo = async (b) => {
    if (!await confirmar({ texto: t('¿Desbloquear a {nombre}?', { nombre: b.perfil.nombre }), aceptar: t('Desbloquear') })) return
    if (await desbloquear(perfil.id, b.bloqueado)) setBloqueados(prev => prev.filter(x => x.bloqueado !== b.bloqueado))
  }

  if (vista === 'moderacion') return <Moderacion yoId={perfil.id} volver={() => setVista(null)} />

  if (vista) {
    const titulos = { email: 'Cambiar email', password: 'Cambiar contraseña', telefono: 'Teléfono', borrar: 'Borrar cuenta', bloqueados: 'Usuarios bloqueados', idioma: 'Idioma' }
    return (
      <div className="screen">
        <Volver onClick={() => setVista(null)} />
        <div className="screen-title">{t(titulos[vista])}</div>
        <div className="perfil-form">
          {vista === 'idioma' && <SelectorIdioma />}
          {vista === 'email' && <>
            <div className="ayuda-form">{t('Email actual:')} {email}</div>
            <label>{t('Nuevo email')}<input type="email" value={campo1} onChange={e => setCampo1(e.target.value)} autoComplete="email" /></label>
            <button className="btn-match" onClick={guardarEmail}>{t('Guardar')}</button>
          </>}
          {vista === 'password' && <>
            <label>{t('Nueva contraseña')}<CampoContrasena value={campo1} onChange={e => setCampo1(e.target.value)} autoComplete="new-password" /></label>
            <RequisitosContrasena valor={campo1} />
            <label>{t('Repite la contraseña')}<CampoContrasena value={campo2} onChange={e => setCampo2(e.target.value)} autoComplete="new-password" /></label>
            <button className="btn-match" onClick={guardarPassword}>{t('Guardar')}</button>
          </>}
          {vista === 'telefono' && <>
            <div className="ayuda-form">{t('Tu teléfono es privado: no lo ve ningún otro usuario.')}</div>
            <label>{t('Teléfono móvil')}<input type="tel" value={campo1} onChange={e => setCampo1(e.target.value)} placeholder="+41 79 123 45 67" autoComplete="tel" /></label>
            <button className="btn-match" onClick={guardarTelefono}>{t('Guardar')}</button>
          </>}
          {vista === 'bloqueados' && <>
            {bloqueados === null && <Esqueleto filas={2} avatar />}
            {bloqueados?.length === 0 && <div className="ayuda-form">{t('No has bloqueado a nadie.')}</div>}
            {bloqueados?.map(b => (
              <div key={b.bloqueado} className="aj-fila" style={{ cursor: 'default' }}>
                <Avatar p={{ fotoUrl: b.perfil.foto_url, color: 'dark', iniciales: iniciales(b.perfil.nombre) }} style={{ width: 36, height: 36, fontSize: 14 }} />
                <span className="aj-titulo">{b.perfil.nombre}</span>
                <button className="link-btn" onClick={() => quitarBloqueo(b)}>{t('Desbloquear')}</button>
              </div>
            ))}
          </>}
          {vista === 'borrar' && <>
            <div className="ayuda-form">{t('Se borrarán para siempre tu perfil, tus carreras, vídeos, mensajes, solicitudes y plazas. No se puede deshacer.')}</div>
            <label>{t('Escribe BORRAR para confirmar')}<input value={campo1} onChange={e => setCampo1(e.target.value)} placeholder={t('BORRAR')} name="confirmar-borrado" autoComplete="off" autoCorrect="off" autoCapitalize="characters" spellCheck={false} inputMode="text" /></label>
            <button className="btn-peligro" onClick={borrarCuenta}>{t('Borrar mi cuenta')}</button>
          </>}
          {estado && <div className="acceso-estado">{estado}</div>}
        </div>
      </div>
    )
  }

  return (
    <div className="screen">
      <Volver onClick={volver} />
      <div className="screen-title">{t('Ajustes')}</div>

      <div className="aj-foto">
        <Avatar p={{ fotoUrl: perfil.foto_url, color: 'yellow', iniciales: iniciales(perfil.nombre) }} style={{ width: 72, height: 72, fontSize: 24 }} />
        <div className="aj-foto-botones">
          <label className="btn-secondary btn-sm">
            <input type="file" accept="image/*" onChange={cambiarFoto} style={{ display: 'none' }} />
            {perfil.foto_url ? t('Cambiar foto') : t('Añadir foto')}
          </label>
          {perfil.foto_url && <button className="link-btn apagado" onClick={quitarFoto}>{t('Quitar')}</button>}
        </div>
      </div>
      {estado && <div className="acceso-estado">{estado}</div>}

      {esAdmin && <>
        <div className="aj-grupo">Administración</div>
        <Fila icono={<ShieldAlert size={18} />} titulo="Moderación" valor="Denuncias y cuentas" onClick={() => setVista('moderacion')} />
      </>}
      <div className="aj-grupo">{t('Perfil')}</div>
      <Fila icono={<Pencil size={18} />} titulo={t('Datos del perfil')} valor={t('Nombre, ciudad, club…')} onClick={editarPerfil} />

      <div className="aj-grupo">{t('Cuenta')}</div>
      <Fila icono={<Mail size={18} />} titulo="Email" valor={email} onClick={() => abrir('email')} />
      <Fila icono={<KeyRound size={18} />} titulo={t('Contraseña')} valor="••••••" onClick={() => abrir('password')} />
      <Fila icono={<Smartphone size={18} />} titulo={t('Teléfono')} valor={telefono || t('Añadir')} onClick={() => abrir('telefono', telefono)} />
      <Fila icono={<Languages size={18} />} titulo={t('Idioma')} valor={IDIOMAS.find(i => i.codigo === idiomaActual)?.nombre} onClick={() => abrir('idioma')} />

      <div className="aj-grupo">{t('Privacidad y seguridad')}</div>
      <Fila icono={<Ban size={18} />} titulo={t('Usuarios bloqueados')} onClick={abrirBloqueados} />
      <Fila icono={<LifeBuoy size={18} />} titulo={t('Ayuda y contacto')} onClick={() => window.open(urlLegal(URL_SOPORTE), '_blank')} />
      <Fila icono={<FileText size={18} />} titulo={t('Política de privacidad')} onClick={() => window.open(urlLegal(URL_PRIVACIDAD), '_blank')} />
      <Fila icono={<ScrollText size={18} />} titulo={t('Términos de uso')} onClick={() => window.open(urlLegal(URL_TERMINOS), '_blank')} />

      <button className="aj-salir" onClick={() => supabase.auth.signOut()}><LogOut size={18} /> {t('Cerrar sesión')}</button>
      <Fila icono={<Trash2 size={18} />} titulo={t('Borrar cuenta')} onClick={() => abrir('borrar')} peligro />
    </div>
  )
}
