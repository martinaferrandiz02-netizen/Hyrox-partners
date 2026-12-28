// Pruebas de la lógica que no puede fallar: tiempos, ranking, certificado, contraseña y calendario.
// Se ejecutan con: npm test
import { describe, expect, it } from 'vitest'
import { aSegundos, comprobarCertificado, contieneNombre, formatoTiempo } from '../src/certificado'
import { calcularRanking, claveGrupo } from '../src/ranking'
import { casillasASegundos, leerTiempo } from '../src/datosEntrenos'
import { contrasenaValida } from '../src/contrasena'
import { carrerasDelCalendario, dentroDeUnAno, hoyISO } from '../src/datosCarreras'
import CALENDARIO from '../src/data/calendario.json'

describe('tiempos', () => {
  it('convierte h:mm:ss y mm:ss a segundos', () => {
    expect(aSegundos('1:12:34')).toBe(4354)
    expect(aSegundos('5:35')).toBe(335)
    expect(formatoTiempo(4354)).toBe('1:12:34')
  })
  it('casillas min/seg de los entrenos', () => {
    expect(casillasASegundos({ m: '4', s: '30' })).toBe(270)
    expect(casillasASegundos({})).toBeNull()
    expect(Number.isNaN(casillasASegundos({ m: '4', s: '75' }))).toBe(true)
  })
  it('lee tiempos escritos a mano', () => {
    expect(leerTiempo('5.35')).toBe(335)
    expect(Number.isNaN(leerTiempo('abc'))).toBe(true)
  })
})

describe('certificado', () => {
  const texto = 'MARTINA FERRANDIZ ALCARAZ  LAURA PEREZ  TOTAL TIME 01:12:34  TOTAL RUN-TIME 00:38:10'
  it('reconoce el nombre sin tildes ni mayúsculas', () => {
    expect(contieneNombre(texto, 'Martina Ferrándiz')).toBe(true)
    expect(contieneNombre(texto, 'Carla Gómez')).toBe(false)
    expect(contieneNombre(texto, 'Martina')).toBe(false) // hacen falta nombre y apellido
  })
  it('rechaza si el nombre no está, con el código para el aviso rojo', () => {
    expect(comprobarCertificado(texto, 'Carla Gómez').codigo).toBe('nombre')
  })
  it('acepta si nombre y tiempo coinciden y rechaza si el tiempo no', () => {
    expect(comprobarCertificado(texto, 'Martina Ferrandiz', '1:12:34').ok).toBe(true)
    expect(comprobarCertificado(texto, 'Martina Ferrandiz', '1:10:00').ok).toBe(false)
  })
})

describe('ranking (tiempos, no puntos)', () => {
  const yo = { id: 'yo', ciudad: 'Valencia', club: 'Turia', division: 'Open', categoria: 'Doubles', sexo: 'Mujer', certificado_estado: 'verificado', mejor_tiempo: '1:12:34' }
  const otro = (id, tiempo, extra = {}) => ({ userId: id, ciudad: 'Valencia', club: 'Turia', division: 'Open', categoria: 'Doubles', sexo: 'Mujer', verificado: true, mejorTiempo: tiempo, ...extra })
  it('solo compara dentro de división + categoría + sexo', () => {
    const r = calcularRanking(yo, [otro('a', '1:05:00'), otro('b', '1:01:00', { sexo: 'Hombre' }), otro('c', '1:30:00')])
    expect(r.posGrupo).toBe(2)
    expect(r.totalGrupo).toBe(3)
  })
  it('en Doubles mixto se ignora el sexo', () => {
    expect(claveGrupo({ division: 'Doubles mixto', categoria: 'Open', sexo: 'Mujer' })).toBe(claveGrupo({ division: 'Doubles mixto', categoria: 'Open', sexo: 'Hombre' }))
  })
  it('"Top X %" solo con 10 atletas o más', () => {
    const pocos = calcularRanking(yo, Array.from({ length: 5 }, (_, i) => otro(`p${i}`, '1:20:00')))
    expect(pocos.topPct).toBeNull()
    const muchos = calcularRanking(yo, Array.from({ length: 19 }, (_, i) => otro(`m${i}`, '1:20:00')))
    expect(muchos.topPct).toBe(5)
  })
  it('un tiempo sin verificar no cuenta', () => {
    const r = calcularRanking(yo, [otro('a', '1:00:00', { verificado: false })])
    expect(r.posGrupo).toBe(1)
  })
  it('un club solo sale con 10 verificados', () => {
    const nueve = calcularRanking(yo, Array.from({ length: 8 }, (_, i) => otro(`n${i}`, '1:20:00')))
    expect(nueve.clubsDe(nueve.miGrupo).enRanking).toHaveLength(0)
    const diez = calcularRanking(yo, Array.from({ length: 9 }, (_, i) => otro(`d${i}`, '1:20:00')))
    expect(diez.clubsDe(diez.miGrupo).enRanking).toHaveLength(1)
  })
})

describe('contraseña', () => {
  it('8 caracteres, mayúscula, minúscula y número', () => {
    expect(contrasenaValida('Pairx2027')).toBe(true)
    expect(contrasenaValida('pairx2027')).toBe(false)
    expect(contrasenaValida('Pairx')).toBe(false)
  })
})

describe('calendario', () => {
  it('cada carrera tiene id único y fechas válidas', () => {
    const ids = new Set()
    for (const e of CALENDARIO) {
      expect(ids.has(e.id)).toBe(false); ids.add(e.id)
      expect(e.inicio <= e.fin).toBe(true)
      expect(e.nombre.startsWith(e.ciudad)).toBe(true)
    }
  })
  it('próximas = todas las de los próximos 12 meses, sin cortar la lista', () => {
    const hoy = hoyISO(), limite = dentroDeUnAno()
    const esperadas = CALENDARIO.filter(e => e.fin >= hoy && e.inicio <= limite).length
    expect(carrerasDelCalendario('proximas')).toHaveLength(esperadas)
  })
})
