// Idiomas de Pairx: español (base), inglés, francés e italiano.
// Los textos se escriben en español dentro del código y se traducen con t('texto').
// Las traducciones están en src/idiomas/<código>.json (clave = texto en español).
// Variables: t('Hola, {nombre}', { nombre }). Plurales: tn(n, 'miembro', 'miembros').
import { useSyncExternalStore } from 'react'
import en from './idiomas/en.json'
import fr from './idiomas/fr.json'
import it from './idiomas/it.json'

export const IDIOMAS = [
  { codigo: 'es', nombre: 'Español' },
  { codigo: 'en', nombre: 'English' },
  { codigo: 'fr', nombre: 'Français' },
  { codigo: 'it', nombre: 'Italiano' },
]
const DICCIONARIOS = { en, fr, it }
const LOCALES = { es: 'es-ES', en: 'en-GB', fr: 'fr-FR', it: 'it-IT' }
const CLAVE = 'pairx-idioma'
const validos = IDIOMAS.map(i => i.codigo)

// Idioma del iPhone/navegador; si no es uno de los cuatro, inglés
function delDispositivo() {
  const lista = (typeof navigator !== 'undefined' && (navigator.languages?.length ? navigator.languages : [navigator.language])) || []
  for (const l of lista) {
    const c = String(l || '').slice(0, 2).toLowerCase()
    if (validos.includes(c)) return c
  }
  return 'en'
}
function guardado() {
  try { const c = localStorage.getItem(CLAVE); return validos.includes(c) ? c : null } catch { return null }
}

let actual = guardado() || delDispositivo()
const oyentes = new Set()
if (typeof document !== 'undefined') document.documentElement.lang = actual

export const idioma = () => actual
export const locale = () => LOCALES[actual]
// true si la persona ha elegido idioma a mano (si no, sigue al del dispositivo)
export const idiomaElegido = () => Boolean(guardado())

export function cambiarIdioma(codigo) {
  if (!validos.includes(codigo)) return
  try { localStorage.setItem(CLAVE, codigo) } catch { /* sin almacenamiento */ }
  actual = codigo
  document.documentElement.lang = codigo
  oyentes.forEach(f => f())
}

function suscribir(f) { oyentes.add(f); return () => oyentes.delete(f) }
// Hook: vuelve a pintar el componente cuando cambia el idioma
export function useIdioma() {
  return useSyncExternalStore(suscribir, idioma, idioma)
}

export function t(texto, vars) {
  if (texto == null) return texto
  let s = (actual !== 'es' && DICCIONARIOS[actual]?.[texto]) || texto
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m))
  return s
}
// Singular / plural: tn(3, '{n} miembro', '{n} miembros')
export const tn = (n, uno, varios, vars) => t(n === 1 ? uno : varios, { n, ...vars })
