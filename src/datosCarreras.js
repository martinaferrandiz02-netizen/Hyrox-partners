// Calendario de carreras y próximas carreras de cada atleta
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import CALENDARIO_APP from './data/calendario.json'
import { supabase } from './supabase'
import { idioma, locale, t, tn } from './i18n'

export const hoyISO = () => new Date().toISOString().slice(0, 10)

// ───────── Calendario actualizable sin pasar por la App Store ─────────
// La app trae un calendario dentro y, al abrirse, descarga el último publicado en la web
// (public/calendario.json, se genera al compilar). Así una carrera nueva solo necesita subir la web.
const URL_CALENDARIO = 'https://pairx-app.vercel.app/calendario.json'
const CLAVE_CALENDARIO = 'pairx-calendario'
const FECHA = /^\d{4}-\d{2}-\d{2}$/
const esEvento = (e) => e && typeof e === 'object' && ['id', 'nombre', 'ciudad', 'pais'].every(k => typeof e[k] === 'string' && e[k])
  && FECHA.test(e.inicio) && FECHA.test(e.fin) && e.fin >= e.inicio
// Une el calendario descargado con el de la app: manda el descargado, pero no se pierde ninguna carrera ya guardada
function unir(remoto) {
  if (!Array.isArray(remoto)) return CALENDARIO_APP
  const validos = remoto.filter(esEvento)
  if (validos.length < 10) return CALENDARIO_APP
  const ids = new Set(validos.map(e => e.id))
  return [...validos, ...CALENDARIO_APP.filter(e => !ids.has(e.id))].sort((a, b) => a.inicio.localeCompare(b.inicio))
}
let CALENDARIO = (() => {
  try { return unir(JSON.parse(localStorage.getItem(CLAVE_CALENDARIO))) } catch { return CALENDARIO_APP }
})()
const oyentes = new Set()
let pedido = false
export function actualizarCalendario() {
  if (pedido || typeof fetch !== 'function') return
  pedido = true
  fetch(URL_CALENDARIO, { cache: 'no-cache' })
    .then(r => (r.ok ? r.json() : null))
    .then(datos => {
      const nuevo = unir(datos)
      if (nuevo === CALENDARIO_APP) return
      CALENDARIO = nuevo
      try { localStorage.setItem(CLAVE_CALENDARIO, JSON.stringify(datos)) } catch { /* sin espacio: se usa el de la app */ }
      oyentes.forEach(f => f())
    })
    .catch(() => { pedido = false })
}
// Para que las listas se repinten cuando llega el calendario nuevo
export function useCalendario() {
  return useSyncExternalStore(f => { oyentes.add(f); return () => oyentes.delete(f) }, () => CALENDARIO)
}
// Hoy + 1 año, en formato AAAA-MM-DD
export const dentroDeUnAno = () => {
  const d = new Date(); d.setFullYear(d.getFullYear() + 1)
  return d.toISOString().slice(0, 10)
}
// Hasta qué fecha está publicado el calendario
export const finCalendario = () => CALENDARIO.reduce((m, e) => (e.fin > m ? e.fin : m), '')
const sinAcentos = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

