import { useEffect, useState } from 'react'
import { Activity, WifiOff, House, Trophy, User, Users } from 'lucide-react'
import { Entrenos } from './Entrenos'
import { NuevaProxima } from './Carreras'
import { nombreCarrera, useBuscanPareja } from './datosCarreras'
import './App.css'
import { Acceso, FormPerfil, NuevaContrasena } from './Auth'
import { supabase } from './supabase'
import { PerfilVista } from './PerfilVista'
import { AnadirCarrera } from './AnadirCarrera'
import { Ajustes } from './Ajustes'
import { useOcultos } from './bloqueos'
import { calcularRanking } from './ranking'
import { fechaCorta, usePlazas } from './plazas'
import { enviarSolicitud, responderSolicitud, useSolicitudes, useUltimosMensajes } from './social'
import { avisar, confirmar } from './avisos'
import { CapaAvisos } from './CapaAvisos'
import { Inicio } from './Inicio'
import { Rankings } from './Rankings'
import { Parejas } from './Parejas'
import { aCandidato, FILTROS_INICIALES, iniciales } from './datosParejas'
import { t, useIdioma } from './i18n'

export default function App() {
  const idiomaApp = useIdioma()
  const [sesion, setSesion] = useState(undefined)
  const [perfil, setPerfil] = useState(undefined)
  // Recién registrado: 'carrera' (ya ha competido) o 'proxima' (aún no)
  const [bienvenida, setBienvenida] = useState(null)
  // Viene del enlace "he olvidado mi contraseña"
  const [reintento, setReintento] = useState(0)
  const [recuperando, setRecuperando] = useState(() => /[?&]recuperar=1|type=recovery/.test(window.location.search + window.location.hash))

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSesion(data.session))
    const { data } = supabase.auth.onAuthStateChange((evento, s) => {
      setSesion(s)
      if (evento === 'PASSWORD_RECOVERY') setRecuperando(true)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = sesion?.user?.id
  // Los correos de la cuenta salen en el idioma guardado en la cuenta: lo mantenemos al día
  const idiomaCuenta = sesion?.user?.user_metadata?.idioma
  useEffect(() => {
    if (userId && idiomaCuenta !== idiomaApp) supabase.auth.updateUser({ data: { idioma: idiomaApp } }).catch(() => {})
  }, [userId, idiomaCuenta, idiomaApp])
  useEffect(() => {
    if (!userId) return
    let vivo = true
    const leer = () => supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
      .then(({ data, error }) => {
        if (!vivo) return
        if (error) { setPerfil('error'); return }
        setPerfil(data ?? null)
      })
    leer()
    return () => { vivo = false }
  }, [userId, reintento])

  let contenido
  if (sesion === undefined || (sesion && (perfil === undefined || (perfil && perfil !== 'error' && perfil.id !== userId)))) contenido = <div className="screen cargando" aria-busy="true"><span className="cargando-logo">PAIRX</span></div>
  else if (sesion && recuperando) contenido = <NuevaContrasena listo={() => { setRecuperando(false); window.history.replaceState(null, '', '/') }} />
  else if (!sesion) contenido = <Acceso />
  else if (perfil === 'error') contenido = (
    <div className="screen sin-conexion">
      <WifiOff size={28} />
      <div className="sin-conexion-titulo">{t('No hay conexión')}</div>
      <p>{t('Comprueba tu conexión a internet e inténtalo de nuevo.')}</p>
      <button className="btn-primary" onClick={() => { setPerfil(undefined); setReintento(n => n + 1) }}>{t('Reintentar')}</button>
    </div>
  )
  else if (perfil?.suspendido) contenido = <CuentaSuspendida />
  else if (!perfil) contenido = <FormPerfil userId={userId} onGuardado={(p) => { setPerfil(p); setBienvenida(p.compitio ? 'carrera' : 'proxima') }} />
  else if (bienvenida === 'carrera') contenido = <AnadirCarrera perfil={perfil} setPerfil={setPerfil} cerrar={() => setBienvenida(null)} textoCerrar="Ahora no"
    titulo="Añade tu carrera más reciente" subtitulo="Sube el certificado y nosotros leemos tus tiempos. Así tu perfil tendrá tu marca verificada desde el primer día." />
  else if (bienvenida === 'proxima') contenido = <NuevaProxima yoId={perfil.id} cerrar={() => setBienvenida(null)} guardado={() => setBienvenida(null)} textoCerrar="Ahora no"
    titulo="¿Cuál es tu próxima carrera?" subtitulo="Apúntala y otros atletas que van a la misma podrán encontrarte para hacer pareja." />
  else return <Pairx key={idiomaApp} perfil={perfil} setPerfil={setPerfil} empezar={setBienvenida} />

  return <div className="app"><div className="phone"><div className="notch"></div><CapaAvisos />{contenido}</div></div>
}

// Si la cuenta está suspendida (y aún quedaba la sesión abierta), solo se ve este aviso
function CuentaSuspendida() {
  return (
    <div className="screen suspendida">
      <div className="screen-title">{t('Cuenta suspendida')}</div>
      <p>{t('Hemos suspendido tu cuenta porque ha recibido denuncias por incumplir los términos de uso de Pairx.')}</p>
      <p>{t('Si crees que es un error, escríbenos a')} <a href="mailto:hello.pairx@gmail.com">hello.pairx@gmail.com</a>.</p>
      <button className="btn-secondary" onClick={() => supabase.auth.signOut()}>{t('Cerrar sesión')}</button>
    </div>
  )
}

function Pairx({ perfil, setPerfil, empezar }) {
  const [pantalla, setPantalla] = useState('inicio')
  const [subPantalla, setSubPantalla] = useState('buscar')
  const [indice, setIndice] = useState(0)
  const [filtros, setFiltros] = useState(FILTROS_INICIALES)
  const [perfilAbierto, setPerfilAbierto] = useState(null)
  const [chatActivo, setChatActivo] = useState(null)

  const [candidatosReales, setCandidatosReales] = useState([])

  useEffect(() => {
    supabase.from('profiles').select('*').neq('id', perfil.id).order('created_at', { ascending: false })
      .then(({ data }) => { if (data) setCandidatosReales(data.map(aCandidato)) })
  }, [perfil.id])
  // Bloqueos: quien he bloqueado o me ha bloqueado desaparece de toda la app
  const { ocultos, recargar: recargarOcultos } = useOcultos()
  const visible = (id) => !ocultos.has(id)
  // Próximas carreras de la gente que busca pareja: salen primero quienes van a una carrera a la que también vas tú
  const { porUsuario, carreras: carrerasPareja, recargar: recargarBuscan } = useBuscanPareja(perfil.id)
  const prioridad = (c) => (c.buscaPara.some(b => b.mia) ? 2 : c.buscaPara.length ? 1 : 0)
  const candidatos = candidatosReales.filter(c => visible(c.userId))
    .map(c => ({ ...c, buscaPara: porUsuario.get(c.userId) || [] }))
    .sort((a, b) => prioridad(b) - prioridad(a))

  // Solicitudes y chats reales
  const { solicitudes, recargar } = useSolicitudes(perfil.id)
  const ultimos = useUltimosMensajes(perfil.id)
  const recibidasReales = solicitudes.filter(s => !s.enviada && s.estado === 'pendiente' && visible(s.otro.id))
  const conversaciones = solicitudes.filter(s => s.estado === 'aceptada' && visible(s.otro.id)).map(s => aCandidato(s.otro))
  const estadoCon = (userId) => solicitudes.find(s => s.otro.id === userId)

  const solicitar = async (persona, carrera = null) => {
    if (!persona.userId) return true
    const texto = carrera
      ? t('¡Hola! Soy {nombre}. He visto que buscas pareja para {carrera}, ¿la corremos juntos en Doubles?', { nombre: perfil.nombre, carrera: nombreCarrera(carrera) })
      : t('¡Hola! Soy {nombre}. Me encaja tu perfil, ¿hacemos pareja de Doubles?', { nombre: perfil.nombre })
    const ok = await enviarSolicitud(perfil.id, persona.userId, texto)
    if (ok) recargar()
    return ok
  }

  const responder = async (s, estado) => {
    if (await responderSolicitud(s.id, estado)) {
      await recargar()
      if (estado === 'aceptada') { setSubPantalla('chats'); setChatActivo(aCandidato(s.otro)) }
    }
  }
  const yo = { id: perfil.id, iniciales: iniciales(perfil.nombre), color: 'yellow', nombre: perfil.nombre }
  const ranking = calcularRanking(perfil, candidatosReales)

  const { plazas: plazasReales, recargar: recargarPlazas } = usePlazas()
  const listaPlazas = plazasReales.filter(p => visible(p.user_id)).map(p => ({ ...p, real: true, autor: aCandidato(p.autor_perfil) }))

  const contactarPlaza = async (plaza) => {
    const autor = plaza.autor
    const rel = estadoCon(autor.userId)
    if (rel?.estado === 'aceptada') { setChatActivo(autor); return }
    if (rel) return
    await enviarSolicitud(perfil.id, autor.userId,
      t('¡Hola! Me interesa tu plaza: {carrera} ({categoria}, {fecha}).', { carrera: plaza.carrera, categoria: plaza.categoria, fecha: fechaCorta(plaza.fecha) }))
    recargar()
  }

  // Pareja guardada en el perfil (solo alguien con quien tienes solicitud aceptada)
  const parejaPerfil = perfil.pareja_id ? candidatosReales.find(c => c.userId === perfil.pareja_id) : null
  const pareja = parejaPerfil ? { ...parejaPerfil, mutua: parejaPerfil.parejaId === perfil.id } : null

  const elegirPareja = async (persona) => {
    if (!await confirmar({ texto: t('¿Elegir a {nombre} como tu pareja de Doubles?', { nombre: persona.nombre }), aceptar: t('Elegir') })) return
    const { data, error } = await supabase.from('profiles').update({ pareja_id: persona.userId }).eq('id', perfil.id).select().single()
    if (error) { avisar(t('No se ha podido guardar la pareja. Inténtalo de nuevo.'), 'error'); return }
    setPerfil(data)
    setChatActivo(null)
    setSubPantalla('buscar')
    setPantalla('inicio')
  }

  const dejarPareja = async () => {
    if (!await confirmar({ texto: t('¿Dejar de tener pareja asignada?'), aceptar: t('Quitar'), peligro: true })) return
    const { data, error } = await supabase.from('profiles').update({ pareja_id: null }).eq('id', perfil.id).select().single()
    if (!error) setPerfil(data)
  }

  const TABS = [['inicio', 'Inicio', House], ['entrenos', 'Entrenos', Activity], ['parejas', 'Parejas', Users], ['rankings', 'Ranking', Trophy], ['perfil', 'Perfil', User]]
  const irA = (p) => { setPantalla(p); if (p === 'parejas') { setSubPantalla('buscar'); setPerfilAbierto(null); recargarBuscan() } }

  return (
    <div className="app">
      <div className="phone">
        <div className="notch"></div>
        <CapaAvisos />
        {pantalla === 'inicio' && <Inicio pareja={pareja} yo={yo} perfil={perfil} ranking={ranking} dejarPareja={dejarPareja} buscarPareja={()=>irA('parejas')} empezar={empezar} />}
        {pantalla === 'entrenos' && <Entrenos yoId={perfil.id} />}
        {pantalla === 'parejas' && (
          <Parejas
            subPantalla={subPantalla}
            setSubPantalla={setSubPantalla}
            indice={indice}
            filtros={filtros}
            setFiltros={setFiltros}
            perfilAbierto={perfilAbierto}
            trasBloquear={async()=>{ await recargarOcultos(); setChatActivo(null); setPerfilAbierto(null); recargar() }}
            plazas={listaPlazas}
            recargarPlazas={recargarPlazas}
            candidatos={candidatos}
            carrerasPareja={carrerasPareja}
            yo={yo}
            recibidasReales={recibidasReales}
            conversaciones={conversaciones}
            ultimos={ultimos}
            estadoCon={estadoCon}
            solicitar={solicitar}
            responder={responder}
            contactarPlaza={contactarPlaza}
            setPerfilAbierto={setPerfilAbierto}
            setIndice={setIndice}
            chatActivo={chatActivo}
            setChatActivo={setChatActivo}
            elegirPareja={elegirPareja}
            pareja={pareja}
          />
        )}
        {pantalla === 'rankings' && <Rankings perfil={perfil} ranking={ranking} irAPerfil={() => irA('perfil')} />}
        {pantalla === 'perfil' && <Perfil perfil={perfil} setPerfil={setPerfil} abrirPerfil={(p) => { setPantalla('parejas'); setSubPantalla('buscar'); setChatActivo(null); setPerfilAbierto(aCandidato(p)) }} />}
        <nav className="tab-bar">
          {TABS.map(([id, nombre, Icono]) => (
            <button key={id} className={pantalla === id ? 'active' : ''} onClick={() => irA(id)}>
              <Icono size={22} strokeWidth={1.75} />
              <span>{t(nombre)}</span>
              {id === 'parejas' && recibidasReales.length > 0 && <span className="notif tab-notif">{recibidasReales.length}</span>}
            </button>
          ))}
        </nav>
      </div>
    </div>
  )
}

export function Perfil({ perfil, setPerfil, abrirPerfil }) {
  const [modo, setModo] = useState(null)
  const [sugerida, setSugerida] = useState(null)
  if (modo === 'editar') {
    return <FormPerfil userId={perfil.id} perfil={perfil} onGuardado={(p)=>{setPerfil(p);setModo(null)}} onCancelar={()=>setModo(null)} />
  }
  if (modo === 'carrera') return <AnadirCarrera perfil={perfil} setPerfil={setPerfil} sugerida={sugerida} cerrar={()=>{setModo(null);setSugerida(null)}} />
  if (modo === 'proxima') return <NuevaProxima yoId={perfil.id} cerrar={()=>setModo(null)} guardado={()=>setModo(null)} />
  if (modo === 'ajustes') return <Ajustes perfil={perfil} setPerfil={setPerfil} volver={()=>setModo(null)} editarPerfil={()=>setModo('editar')} />
  return <PerfilVista perfil={perfil} esPropio yoId={perfil.id} onAbrirPerfil={abrirPerfil} onEditar={()=>setModo('editar')} onAnadirCarrera={(p)=>{setSugerida(p?.carrera ? p : null);setModo('carrera')}} onAnadirProxima={()=>setModo('proxima')} onAjustes={()=>setModo('ajustes')} onCambio={async()=>{ const { data } = await supabase.from('profiles').select('*').eq('id', perfil.id).single(); if (data) setPerfil(data) }} />
}
