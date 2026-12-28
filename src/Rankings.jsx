// Pairx · ranking (tiempos, no puntos) y ranking de clubs
import { useState } from 'react'
import { Upload, ChevronRight } from 'lucide-react'
import { nombreCiudad } from './ciudades'
import { nombreGrupo, pos, verTiempo } from './ranking'
import { t, tn } from './i18n'

export function Rankings({ perfil, ranking, irAPerfil }) {
  const [grupo, setGrupo] = useState(ranking.miGrupo || ranking.grupos[0] || null)
  const { enRanking, todos } = grupo ? ranking.clubsDe(grupo) : { enRanking: [], todos: [] }
  const miClub = perfil.club ? todos.find(c => c.nombre === perfil.club) : null
  const miClubPos = miClub ? enRanking.find(c => c.nombre === perfil.club) : null
  const atletas = (n) => tn(n, '{n} atleta verificado', '{n} atletas verificados')
  return (
    <div className="screen">
      <div className="screen-title">{t('Ranking')}</div>

      {ranking.miSeg ? <>
        <div className="section-label">{t('Tu mejor tiempo')}</div>
        <div className="kpi">
          <div className="kpi-valor tiempo">{verTiempo(ranking.miSeg)}</div>
          <div className="kpi-etiqueta"><span className="fila-sub">{nombreGrupo(ranking.miGrupo)}</span></div>
        </div>
        <div className="stats">
          <div><strong>{pos(ranking.posCiudad)}</strong><span>{nombreCiudad(perfil.ciudad)}</span></div>
          <div><strong>{pos(ranking.posClub)}</strong><span>{perfil.club || t('Tu club')}</span></div>
          <div><strong className="acento">{pos(ranking.posGrupo)}</strong><span>{t('de {n}', { n: ranking.totalGrupo })}</span></div>
        </div>
      </> : (
        <button type="button" className="aviso-verificar separado" onClick={irAPerfil}>
          <Upload size={20} />
          <span><strong>{t('Entra en el ranking')}</strong><span>{t('Sube tu certificado en Perfil y, cuando esté verificado, entrarás en el ranking.')}</span></span>
          <ChevronRight size={18} />
        </button>
      )}

      <div className="section-label">{t('Ranking de clubs')}</div>
      {ranking.grupos.length > 0 && (
        <div className="chips mb-14">
          {ranking.grupos.map(g => <button key={g} className={grupo === g ? 'chip active' : 'chip'} onClick={() => setGrupo(g)}>{nombreGrupo(g)}</button>)}
        </div>
      )}
      {perfil.club && grupo && miClubPos && (
        <div className="lista mb-14">
          <div className="fila mia">
            <div className="fila-pos">{miClubPos.pos}</div>
            <div className="fila-cuerpo">
              <div className="fila-titulo">{perfil.club}</div>
              <div className="fila-sub">{atletas(miClub.miembros)}</div>
            </div>
            <div className="fila-valor">{verTiempo(miClubPos.seg)}</div>
          </div>
        </div>
      )}
      {enRanking.length === 0
        ? <div className="pareja-vacia">{grupo ? t('Todavía ningún club cumple los requisitos para aparecer en el ranking de {grupo}.', { grupo: nombreGrupo(grupo) }) : t('Todavía ningún club cumple los requisitos para aparecer en el ranking.')}</div>
        : <div className="lista">
            {enRanking.slice(0, 30).map(c => (
              <div key={c.nombre} className={`fila ${c.nombre === perfil.club ? 'mia' : ''}`}>
                <div className="fila-pos">{c.pos}</div>
                <div className="fila-cuerpo">
                  <div className="fila-titulo">{c.nombre}</div>
                  <div className="fila-sub">{atletas(c.miembros)}</div>
                </div>
                <div className="fila-valor">{verTiempo(c.seg)}</div>
              </div>
            ))}
          </div>}
      <p className="ranking-nota">{t('Solo se tienen en cuenta tiempos verificados con certificado oficial. Tu posición se calcula frente a atletas de tu misma división, categoría y sexo. En el ranking de clubs aparecen únicamente los clubs que alcanzan el número mínimo de atletas verificados en cada división; el tiempo de cada club es la media de sus mejores marcas.')}</p>
    </div>
  )
}