// ───────── Nombres del calendario en otros idiomas (el calendario está en español) ─────────
// [en, fr, it]; si una ciudad no está aquí, se escribe igual en todos los idiomas
const CIUDADES = {
  'Abu Dabi': ['Abu Dhabi', 'Abou Dabi', 'Abu Dhabi'], 'Barcelona': ['Barcelona', 'Barcelone', 'Barcellona'],
  'Basilea': ['Basel', 'Bâle', 'Basilea'], 'Berlín': ['Berlin', 'Berlin', 'Berlino'], 'Bolonia': ['Bologna', 'Bologne', 'Bologna'], 'Burdeos': ['Bordeaux', 'Bordeaux', 'Bordeaux'],
  'Ciudad de México': ['Mexico City', 'Mexico', 'Città del Messico'], 'Ciudad del Cabo': ['Cape Town', 'Le Cap', 'Città del Capo'],
  'Colonia': ['Cologne', 'Cologne', 'Colonia'], 'Copenhague': ['Copenhagen', 'Copenhague', 'Copenaghen'], 'Cracovia': ['Kraków', 'Cracovie', 'Cracovia'],
  'Dubái': ['Dubai', 'Dubaï', 'Dubai'], 'El Cairo': ['Cairo', 'Le Caire', 'Il Cairo'], 'Estocolmo': ['Stockholm', 'Stockholm', 'Stoccolma'],
  'Fráncfort': ['Frankfurt', 'Francfort', 'Francoforte'], 'Gante': ['Ghent', 'Gand', 'Gand'], 'Ginebra': ['Geneva', 'Genève', 'Ginevra'],
  'Hamburgo': ['Hamburg', 'Hambourg', 'Amburgo'], 'Hanói': ['Hanoi', 'Hanoï', 'Hanoi'], 'Johannesburgo': ['Johannesburg', 'Johannesburg', 'Johannesburg'],
  'Londres': ['London', 'Londres', 'Londra'], 'Londres Olympia': ['London Olympia', 'Londres Olympia', 'Londra Olympia'], 'Lyon': ['Lyon', 'Lyon', 'Lione'], 'Malinas': ['Mechelen', 'Malines', 'Malines'],
  'Milán': ['Milan', 'Milan', 'Milano'], 'Málaga': ['Málaga', 'Malaga', 'Malaga'], 'Niza': ['Nice', 'Nice', 'Nizza'], 'París': ['Paris', 'Paris', 'Parigi'],
  'París Grand Palais': ['Paris Grand Palais', 'Paris Grand Palais', 'Parigi Grand Palais'], 'Rímini': ['Rimini', 'Rimini', 'Rimini'],
  'Río de Janeiro': ['Rio de Janeiro', 'Rio de Janeiro', 'Rio de Janeiro'], 'Róterdam': ['Rotterdam', 'Rotterdam', 'Rotterdam'],
  'San Galo': ['St. Gallen', 'Saint-Gall', 'San Gallo'], 'Santiago de Chile': ['Santiago', 'Santiago du Chili', 'Santiago del Cile'], 'Shanghái': ['Shanghai', 'Shanghai', 'Shanghai'], 'Seúl': ['Seoul', 'Séoul', 'Seul'], 'Singapur': ['Singapore', 'Singapour', 'Singapore'],
  'Taipéi': ['Taipei', 'Taipei', 'Taipei'], 'Toulouse': ['Toulouse', 'Toulouse', 'Tolosa'], 'Turín': ['Turin', 'Turin', 'Torino'],
  'Valencia': ['Valencia', 'Valence', 'Valencia'], 'Varsovia': ['Warsaw', 'Varsovie', 'Varsavia'], 'Viena': ['Vienna', 'Vienne', 'Vienna'],
  'Ámsterdam': ['Amsterdam', 'Amsterdam', 'Amsterdam'],
}
const PAISES = {
  'Alemania': 'DE', 'Argentina': 'AR', 'Australia': 'AU', 'Austria': 'AT', 'Brasil': 'BR', 'Bélgica': 'BE', 'Canadá': 'CA', 'Chile': 'CL', 'China': 'CN',
  'Corea del Sur': 'KR', 'Dinamarca': 'DK', 'Egipto': 'EG', 'Emiratos Árabes': 'AE', 'España': 'ES', 'Estados Unidos': 'US', 'Finlandia': 'FI',
  'Francia': 'FR', 'Hong Kong': 'HK', 'Hungría': 'HU', 'India': 'IN', 'Irlanda': 'IE', 'Italia': 'IT', 'Japón': 'JP', 'Letonia': 'LV',
  'Malasia': 'MY', 'México': 'MX', 'Nueva Zelanda': 'NZ', 'Países Bajos': 'NL', 'Polonia': 'PL', 'Reino Unido': 'GB', 'Singapur': 'SG',
  'Sudáfrica': 'ZA', 'Suecia': 'SE', 'Suiza': 'CH', 'Tailandia': 'TH', 'Taiwán': 'TW', 'Vietnam': 'VN',
}
const COLUMNA = { en: 0, fr: 1, it: 2 }
const regiones = {}
export function nombrePaisCal(pais) {
  const l = idioma()
  if (l === 'es' || !PAISES[pais]) return pais
  try { regiones[l] ||= new Intl.DisplayNames([l], { type: 'region' }); return regiones[l].of(PAISES[pais]) } catch { return pais }
}
// "Londres · Mundial 2026" → "London · World Championships 2026"
export function nombreEvento(e) {
  const l = idioma()
  if (l === 'es') return e.nombre
  const ciudad = CIUDADES[e.ciudad]?.[COLUMNA[l]] || e.ciudad
  return ciudad + e.nombre.slice(e.ciudad.length).replace('Mundial', t('Mundial'))
}
// Nombre de una carrera guardada (en español) en el idioma de la app; las escritas a mano se dejan igual
export function nombreCarrera(c) {
  if (!c) return c
  const texto = typeof c === 'string' ? c : c.carrera
  const e = (typeof c === 'object' && c.evento && eventoPorId(c.evento)) || CALENDARIO.find(x => x.nombre === texto)
  return e ? nombreEvento(e) : texto
}

