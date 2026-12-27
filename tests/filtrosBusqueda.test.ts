import { describe, expect, it } from 'vitest'
import { filtrarResultadosBusqueda } from '../src/filtrosBusqueda'

const ahora = Date.parse('2026-12-27T12:00:00.000Z')
const datos = [
  { id:'a',tipo:'articulo',sistemaId:'cardiovascular',fecha:'2026-12-20T12:00:00.000Z' },
  { id:'b',tipo:'articulo',sistemaId:'renal',fecha:'2026-11-20T12:00:00.000Z' },
  { id:'c',tipo:'nota',sistemaId:'cardiovascular',fecha:'2025-10-01T12:00:00.000Z' },
  { id:'d',tipo:'articulo',sistemaId:'renal' },
  { id:'e',tipo:'articulo',sistemaId:'renal',fecha:'fecha-invalida' },
  { id:'f',tipo:'articulo',sistemaId:'renal',fecha:'2026-12-28T12:00:00.000Z' },
]

describe('filtros de búsqueda global', () => {
  it('combina tipo y sistema sin descartar resultados válidos', () => {
    expect(filtrarResultadosBusqueda(datos,'articulo','renal','todos',ahora).map(x=>x.id)).toEqual(['b','d','e','f'])
  })

  it('filtra por los últimos 30 días y excluye fechas ausentes o inválidas', () => {
    expect(filtrarResultadosBusqueda(datos,'todos','todos','30dias',ahora).map(x=>x.id)).toEqual(['a','b'])
  })

  it('filtra por los últimos 12 meses', () => {
    expect(filtrarResultadosBusqueda(datos,'todos','todos','12meses',ahora).map(x=>x.id)).toEqual(['a','b'])
  })

  it('no pierde coincidencias posteriores al límite visual de 60 resultados', () => {
    const muchos=Array.from({length:75},(_,i)=>({id:String(i),tipo:'nota',sistemaId:'cardiovascular'}))
    muchos.push({id:'coincidencia-76',tipo:'articulo',sistemaId:'renal'})
    const filtrados=filtrarResultadosBusqueda(muchos,'articulo','renal','todos',ahora)
    expect(filtrados.map(x=>x.id)).toEqual(['coincidencia-76'])
  })
})
