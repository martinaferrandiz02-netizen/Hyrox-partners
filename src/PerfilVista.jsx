import { useEffect, useState } from 'react'
import { EtiquetaNivel } from './EtiquetaNivel'
import { ArrowUpRight, CalendarPlus, Check, ChevronRight, CircleX, Globe, Hourglass, Lock, MapPin, Plus, Settings, Upload, UserCheck, UserPlus, Users } from 'lucide-react'
import { Avatar } from './Avatar'
import { supabase } from './supabase'
import { nombreCiudad } from './ciudades'
import { borrarResultado, ESTACIONES, mejoresMarcas, useResultados } from './resultados'
import { MisVideos, VideosDe } from './Videos'
import { EntrenoFila } from './Entrenos'
import { listaSeguimientos, mejoresDeEntrenos, useContadores, useEntrenos, useSeguir } from './datosEntrenos'
import { Volver } from './Volver'
import { ProximaFila } from './Carreras'
import { cambiarVisibilidadCarrera, hoyISO, nombreCarrera, textoFaltan, useProximas } from './datosCarreras'
import { aSegundos, formatoParcial } from './certificado'
import { avisar, confirmar } from './avisos'
import { Esqueleto } from './Esqueleto'
import { locale, t } from './i18n'

const iniciales = (n) => n.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0].toUpperCase()).join('')
const fechaCarrera = (f) => f ? new Date(f + 'T12:00:00').toLocaleDateString(locale(), { month: 'short', year: 'numeric' }) : null

function EstadoCarrera({ r, esPropio }) {
  if (r.estado === 'verificado') return <span className="pv-estado ok"><Check size={14} strokeWidth={2.5} /> {t('Verificado')}</span>
  if (r.estado === 'pendiente') return <span className="pv-estado"><Hourglass size={14} /> {t('Pendiente de revisión')}</span>
  return <span className="pv-estado error"><CircleX size={14} /> {t('No válido')}{esPropio && r.motivo ? ` · ${r.motivo}` : ''}</span>
}