// Carreras ya celebradas (más recientes primero) o por venir en los próximos 12 meses (más próximas primero)
export function carrerasDelCalendario(cuando, texto = '') {
  const hoy = hoyISO()
  const limite = dentroDeUnAno()
  const q = sinAcentos(texto.trim())
  return CALENDARIO
    .filter(e => (cuando === 'pasadas' ? e.inicio <= hoy : e.fin >= hoy && e.inicio <= limite))
    .filter(e => !q || sinAcentos(`${e.nombre} ${e.pais} ${nombreEvento(e)} ${nombrePaisCal(e.pais)}`).includes(q))
    .sort((a, b) => (cuando === 'pasadas' ? b.inicio.localeCompare(a.inicio) : a.inicio.localeCompare(b.inicio)))
}
export const eventoPorId = (id) => CALENDARIO.find(e => e.id === id) || null

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const mesesDe = {}
const mesCorto = (m) => {
  const l = idioma()
  if (l === 'es') return MESES[m]
  mesesDe[l] ||= Array.from({ length: 12 }, (_, i) => new Date(2026, i, 15).toLocaleDateString(locale(), { month: 'short' }))
  return mesesDe[l][m]
}
// "9–11 oct 2026" o "30 sep – 4 oct 2026"
// "enero de 2027" (cabecera de cada mes en la lista)
export function mesYAno(iso) {
  const [a, m] = iso.split('-').map(Number)
  const texto = new Date(a, m - 1, 15).toLocaleDateString(locale(), { month: 'long', year: 'numeric' })
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}
export function rangoFechas(inicio, fin) {
  const [a1, m1, d1] = inicio.split('-').map(Number)
  if (!fin || fin === inicio) return `${d1} ${mesCorto(m1 - 1)} ${a1}`
  const [a2, m2, d2] = fin.split('-').map(Number)
  return m1 === m2 ? `${d1}–${d2} ${mesCorto(m2 - 1)} ${a2}` : `${d1} ${mesCorto(m1 - 1)} – ${d2} ${mesCorto(m2 - 1)} ${a2}`
}

// Cuántos atletas firman el certificado: los nombres van antes del primer ejercicio
export function atletasEnCertificado(texto) {
  const corte = texto.search(/\d{3,4}\s*M\b|SKI\s*-?\s*ERG|TOTAL\s*TIME/i)
  const cabecera = (corte > 0 ? texto.slice(0, corte) : '').replace(/[^A-Za-zÀ-ÿ\s]/g, ' ')
  const palabras = cabecera.split(/\s+/).filter(p => p.length >= 2 && /^[A-ZÀ-Ý]/.test(p))
  return palabras.length ? Math.max(1, Math.round(palabras.length / 2)) : null
}

