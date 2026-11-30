import { Check } from 'lucide-react'
import { t } from './i18n'

// Una sola etiqueta para saber cuánto fiarte del tiempo de alguien
export function EtiquetaNivel({ verificado, compitio }) {
  if (verificado) return <span className="tag acento"><Check size={12} strokeWidth={3} /> {t('Verificado')}</span>
  return <span className="tag">{compitio ? t('Ha competido · sin verificar') : t('Aún no ha competido')}</span>
}