// Perfil tipo red social: el mismo diseño para el tuyo y para el de los demás
// Lista de seguidores / seguidos: cada persona lleva a su perfil
function ListaSeguimientos({ perfil, tipo, volver, onAbrirPerfil, yoId }) {
  const [personas, setPersonas] = useState(null)
  useEffect(() => { listaSeguimientos(perfil.id, tipo).then(setPersonas) }, [perfil.id, tipo])
  const nombre = perfil.nombre.split(' ')[0]
  return (
    <div className="screen">
      <Volver onClick={volver} />
      <div className="screen-title">{tipo === 'seguidores' ? t('Seguidores') : t('Siguiendo')}</div>
      <div className="screen-sub">{tipo === 'seguidores'
        ? (perfil.id === yoId ? t('Atletas que te siguen') : t('Atletas que siguen a {nombre}', { nombre }))
        : (perfil.id === yoId ? t('Atletas a los que sigues') : t('Atletas a los que sigue {nombre}', { nombre }))}</div>
      {personas === null && <Esqueleto filas={4} avatar />}
      {personas?.length === 0 && (
        <div className="empty-state"><Users size={36} strokeWidth={1.5} /><div>{tipo === 'seguidores' ? t('Todavía no tiene seguidores.') : t('Todavía no sigue a nadie.')}</div></div>
      )}
      {personas?.length > 0 && (
        <div className="lista">
          {personas.map(p => {
            const verif = p.certificado_estado === 'verificado' && p.mejor_tiempo
            const propio = p.id === yoId
            return (
              <button key={p.id} className="fila" disabled={propio} onClick={() => onAbrirPerfil?.(p)}>
                <Avatar p={{ fotoUrl: p.foto_url, iniciales: iniciales(p.nombre), color: 'dark' }} />
                <div className="fila-cuerpo">
                  <div className="fila-titulo">{p.nombre}{propio ? ` (${t('tú')})` : ''}</div>
                  <div className="fila-sub"><MapPin size={13} /> {[nombreCiudad(p.ciudad), p.club].filter(Boolean).join(' · ')}</div>
                </div>
                {verif && <div className="fila-valor">{p.mejor_tiempo}</div>}
                {!propio && <ChevronRight size={18} className="fila-chevron" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

// El certificado es privado: solo su dueño (y la administración) recibe un enlace temporal para abrirlo
function useEnlacesCertificado(resultados) {
  const [enlaces, setEnlaces] = useState({})
  const clave = resultados.map(r => r.id).join(',')
  useEffect(() => {
    const conArchivo = resultados.filter(r => r.certificado_ruta)
    if (!conArchivo.length) return
    let vivo = true
    const demo = conArchivo.filter(r => r.certificado_ruta.startsWith('demo/'))   // certificado de ejemplo de la cuenta de prueba
    const reales = conArchivo.filter(r => !r.certificado_ruta.startsWith('demo/'))
    const base = Object.fromEntries(demo.map(r => [r.id, r.certificado_url]))
    if (!reales.length) { const t = setTimeout(() => vivo && setEnlaces(base), 0); return () => { vivo = false; clearTimeout(t) } }
    supabase.storage.from('certificados').createSignedUrls(reales.map(r => r.certificado_ruta), 3600).then(({ data }) => {
      if (!vivo) return
      const porRuta = Object.fromEntries((data || []).filter(d => d.signedUrl).map(d => [d.path, d.signedUrl]))
      setEnlaces({ ...base, ...Object.fromEntries(reales.filter(r => porRuta[r.certificado_ruta]).map(r => [r.id, porRuta[r.certificado_ruta]])) })
    })
    return () => { vivo = false }
  }, [clave]) // eslint-disable-line react-hooks/exhaustive-deps
  return enlaces
}

export function PerfilVista({ perfil, esPropio, verCertificados = false, yoId, color = 'yellow', acciones, onEditar, onAnadirCarrera, onAnadirProxima, onAjustes, onCambio, onAbrirPerfil }) {
  const [lista, setLista] = useState(null)
  const contadores = useContadores(perfil.id, esPropio)
  const { resultados, cargando, recargar } = useResultados(perfil.id)
  const { entrenos, recargar: recargarEntrenos } = useEntrenos(perfil.id)
  const seguir = useSeguir(yoId || perfil.id, perfil.id)
  const [siguiendoOcupado, setSiguiendoOcupado] = useState(false)
  const [borrando, setBorrando] = useState(null)

  const borrar = async (r) => {
    if (!await confirmar({ texto: t('¿Borrar esta carrera?'), aceptar: t('Borrar'), peligro: true })) return
    setBorrando(r.id)
    const ok = await borrarResultado(r)
    setBorrando(null)
    if (!ok) { avisar(t('No se ha podido borrar la carrera. Inténtalo de nuevo.'), 'error'); return }
    await recargar()
    onCambio?.()
  }
  const [pestana, setPestana] = useState('marcas')
  const verificadas = resultados.filter(r => r.estado === 'verificado')
  const visibles = esPropio ? resultados : verificadas
  const { proximas, recargar: recargarProximas } = useProximas(perfil.id)
  const proximasVisibles = esPropio ? proximas : proximas.filter(p => p.fecha >= new Date().toISOString().slice(0, 10))
  const mejorId = verificadas.length ? verificadas.reduce((m, r) => (aSegundos(r.tiempo) < aSegundos(m.tiempo) ? r : m)).id : null
  const marcas = mejoresMarcas(resultados)
  const marcasEntreno = mejoresDeEntrenos(entrenos)
  const hayEntreno = ESTACIONES.some(e => !marcas[e] && marcasEntreno[e]) || (!marcas.Running && marcasEntreno.Running)
  const botonSeguir = !esPropio && yoId && (
    <button className={`btn-match btn-seguir ${seguir.leSigo ? 'siguiendo' : ''}`} disabled={siguiendoOcupado}
      onClick={async () => { setSiguiendoOcupado(true); await seguir.alternar(); setSiguiendoOcupado(false) }}>
      {seguir.leSigo ? <><UserCheck size={18} /> {seguir.meSigue ? t('Amigos') : t('Siguiendo')}</> : <><UserPlus size={18} /> {seguir.meSigue ? t('Seguir también') : t('Seguir')}</>}
    </button>
  )
  const verificado = perfil.certificado_estado === 'verificado'
  const proximaVista = proximas.find(p => p.fecha >= hoyISO())
  const enlaces = useEnlacesCertificado(esPropio || verCertificados ? visibles : [])
  const anadir = <button className="link-btn" onClick={onAnadirCarrera}><Plus size={16} /> {t('Añadir carrera')}</button>

  if (lista) return <ListaSeguimientos perfil={perfil} tipo={lista} yoId={yoId || (esPropio ? perfil.id : null)} volver={() => setLista(null)} onAbrirPerfil={onAbrirPerfil} />

  return (
    <div className="screen pv">
      {esPropio && (
        <div className="pv-hero-top">
          <button className="pv-ajustes" onClick={onAjustes} aria-label={t('Ajustes')}><Settings size={20} /></button>
        </div>
      )}

      {/* Cabecera */}
      <div className="pv-hero">
        <div className={`pv-avatar ${verificado ? 'verificado' : ''}`}>
          <Avatar p={{ fotoUrl: perfil.foto_url, color, iniciales: iniciales(perfil.nombre) }} />
          {verificado && <span className="pv-check"><Check size={14} strokeWidth={3} /></span>}
        </div>
        <div style={{ minWidth: 0 }}>
          <div className="pv-nombre">{perfil.nombre}</div>
          <div className="pv-sub"><MapPin size={14} /> {nombreCiudad(perfil.ciudad)}{perfil.club ? ` · ${perfil.club}` : ''}</div>
          <div className="pv-seguir">
            <button onClick={() => setLista('seguidores')}>{esPropio && contadores.seguidores !== null && <strong>{contadores.seguidores} </strong>}{contadores.seguidores === 1 && esPropio ? t('Seguidor') : t('Seguidores')}</button>
            <span>·</span>
            <button onClick={() => setLista('siguiendo')}>{esPropio && contadores.siguiendo !== null && <strong>{contadores.siguiendo} </strong>}{t('Siguiendo')}</button>
          </div>
        </div>
      </div>
      <div className="pv-chips">
        <span className="tag">{t(perfil.sexo)}</span>
        <span className="tag">{perfil.categoria}</span>
        {perfil.division && <span className="tag">{t(perfil.division)}</span>}
        <EtiquetaNivel verificado={verificado} compitio={perfil.compitio} />
      </div>

      {/* Lo importante, a primera vista */}
      {verificado && perfil.mejor_tiempo ? (
        <div className="stats">
          <div><strong className="acento">{perfil.mejor_tiempo}</strong><span>{t('Mejor tiempo')}</span></div>
          <div><strong>{perfil.division ? t(perfil.division) : perfil.categoria}</strong><span>{perfil.division ? t('División') : t('Categoría')}</span></div>
          <div><strong>{verificadas.length}</strong><span>{verificadas.length === 1 ? t('Carrera') : t('Carreras')}</span></div>
        </div>
      ) : (
        // Sin tiempo verificado: lo que sí hay (próxima carrera, entrenos), sin guiones
        <div className="stats">
          {proximaVista
            ? <div><strong className="texto">{nombreCarrera(proximaVista)}</strong><span>{textoFaltan(proximaVista.fecha)}</span></div>
            : <div><strong className="texto">{perfil.compitio ? t('Ya ha competido') : t('Debutante')}</strong><span>{t('Experiencia')}</span></div>}
          <div><strong>{entrenos.length}</strong><span>{t('Entrenos')}</span></div>
          {esPropio
            ? <div><strong>{verificadas.length}</strong><span>{verificadas.length === 1 ? t('Carrera') : t('Carreras')}</span></div>
            : <div><strong className="texto">{t('Por verificar')}</strong><span>{t('Mejor tiempo')}</span></div>}
        </div>
      )}
      {esPropio && !verificado && (
        <button type="button" className="aviso-verificar" onClick={() => onAnadirCarrera()}>
          <Upload size={20} />
          <span><strong>{t('Verifica tu tiempo')}</strong><span>{t('Sube el certificado de una carrera y tu mejor tiempo aparecerá aquí y en el ranking.')}</span></span>
          <ChevronRight size={18} />
        </button>
      )}

      {esPropio ? (
        <div className="pv-acciones">
          <button className="btn-secondary" onClick={onEditar}>{t('Editar perfil')}</button>
          <button className="btn-match" onClick={onAnadirCarrera}><Plus size={18} /> {t('Carrera')}</button>
        </div>
      ) : (acciones || botonSeguir) && <div className="pv-acciones">{botonSeguir}{acciones}</div>}

      {/* Pestañas */}
      <div className="pv-tabs">
        {[['marcas', 'Marcas'], ['entrenos', 'Entrenos'], ['carreras', 'Carreras'], ['tecnica', 'Técnica']].map(([k, l]) => (
          <button key={k} className={pestana === k ? 'active' : ''} onClick={() => setPestana(k)}>{t(l)}</button>
        ))}
      </div>

      {pestana === 'marcas' && (
        Object.keys(marcas).length === 0 && Object.keys(marcasEntreno).length === 0 ? (
          <div className="pv-vacio">
            {esPropio ? <>{t('Añade una carrera con su certificado, o registra entrenos, y aquí aparecerán tus mejores tiempos en cada ejercicio.')}{anadir}</> : t('Todavía no tiene carreras verificadas ni entrenos visibles.')}
          </div>
        ) : (
          <div className="marcas">
            {ESTACIONES.map((e, i) => {
              const m = marcas[e] || marcasEntreno[e]
              const deEntreno = !marcas[e] && marcasEntreno[e]
              return (
                <div key={e} className={`marca ${m ? '' : 'vacia'} ${deEntreno ? 'entreno-marca' : ''}`}>
                  <span className="marca-num">{String(i + 1).padStart(2, '0')}</span>
                  <span className="marca-nombre">{e}</span>
                  {deEntreno && <span className="marca-origen">{t('Entreno')}</span>}
                  <span className="marca-tiempo">{m ? formatoParcial(m.seg) : '—'}</span>
                </div>
              )
            })}
            {(marcas.Running || marcasEntreno.Running) && (
              <div className={`marca running ${marcas.Running ? '' : 'entreno-marca'}`}>
                <span className="marca-nombre">Running · 8 km</span>
                {!marcas.Running && <span className="marca-origen">{t('Entreno')}</span>}
                <span className="marca-tiempo">{formatoParcial((marcas.Running || marcasEntreno.Running).seg)}</span>
              </div>
            )}
            <div className="pv-nota">{hayEntreno
              ? <>{t('En blanco, tiempos de carreras verificadas. Con la etiqueta')} <span className="marca-origen">{t('Entreno')}</span>, {esPropio ? t('tiempos de entrenamiento apuntados por ti, sin verificar.') : t('tiempos de entrenamiento apuntados por el atleta, sin verificar.')}</>
              : <>{esPropio ? t('Mejores tiempos de tus carreras verificadas.') : t('Mejores tiempos de sus carreras verificadas.')}</>}</div>
          </div>
        )
      )}

      {pestana === 'entrenos' && (
        entrenos.length === 0
          ? <div className="pv-vacio">{esPropio ? t('Aún no has registrado entrenos. Hazlo desde la pestaña Entrenos de abajo.') : t('No tiene entrenos que puedas ver.')}</div>
          : <div className="lista">{entrenos.map(e => <EntrenoFila key={e.id} e={e} propio={esPropio} onCambio={recargarEntrenos} />)}</div>
      )}

      {pestana === 'carreras' && (
        <div>
          {esPropio && (
            <div className="carreras-botones">
              <button className="btn-match btn-sm" onClick={() => onAnadirCarrera?.()}><Upload size={16} /> {t('Sube una carrera')}</button>
              <button className="btn-secondary btn-sm" onClick={onAnadirProxima}><CalendarPlus size={16} /> {t('Próxima carrera')}</button>
            </div>
          )}

          {(esPropio || proximasVisibles.length > 0) && <div className="section-label">{t('Próximas carreras')}</div>}
          {esPropio && proximas.length === 0 && <div className="pareja-vacia" style={{ paddingTop: 0 }}>{t('Apunta las carreras a las que vas a ir: otros atletas lo verán y podrán proponerte hacer pareja.')}</div>}
          {proximasVisibles.length > 0 && (
            <div className="lista">{proximasVisibles.map(p => <ProximaFila key={p.id} p={p} propio={esPropio} onCambio={recargarProximas} onSubirCertificado={onAnadirCarrera} />)}</div>
          )}

          <div className="section-label">{t('Historial')}</div>
          {cargando && <Esqueleto filas={3} />}
          {!cargando && visibles.length === 0 && (
            <div className="pareja-vacia" style={{ paddingTop: 0 }}>{esPropio ? t('Sube el certificado de tus carreras y aquí tendrás tu historial. Tu mejor tiempo aparecerá destacado.') : t('Todavía no tiene carreras verificadas públicas.')}</div>
          )}
          {visibles.map(r => (
            <div key={r.id} className="carrera">
              <div className="carrera-top">
                <div style={{ minWidth: 0 }}>
                  <div className="carrera-nombre">{nombreCarrera(r)}{r.id === mejorId && <span className="tag acento tag-mejor">{t('Mejor')}</span>}</div>
                  <div className="carrera-sub">{[fechaCarrera(r.fecha), t(r.division), r.categoria].filter(Boolean).join(' · ')}</div>
                </div>
                <div>
                  <div className="carrera-tiempo">{r.tiempo}</div>
                </div>
              </div>
              <div className="carrera-pie">
                <EstadoCarrera r={r} esPropio={esPropio} />
                <span className="carrera-acciones">
                  {esPropio && (
                    <button className="vis-toggle" disabled={borrando === r.id} onClick={async () => { if (await cambiarVisibilidadCarrera(r.id, r.visibilidad === 'privado' ? 'publico' : 'privado')) await recargar() }}>
                      {r.visibilidad === 'privado' ? <><Lock size={13} /> {t('Solo yo')}</> : <><Globe size={13} /> {t('Pública')}</>}
                    </button>
                  )}
                  {enlaces[r.id] && <a href={enlaces[r.id]} target="_blank" rel="noopener noreferrer">{t('Certificado')} <ArrowUpRight size={14} /></a>}
                  {esPropio && <button className="video-borrar" disabled={borrando === r.id} onClick={() => borrar(r)}>{borrando === r.id ? t('Borrando…') : t('Borrar')}</button>}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {pestana === 'tecnica' && (esPropio ? <MisVideos userId={perfil.id} /> : <VideosDe userId={perfil.id} nombre={perfil.nombre} />)}
    </div>
  )
}