// ───────── Próximas carreras ─────────
export function useProximas(userId) {
  const [proximas, setProximas] = useState([])
  const recargar = useCallback(async () => {
    if (!userId) return
    const { data } = await supabase.from('proximas_carreras').select('*').eq('user_id', userId).order('fecha')
    setProximas(data || [])
  }, [userId])
  useEffect(() => {
    const t = setTimeout(recargar, 0)
    return () => clearTimeout(t)
  }, [recargar])
  return { proximas, recargar }
}

export async function anadirProxima(userId, { evento, carrera, fecha, busca_pareja }) {
  const { error } = await supabase.from('proximas_carreras').insert({ user_id: userId, evento, carrera, fecha, busca_pareja })
  if (error?.code === '23505') return t('Ya tienes esta carrera en tus próximas.')
  return error ? t('No se ha podido guardar. Inténtalo de nuevo.') : null
}
export async function quitarProxima(id) {
  const { error } = await supabase.from('proximas_carreras').delete().eq('id', id)
  return !error
}
export async function cambiarBuscaPareja(id, busca_pareja) {
  const { error } = await supabase.from('proximas_carreras').update({ busca_pareja }).eq('id', id)
  return !error
}
export async function cambiarVisibilidadCarrera(id, visibilidad) {
  const { error } = await supabase.from('resultados').update({ visibilidad }).eq('id', id)
  return !error
}

// ───────── Quién busca pareja para cada carrera ─────────
// Clave común para comparar carreras del calendario y carreras escritas a mano
export const claveCarrera = (p) => p.evento || `${p.carrera.trim().toLowerCase()}|${p.fecha}`
export const fechasCarrera = (p) => {
  const e = p.evento && eventoPorId(p.evento)
  return e ? rangoFechas(e.inicio, e.fin) : rangoFechas(p.fecha)
}

// Todas las próximas carreras (desde hoy) de la gente que busca pareja, y las mías
export function useBuscanPareja(yoId) {
  const [filas, setFilas] = useState([])
  const recargar = useCallback(async () => {
    if (!yoId) return
    const { data } = await supabase.from('proximas_carreras').select('*')
      .gte('fecha', hoyISO()).or(`busca_pareja.eq.true,user_id.eq.${yoId}`).order('fecha')
    setFilas(data || [])
  }, [yoId])
  useEffect(() => {
    const t = setTimeout(recargar, 0)
    return () => clearTimeout(t)
  }, [recargar])

  const mias = new Set(filas.filter(f => f.user_id === yoId).map(claveCarrera))
  const porUsuario = new Map()
  const carreras = new Map()
  for (const f of filas) {
    if (f.user_id === yoId || !f.busca_pareja) continue
    const clave = claveCarrera(f)
    if (!porUsuario.has(f.user_id)) porUsuario.set(f.user_id, [])
    porUsuario.get(f.user_id).push({ ...f, clave, mia: mias.has(clave) })
    if (!carreras.has(clave)) carreras.set(clave, { clave, nombre: f.carrera, fecha: f.fecha, fechas: fechasCarrera(f), mia: mias.has(clave), usuarios: new Set() })
    carreras.get(clave).usuarios.add(f.user_id)
  }
  // Primero las carreras a las que también voy yo, luego por fecha
  const listaCarreras = [...carreras.values()]
    .map(c => ({ ...c, n: c.usuarios.size }))
    .sort((a, b) => (b.mia - a.mia) || a.fecha.localeCompare(b.fecha))
  return { porUsuario, carreras: listaCarreras, recargar }
}

// Días que faltan para una fecha ISO (0 = hoy)
export const diasHasta = (iso) => Math.round((new Date(iso + 'T00:00:00') - new Date(hoyISO() + 'T00:00:00')) / 86400000)
export const textoFaltan = (iso) => {
  const d = diasHasta(iso)
  return d <= 0 ? t('Es hoy') : tn(d, 'Falta {n} día', 'Faltan {n} días')
}
