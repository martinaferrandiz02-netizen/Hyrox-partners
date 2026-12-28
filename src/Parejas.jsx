// Pairx · buscar pareja, solicitudes, chats y plazas
import { useState } from 'react'
import { ArrowUpRight, Check, ChevronLeft, ChevronRight, Flag, Inbox, MapPin, MessageCircle, Plus, Search, SlidersHorizontal, Ticket, X } from 'lucide-react'
import { fechasCarrera, hoyISO, nombreCarrera } from './datosCarreras'
import { Avatar } from './Avatar'
import { EtiquetaNivel } from './EtiquetaNivel'
import { ChatReal } from './ChatReal'
import { PerfilVista } from './PerfilVista'
import { MenuUsuario } from './MenuUsuario'
import { fechaCorta, publicarPlaza, retirarPlaza } from './plazas'
import { horaCorta } from './social'
import { confirmar } from './avisos'
import { aCandidato, FILTROS_INICIALES } from './datosParejas'
import { t, tn } from './i18n'

function Vacio({ icono: Icono, titulo, children }) {
  return (
    <div className="empty-state">
      <Icono size={36} strokeWidth={1.5} />
      <div className="empty-titulo">{titulo}</div>
      <div>{children}</div>
    </div>
  )
}

export function Parejas({ subPantalla, setSubPantalla, indice, setIndice, filtros, setFiltros, perfilAbierto, setPerfilAbierto, plazas, recargarPlazas, contactarPlaza, candidatos, yo, recibidasReales, conversaciones, ultimos, estadoCon, solicitar, responder, chatActivo, setChatActivo, elegirPareja , trasBloquear, carrerasPareja = []}) {
  if (chatActivo?.userId) {
    return <ChatReal yo={yo} otro={chatActivo} trasBloquear={trasBloquear} volver={()=>setChatActivo(null)} elegirPareja={elegirPareja} abrirPerfil={()=>{setPerfilAbierto(chatActivo);setChatActivo(null)}} />
  }
  if (perfilAbierto) {
    const rel = perfilAbierto.userId ? estadoCon(perfilAbierto.userId) : null
    return <PerfilOtro key={perfilAbierto.userId} persona={perfilAbierto} relacion={rel} yoId={yo.id} trasBloquear={trasBloquear} volver={()=>setPerfilAbierto(null)} abrirOtro={(p)=>setPerfilAbierto(aCandidato(p))}
      chatear={()=>{setChatActivo(perfilAbierto);setPerfilAbierto(null)}}
      solicitar={()=>solicitar(perfilAbierto)} />
  }
  const ciudades = [...new Set(candidatos.map(c => c.ciudad))]
  const q = filtros.texto.trim().toLowerCase()
  const lista = candidatos.filter(c =>
    (!q || c.nombre.toLowerCase().includes(q) || c.club.toLowerCase().includes(q)) &&
    (filtros.compitio === 'Todos' || (filtros.compitio === 'Ya ha competido') === c.compitio) &&
    (filtros.ciudad === 'Todas' || c.ciudad === filtros.ciudad) &&
    (filtros.categoria === 'Todas' || c.categoria === filtros.categoria) &&
    (filtros.sexo === 'Todos' || c.sexo === filtros.sexo) &&
    (filtros.carrera === 'Todas' || c.buscaPara.some(b => b.clave === filtros.carrera))
  )
  const candidato = lista[indice]
  // La carrera que enseñamos en la tarjeta: la del filtro, una a la que también vas tú, o la más próxima
  const buscaEn = candidato && (candidato.buscaPara.find(b => b.clave === filtros.carrera) || candidato.buscaPara.find(b => b.mia) || candidato.buscaPara[0])
  const cambiarFiltro = (campo, valor) => { setFiltros(f => ({ ...f, [campo]: valor })); setIndice(0) }
  const pestanas = [['buscar', 'Buscar', 0], ['solicitudes', 'Solicitudes', recibidasReales.length], ['chats', 'Chats', 0], ['plazas', 'Plazas', 0]]
  return (
    <div className="screen">
      <div className="screen-title">{t('Parejas')}</div>
      <div className="parejas-tabs">
        {pestanas.map(([id, nombre, n]) => (
          <button key={id} className={subPantalla === id ? 'active' : ''} onClick={() => setSubPantalla(id)}>
            {t(nombre)}{n > 0 && <span className="notif">{n}</span>}
          </button>
        ))}
      </div>

      {subPantalla === 'buscar' && (
        <div>
          <Buscador filtros={filtros} cambiarFiltro={cambiarFiltro} ciudades={ciudades} total={lista.length} limpiar={()=>{setFiltros(FILTROS_INICIALES);setIndice(0)}} />
          {carrerasPareja.length > 0 && <CarrerasPareja carreras={carrerasPareja} elegida={filtros.carrera} elegir={(c)=>cambiarFiltro('carrera', filtros.carrera === c ? 'Todas' : c)} />}
          {candidato ? (
            <div className="atleta">
              <div className="atleta-tocable" onClick={()=>setPerfilAbierto(candidato)}>
                <div className="atleta-cabecera">
                  <Avatar p={candidato} />
                  <div className="min-w-0">
                    <div className="atleta-nombre">{candidato.nombre}</div>
                    <div className="atleta-meta"><MapPin size={14} /> {[candidato.ciudad, candidato.club !== 'Sin club' && candidato.club].filter(Boolean).join(' · ')}</div>
                  </div>
                </div>
                {buscaEn && (
                  <div className="busca-en">
                    <Flag size={15} />
                    <span>{t('Busca pareja para')} <strong>{nombreCarrera(buscaEn)}</strong> · {fechasCarrera(buscaEn)}{buscaEn.mia && <em> · {t('Tú también vas')}</em>}</span>
                  </div>
                )}
                <div className="stats">
                  {candidato.verificado && candidato.mejorTiempo
                    ? <div><strong className="acento">{candidato.mejorTiempo}</strong><span>{t('Mejor tiempo')}</span></div>
                    : <div><strong className="texto">{t('Por verificar')}</strong><span>{t('Mejor tiempo')}</span></div>}
                  {candidato.division
                    ? <div><strong>{t(candidato.division)}</strong><span>{t('División')}</span></div>
                    : <div><strong className="texto">{candidato.compitio ? t('Ya ha competido') : t('Debutante')}</strong><span>{t('Experiencia')}</span></div>}
                  <div><strong>{candidato.categoria}</strong><span>{t('Categoría')}</span></div>
                </div>
                <div className="atleta-tags">
                  <span className="tag">{t(candidato.sexo)}</span>
                  {candidato.division && <span className="tag">{t(candidato.division)}</span>}
                  <EtiquetaNivel verificado={candidato.verificado} compitio={candidato.compitio} />
                </div>
                <div className="ver-perfil">{t('Ver perfil y vídeos')} <ChevronRight size={20} /></div>
              </div>
              <div className="swipe-actions">
                <button className="btn-pass" onClick={()=>setIndice(i=>Math.min(i+1,lista.length))}><X size={18} /> {t('Pasar')}</button>
                {estadoCon(candidato.userId)
                  ? <button className="btn-match" disabled>{estadoCon(candidato.userId).estado === 'aceptada' ? t('Ya conectados') : t('Solicitud enviada')}</button>
                  : <button className="btn-match" onClick={async()=>{ if (await solicitar(candidato, buscaEn)) setIndice(i=>Math.min(i+1,lista.length)) }}>{t('Solicitar')}</button>}
              </div>
              <div className="contador">{t('{a} de {b}', { a: indice + 1, b: lista.length })}</div>
            </div>
          ) : (
            <Vacio icono={Search} titulo={t('No hay más atletas')}>
              {t('Prueba con otros filtros. Cuantos más atletas se registren, más opciones tendrás.')}
              {lista.length > 0 && <div className="mt-16"><button className="btn-secondary" onClick={()=>setIndice(0)}>{t('Volver a empezar')}</button></div>}
            </Vacio>
          )}
        </div>
      )}

      {subPantalla === 'solicitudes' && (
        recibidasReales.length === 0
          ? <Vacio icono={Inbox} titulo={t('Sin solicitudes')}>{t('Cuando alguien quiera ser tu pareja, aparecerá aquí.')}</Vacio>
          : <div className="lista">
              {recibidasReales.map(s => {
                const p = aCandidato(s.otro)
                return (
                  <div className="solicitud" key={'r'+s.id}>
                    <div className="fila tocable" onClick={()=>setPerfilAbierto(p)}>
                      <Avatar p={p} />
                      <div className="fila-cuerpo">
                        <div className="fila-titulo">{p.nombre}</div>
                        <div className="fila-sub"><MapPin size={13} /> {p.ciudad}{p.verificado && p.mejorTiempo ? ` · ${p.mejorTiempo}` : ''}</div>
                      </div>
                      <div className="fila-meta">{horaCorta(s.created_at)}</div>
                      <ChevronRight size={18} className="fila-chevron" />
                    </div>
                    {s.mensaje && <div className="cita">{s.mensaje}</div>}
                    <div className="match-actions">
                      <button className="btn-pass btn-sm" onClick={()=>responder(s,'rechazada')}>{t('Rechazar')}</button>
                      <button className="btn-match btn-sm" onClick={()=>responder(s,'aceptada')}>{t('Aceptar')}</button>
                    </div>
                  </div>
                )
              })}
            </div>
      )}

      {subPantalla === 'plazas' && <Plazas plazas={plazas} recargar={recargarPlazas} contactar={contactarPlaza} estadoCon={estadoCon} yo={yo} />}

      {subPantalla === 'chats' && (
        conversaciones.length === 0
          ? <Vacio icono={MessageCircle} titulo={t('Sin conversaciones')}>{t('Acepta una solicitud para empezar a chatear.')}</Vacio>
          : <div className="lista">
              {conversaciones.map(c => {
                const u = ultimos[c.userId]
                return (
                  <button className="fila" key={'c'+c.userId} onClick={()=>setChatActivo(c)}>
                    <Avatar p={c} />
                    <div className="fila-cuerpo">
                      <div className="fila-titulo">{c.nombre}</div>
                      <div className="fila-sub">{u ? `${u.de === yo.id ? `${t('Tú')}: ` : ''}${u.texto}` : t('Escribe el primer mensaje')}</div>
                    </div>
                    <div className="fila-meta">{u ? horaCorta(u.created_at) : ''}</div>
                  </button>
                )
              })}
            </div>
      )}
    </div>
  )
}

