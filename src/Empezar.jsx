import { CalendarPlus, Check, ChevronRight, Flag, Search, Upload } from 'lucide-react'
import { fechasCarrera, nombreCarrera, textoFaltan } from './datosCarreras'
import { t } from './i18n'

// La próxima carrera, destacada (Inicio)
export function TarjetaProxima({ p }) {
  return (
    <div className="tarjeta-proxima">
      <div className="tp-cabecera"><Flag size={14} /> {t('Tu próxima carrera')}</div>
      <div className="tp-nombre">{nombreCarrera(p)}</div>
      <div className="tp-pie">
        <span>{fechasCarrera(p)}</span>
        <strong>{textoFaltan(p.fecha)}</strong>
      </div>
      {p.busca_pareja && <div className="tp-busca"><Search size={13} /> {t('Buscando pareja para esta carrera')}</div>}
    </div>
  )
}

// Primeros pasos para quien aún no tiene tiempo verificado (Inicio)
export function PrimerosPasos({ tieneProxima, tienePareja, onProxima, onCertificado, onPareja }) {
  const pasos = [
    { hecho: tieneProxima, icono: CalendarPlus, titulo: t('Apunta tu próxima carrera'), sub: t('Otros atletas que van a la misma podrán encontrarte.'), accion: onProxima },
    { hecho: false, icono: Upload, titulo: t('Sube tu primer certificado'), sub: t('Verificamos tu tiempo y entras en el ranking.'), accion: onCertificado },
    { hecho: tienePareja, icono: Search, titulo: t('Encuentra a tu pareja'), sub: t('Busca atletas de tu nivel y escríbeles.'), accion: onPareja },
  ]
  const hechos = pasos.filter(p => p.hecho).length + 1 // el perfil ya está creado
  return (
    <div className="pasos">
      <div className="pasos-cabecera">
        <span>{t('Primeros pasos')}</span>
        <span className="pasos-cuenta">{hechos}/4</span>
      </div>
      <div className="pasos-barra"><i style={{ width: `${(hechos / 4) * 100}%` }} /></div>
      <div className="paso hecho"><span className="paso-icono"><Check size={16} strokeWidth={3} /></span><span className="paso-cuerpo"><span className="paso-titulo">{t('Crea tu perfil')}</span></span></div>
      {pasos.map(({ hecho, icono: I, titulo, sub, accion }) => (
        <button key={titulo} type="button" className={hecho ? 'paso hecho' : 'paso'} onClick={hecho ? undefined : accion} disabled={hecho}>
          <span className="paso-icono">{hecho ? <Check size={16} strokeWidth={3} /> : <I size={16} />}</span>
          <span className="paso-cuerpo"><span className="paso-titulo">{titulo}</span>{!hecho && <span className="paso-sub">{sub}</span>}</span>
          {!hecho && <ChevronRight size={18} className="paso-flecha" />}
        </button>
      ))}
    </div>
  )
}
