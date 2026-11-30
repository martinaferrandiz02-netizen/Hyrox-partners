import { idioma } from './i18n'
// Páginas legales públicas (las tiendas piden una URL fija). Enlace absoluto: en la app nativa se abre en el navegador.
const BASE = 'https://pairx-app.vercel.app'
export const URL_PRIVACIDAD = `${BASE}/legal/privacidad.html`
export const URL_TERMINOS = `${BASE}/legal/terminos.html`
export const URL_SOPORTE = `${BASE}/legal/soporte.html`
// Versión traducida si existe (la española es la que prevalece)
const conIdioma = (url) => (idioma() === 'es' ? url : url.replace('.html', `.${idioma()}.html`))
export const urlLegal = (url) => conIdioma(url)