function Buscador({ filtros, cambiarFiltro, ciudades, total, limpiar }) {
  const [abierto, setAbierto] = useState(false)
  const activos = ['compitio','ciudad','categoria','sexo'].filter(k => filtros[k] !== FILTROS_INICIALES[k]).length
  return (
    <div className="buscador">
      <div className="buscador-row">
        <label className="campo-busqueda">
          <Search size={18} />
          <input className="buscador-input" value={filtros.texto} onChange={e=>cambiarFiltro('texto',e.target.value)} placeholder={t('Nombre o club')} />
        </label>
        <button className={activos || abierto ? 'filtro-btn active' : 'filtro-btn'} onClick={()=>setAbierto(a=>!a)} aria-label={t('Filtros')}>
          <SlidersHorizontal size={20} />
          {activos > 0 && <span className="notif">{activos}</span>}
        </button>
      </div>
      {abierto && (
        <div className="filtros-panel">
          <Grupo filtros={filtros} cambiarFiltro={cambiarFiltro} campo="compitio" titulo={t('Experiencia')} opciones={['Todos','Ya ha competido','Aún no ha competido']} />
          <Grupo filtros={filtros} cambiarFiltro={cambiarFiltro} campo="ciudad" titulo={t('Ciudad')} opciones={['Todas', ...ciudades]} />
          <Grupo filtros={filtros} cambiarFiltro={cambiarFiltro} campo="categoria" titulo={t('Categoría')} opciones={['Todas','Open','Pro']} />
          <Grupo filtros={filtros} cambiarFiltro={cambiarFiltro} campo="sexo" titulo={t('Sexo')} opciones={['Todos','Mujer','Hombre']} />
          <div className="filtros-footer">
            <span>{tn(total, '{n} atleta', '{n} atletas')}</span>
            <button className="link-btn" onClick={limpiar}>{t('Limpiar')}</button>
          </div>
        </div>
      )}
    </div>
  )
}

