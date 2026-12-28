// Pairx · datos compartidos de la búsqueda de pareja
import { nombreCiudad } from './ciudades'

const COLORES = ['purple','blue','green','orange','teal']
export const iniciales = (nombre) => nombre.split(/\s+/).filter(Boolean).slice(0,2).map(p => p[0].toUpperCase()).join('')

// Convierte un perfil de la base de datos al formato de candidato
export const aCandidato = (p) => ({
  id: p.id, userId: p.id, nombre: p.nombre, iniciales: iniciales(p.nombre),
  color: COLORES[[...p.id].reduce((a, ch) => a + ch.charCodeAt(0), 0) % COLORES.length],
  ciudad: nombreCiudad(p.ciudad), distancia: null, sexo: p.sexo, categoria: p.categoria,
  compitio: p.compitio, division: p.division, parejaId: p.pareja_id, club: p.club || 'Sin club', mejorTiempo: p.mejor_tiempo, certificadoUrl: p.certificado_url, verificado: p.certificado_estado === 'verificado',
  carreras: [], marcas: [], fortalezas: [], raw: p, fotoUrl: p.foto_url,
})
export const FILTROS_INICIALES = { texto:'', compitio:'Todos', ciudad:'Todas', categoria:'Todas', sexo:'Todos', carrera:'Todas' }
