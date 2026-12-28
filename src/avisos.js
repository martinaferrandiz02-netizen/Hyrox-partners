// Pairx · avisos propios (sustituyen a window.alert / window.confirm, que en iPhone
// salen con el cuadro gris del sistema y el título "localhost").
//   await confirmar({ texto, aceptar: 'Borrar', peligro: true })  → true / false
//   avisar('Guardado')  ·  avisar('No se ha podido…', 'error')
import { useSyncExternalStore } from 'react'
import { vibrar } from './vibrar'

let estado = { dialogo: null, toast: null }
const oyentes = new Set()
const emitir = (cambios) => { estado = { ...estado, ...cambios }; oyentes.forEach(f => f()) }
export const useAvisos = () => useSyncExternalStore(f => { oyentes.add(f); return () => oyentes.delete(f) }, () => estado)

export function confirmar({ titulo = '', texto = '', aceptar, cancelar, peligro = false }) {
  if (estado.dialogo) estado.dialogo.responder(false)
  if (peligro) vibrar('aviso')
  return new Promise(resolve => {
    const responder = (si) => { emitir({ dialogo: null }); resolve(si) }
    emitir({ dialogo: { titulo, texto, aceptar, cancelar, peligro, responder } })
  })
}

let temporizador
export function avisar(texto, tipo = 'ok') {
  clearTimeout(temporizador)
  vibrar(tipo === 'error' ? 'error' : 'exito')
  emitir({ toast: { texto, tipo, id: Date.now() } })
  temporizador = setTimeout(() => emitir({ toast: null }), tipo === 'error' ? 4000 : 2600)
}
export const cerrarAviso = () => { clearTimeout(temporizador); emitir({ toast: null }) }
