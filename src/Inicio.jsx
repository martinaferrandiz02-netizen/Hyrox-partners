// Pairx · pantalla de inicio
import { BadgeCheck, Check, Search } from 'lucide-react'
import { hoyISO, useProximas } from './datosCarreras'
import { PrimerosPasos, TarjetaProxima } from './Empezar'
import { Avatar } from './Avatar'
import { nombreCiudad } from './ciudades'
import { nombreGrupo, pos, tiempoSeg, verTiempo } from './ranking'
import { t } from './i18n'

const saludoHora = () => { const h = new Date().getHours(); return h < 14 ? t('Buenos días') : h < 21 ? t('Buenas tardes') : t('Buenas noches') }

export function Inicio({ pareja, yo, perfil, ranking, dejarPareja, buscarPareja, empezar }) {
  const tParejaSeg = pareja?.verificado ? tiempoSeg(pareja.mejorTiempo) : null
  const { proximas } = useProximas(perfil.id)
  const proxima = proximas.find(p => p.fecha >= hoyISO())
  return (
    <div className="screen">
      <div className="saludo">
        <div className="eyebrow">{saludoHora()}</div>
        <div className="display">{yo.nombre.split(' ')[0]}</div>
      </div>

      {ranking.miSeg ? <>
        <div className="section-label">{t('Tu mejor tiempo')}</div>
        <div className="kpi">
          <div className="kpi-valor tiempo">{verTiempo(ranking.miSeg)}</div>
          <div className="kpi-etiqueta"><span className="verificado"><BadgeCheck size={16} /> {t('Verificado')} · {nombreGrupo(ranking.miGrupo)}</span></div>
        </div>
        <div className="stats">
          <div><strong>{pos(ranking.posGrupo)}</strong><span>{t('Tu división')}</span></div>
          <div><strong>{pos(ranking.posCiudad)}</strong><span>{nombreCiudad(perfil.ciudad)}</span></div>
          {ranking.topPct
            ? <div><strong className="acento">{`${ranking.topPct}%`}</strong><span>{t('Top')}</span></div>
            : <div><strong>{ranking.totalGrupo}</strong><span>{t('Atletas')}</span></div>}
        </div>
        {proxima && <TarjetaProxima p={proxima} />}
      </> : <>
        {proxima && <TarjetaProxima p={proxima} />}
        <PrimerosPasos tieneProxima={Boolean(proxima)} tienePareja={Boolean(pareja)}
          onProxima={() => empezar('proxima')} onCertificado={() => empezar('carrera')} onPareja={buscarPareja} />
      </>}

      <div className="section-label">{t('Tu pareja de Doubles')}</div>
      <div className="lista">
        <div className="fila">
          <Avatar p={{ ...yo, fotoUrl: perfil.foto_url }} />
          <div className="fila-cuerpo">
            <div className="fila-titulo">{yo.nombre}</div>
            <div className="fila-sub">{t('Tú')}</div>
          </div>
          {ranking.miSeg && <div className="fila-valor">{verTiempo(ranking.miSeg)}</div>}
        </div>
        {pareja ? (
          <div className="fila">
            <Avatar p={pareja} />
            <div className="fila-cuerpo">
              <div className="fila-titulo">{pareja.nombre}</div>
              <div className="fila-sub">{pareja.mutua ? <><Check size={14} /> {t('Pareja confirmada')}</> : t('Esperando a que {nombre} te elija', { nombre: pareja.nombre.split(' ')[0] })}</div>
            </div>
            {tParejaSeg && <div className="fila-valor">{verTiempo(tParejaSeg)}</div>}
          </div>
        ) : (
          <div className="pareja-vacia">{t('Aún no tienes pareja. Búscala en')} <strong>{t('Parejas')}</strong> {t('y elígela desde el chat.')}</div>
        )}
      </div>
      {pareja
        ? <button className="link-btn apagado mt-18" onClick={dejarPareja}>{t('Cambiar de pareja')}</button>
        : <button className="btn-match btn-block mt-18" onClick={buscarPareja}><Search size={18} /> {t('Buscar pareja')}</button>}
    </div>
  )
}