// Fila de carreras con gente buscando pareja: pulsas una y solo ves a quienes buscan para esa carrera
function CarrerasPareja({ carreras, elegida, elegir }) {
  return (
    <div className="carreras-pareja">
      <div className="filtro-titulo">{t('Buscan pareja para')}</div>
      <div className="carreras-pareja-fila">
        {carreras.map(c => (
          <button key={c.clave} className={elegida === c.clave ? 'cp-chip active' : 'cp-chip'} onClick={() => elegir(c.clave)}>
            <span className="cp-nombre">{nombreCarrera(c.nombre)}{c.mia && <Check size={12} strokeWidth={3} />}</span>
            <span className="cp-meta">{c.fechas} · {tn(c.n, '{n} atleta', '{n} atletas')}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

function Grupo({ filtros, cambiarFiltro, campo, titulo, opciones }) {
  return (
    <div className="filtro-grupo">
      <div className="filtro-titulo">{titulo}</div>
      <div className="chips">
        {opciones.map(o => (
          <button key={o} className={filtros[campo]===o?'chip active':'chip'} onClick={()=>cambiarFiltro(campo,o)}>{t(o)}</button>
        ))}
      </div>
    </div>
  )
}

function PerfilOtro({ persona, relacion, yoId, trasBloquear, volver, solicitar, chatear, abrirOtro }) {
  const boton = relacion?.estado === 'aceptada'
    ? <button className="btn-match" onClick={chatear}><MessageCircle size={18} /> {t('Abrir chat')}</button>
    : relacion
      ? <button className="btn-match" disabled>{relacion.enviada ? (relacion.estado === 'rechazada' ? t('Solicitud no aceptada') : t('Solicitud enviada')) : t('Solicitud recibida')}</button>
      : <button className="btn-match" onClick={solicitar}>{t('Solicitar como pareja')}</button>
  return (
    <div className="columna-flex">
      <div className="pv-barra">
        <button className="icon-btn" onClick={volver} aria-label={t('Volver')}><ChevronLeft size={22} /></button>
        <MenuUsuario yoId={yoId} persona={persona} contexto="perfil" onBloqueado={trasBloquear} />
      </div>
      <PerfilVista perfil={persona.raw} color={persona.color} yoId={yoId} acciones={boton} onAbrirPerfil={abrirOtro} />
    </div>
  )
}

const CATEGORIAS_PLAZA = ['Doubles Open','Doubles Pro','Individual Open','Individual Pro','Relay']
const PLAZA_VACIA = { tipo:'Busco sustituto', carrera:'', fecha:'', categoria:'Doubles Open', flex:true, nota:'' }

function Plazas({ plazas, recargar, contactar, estadoCon, yo }) {
  const [form, setForm] = useState(null)
  const [filtro, setFiltro] = useState('Todas')
  const [error, setError] = useState('')
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const publicar = async () => {
    if (!form.carrera.trim() || !form.fecha) return
    const err = await publicarPlaza(yo.id, form)
    if (err) { setError(t('No se ha podido publicar. Revisa los datos e inténtalo de nuevo.')); return }
    setError(''); setForm(null); recargar()
  }
  const retirar = async (p) => {
    if (!await confirmar({ texto: t('¿Retirar esta plaza?'), aceptar: t('Retirar'), peligro: true })) return
    if (await retirarPlaza(p.id)) recargar()
  }
  const botonContacto = (p) => {
    const rel = estadoCon(p.autor.userId)
    if (rel?.estado === 'aceptada') return <button className="btn-match btn-sm" onClick={()=>contactar(p)}>{t('Abrir chat')}</button>
    if (rel) return <button className="btn-match btn-sm" disabled>{rel.enviada ? t('Enviado') : t('Ver solicitudes')}</button>
    return <button className="btn-match btn-sm" onClick={()=>contactar(p)}>{t('Contactar')}</button>
  }
  const lista = plazas.filter(p => filtro === 'Todas' || p.tipo === filtro)
  return (
    <div>
      {form ? (
        <div className="form-bloque">
          <div className="chips">
            {['Busco sustituto','Cedo mi plaza'].map(o => (
              <button key={o} className={form.tipo===o?'chip active':'chip'} onClick={()=>set('tipo',o)}>{t(o)}</button>
            ))}
          </div>
          <input value={form.carrera} onChange={e=>set('carrera',e.target.value)} placeholder={t('Carrera (ej. Madrid · Doubles)')} />
          <div className="upload-row">
            <input type="date" value={form.fecha} min={hoyISO()} onChange={e=>set('fecha',e.target.value)} />
            <select value={form.categoria} onChange={e=>set('categoria',e.target.value)}>
              {CATEGORIAS_PLAZA.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <select value={form.flex?'si':'no'} onChange={e=>set('flex',e.target.value==='si')}>
            <option value="si">{t('Con Flex (cambio de nombre)')}</option>
            <option value="no">{t('Sin Flex')}</option>
          </select>
          <input value={form.nota} onChange={e=>set('nota',e.target.value)} placeholder={t('Detalles (ritmo, motivo…)')} />
          {error && <div className="upload-status">{error}</div>}
          <div className="match-actions">
            <button className="btn-secondary" onClick={()=>setForm(null)}>{t('Cancelar')}</button>
            <button className="btn-primary" disabled={!form.carrera.trim() || !form.fecha} onClick={publicar}>{t('Publicar')}</button>
          </div>
        </div>
      ) : (
        <button className="btn-match btn-block" onClick={()=>setForm(PLAZA_VACIA)}><Plus size={18} /> {t('Publicar plaza')}</button>
      )}
      <a className="plazas-link" href="https://hyrox.es/faqs/" target="_blank" rel="noopener noreferrer">{t('Cómo cambiar el nombre de tu entrada')} <ArrowUpRight size={18} /></a>
      <div className="chips chips-plazas">
        {['Todas','Busco sustituto','Cedo mi plaza'].map(o => (
          <button key={o} className={filtro===o?'chip active':'chip'} onClick={()=>setFiltro(o)}>{t(o)}</button>
        ))}
      </div>
      {lista.length === 0 && <Vacio icono={Ticket} titulo={t('Sin plazas')}>{t('No hay plazas publicadas ahora mismo.')}</Vacio>}
      {lista.map(p => (
        <div className="plaza" key={p.id}>
          <div className="plaza-top">
            <span className={p.tipo==='Busco sustituto'?'tag acento':'tag'}>{t(p.tipo)}</span>
            <span className={p.flex?'tag ok':'tag no'}>{p.flex?t('Con Flex'):t('Sin Flex')}</span>
          </div>
          <div className="plaza-titulo">{p.carrera}</div>
          <div className="plaza-sub">{fechaCorta(p.fecha)} · {p.categoria}</div>
          {p.nota && <div className="plaza-nota">{p.nota}</div>}
          <div className="plaza-bottom">
            <div className="plaza-autor">
              <Avatar p={p.autor} />
              <span>{p.autor.nombre}</span>
            </div>
            {p.user_id === yo.id
              ? <button className="link-btn apagado" onClick={()=>retirar(p)}>{t('Retirar')}</button>
              : botonContacto(p)}
          </div>
        </div>
      ))}
    </div>
  )
}
