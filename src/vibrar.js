// Vibración suave al tocar (solo en el iPhone; en la web no hace nada)
import { Capacitor } from '@capacitor/core'
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'

const nativo = Capacitor.isNativePlatform()
export function vibrar(tipo = 'ligero') {
  if (!nativo) return
  const p = tipo === 'exito' ? Haptics.notification({ type: NotificationType.Success })
    : tipo === 'error' ? Haptics.notification({ type: NotificationType.Error })
    : tipo === 'aviso' ? Haptics.notification({ type: NotificationType.Warning })
    : tipo === 'seleccion' ? Haptics.selectionChanged()
    : Haptics.impact({ style: tipo === 'medio' ? ImpactStyle.Medium : ImpactStyle.Light })
  p?.catch?.(() => {})
}
