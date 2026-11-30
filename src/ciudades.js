import { idioma } from './i18n'
// Nombres en español de ciudades cuyo nombre local es distinto
export const EN_ESPANOL = {
  'Genève': 'Ginebra', 'London': 'Londres', 'Zürich': 'Zúrich', 'Munich': 'Múnich', 'Köln': 'Colonia',
  'Milan': 'Milán', 'Rome': 'Roma', 'Florence': 'Florencia', 'Turin': 'Turín', 'Naples': 'Nápoles',
  'Venice': 'Venecia', 'Genoa': 'Génova', 'Lisbon': 'Lisboa', 'Porto': 'Oporto', 'Brussels': 'Bruselas',
  'Antwerpen': 'Amberes', 'Amsterdam': 'Ámsterdam', 'The Hague': 'La Haya', 'Copenhagen': 'Copenhague',
  'Stockholm': 'Estocolmo', 'Athens': 'Atenas', 'Warsaw': 'Varsovia', 'Prague': 'Praga', 'Vienna': 'Viena',
  'Bern': 'Berna', 'Basel': 'Basilea', 'Lausanne': 'Lausana', 'Edinburgh': 'Edimburgo', 'Dublin': 'Dublín',
  'Frankfurt am Main': 'Fráncfort', 'Hamburg': 'Hamburgo', 'Berlin': 'Berlín', 'Paris': 'París',
  'Marseille': 'Marsella', 'Bordeaux': 'Burdeos', 'Toulouse': 'Toulouse', 'Strasbourg': 'Estrasburgo',
  'Nice': 'Niza', 'Bucharest': 'Bucarest', 'Kyiv': 'Kiev', 'Cracow': 'Cracovia', 'Dresden': 'Dresde',
  'Nuremberg': 'Núremberg', 'Stuttgart': 'Stuttgart', 'Luxembourg': 'Luxemburgo', 'Belgrade': 'Belgrado',
  'Helsinki': 'Helsinki', 'Oslo': 'Oslo', 'Reykjavík': 'Reikiavik', 'Valletta': 'La Valeta',
}

const EN = { 'Genève': 'Geneva', 'Zürich': 'Zurich', 'Köln': 'Cologne', 'Antwerpen': 'Antwerp', 'Frankfurt am Main': 'Frankfurt', 'Cracow': 'Kraków' }
const FR = {
  'Genève': 'Genève', 'London': 'Londres', 'Zürich': 'Zurich', 'Köln': 'Cologne', 'Rome': 'Rome', 'Venice': 'Venise', 'Genoa': 'Gênes',
  'Lisbon': 'Lisbonne', 'Brussels': 'Bruxelles', 'Antwerpen': 'Anvers', 'The Hague': 'La Haye', 'Copenhagen': 'Copenhague',
  'Athens': 'Athènes', 'Warsaw': 'Varsovie', 'Vienna': 'Vienne', 'Bern': 'Berne', 'Basel': 'Bâle', 'Edinburgh': 'Édimbourg',
  'Frankfurt am Main': 'Francfort', 'Hamburg': 'Hambourg', 'Bucharest': 'Bucarest', 'Kyiv': 'Kiev', 'Cracow': 'Cracovie',
  'Dresden': 'Dresde', 'Luxembourg': 'Luxembourg', 'Reykjavík': 'Reykjavik', 'Valletta': 'La Valette',
}
const IT = {
  'Genève': 'Ginevra', 'London': 'Londra', 'Zürich': 'Zurigo', 'Munich': 'Monaco di Baviera', 'Köln': 'Colonia', 'Milan': 'Milano',
  'Rome': 'Roma', 'Florence': 'Firenze', 'Turin': 'Torino', 'Naples': 'Napoli', 'Venice': 'Venezia', 'Genoa': 'Genova',
  'Lisbon': 'Lisbona', 'Brussels': 'Bruxelles', 'Antwerpen': 'Anversa', 'The Hague': "L'Aia", 'Copenhagen': 'Copenaghen',
  'Stockholm': 'Stoccolma', 'Athens': 'Atene', 'Warsaw': 'Varsavia', 'Prague': 'Praga', 'Vienna': 'Vienna', 'Bern': 'Berna',
  'Basel': 'Basilea', 'Lausanne': 'Losanna', 'Edinburgh': 'Edimburgo', 'Dublin': 'Dublino', 'Frankfurt am Main': 'Francoforte',
  'Hamburg': 'Amburgo', 'Berlin': 'Berlino', 'Paris': 'Parigi', 'Marseille': 'Marsiglia', 'Toulouse': 'Tolosa',
  'Strasbourg': 'Strasburgo', 'Nice': 'Nizza', 'Kyiv': 'Kiev', 'Cracow': 'Cracovia', 'Dresden': 'Dresda', 'Nuremberg': 'Norimberga',
  'Stuttgart': 'Stoccarda', 'Luxembourg': 'Lussemburgo', 'Belgrade': 'Belgrado', 'Valletta': 'La Valletta',
}
const MAPAS = { es: EN_ESPANOL, en: EN, fr: FR, it: IT }
// Nombre de la ciudad en el idioma de la app (en la base de datos se guarda el nombre canónico)
export const nombreCiudad = (canonico) => MAPAS[idioma()]?.[canonico] || canonico
// Todas las formas conocidas de una ciudad (para el buscador)
export const nombresCiudad = (canonico) => [canonico, ...Object.values(MAPAS).map(m => m[canonico]).filter(Boolean)]

