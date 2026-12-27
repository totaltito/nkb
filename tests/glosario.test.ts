import { describe, expect, it } from 'vitest'
import { buscarDuplicados, normalizarTermino } from '../src/glosario'

describe('glosario personal', () => {
  it('normaliza mayúsculas, acentos y espacios para detectar términos repetidos', () => {
    expect(normalizarTermino('  Fibrilación   Auricular ')).toBe('fibrilacion auricular')
    expect(buscarDuplicados('fibrilacion auricular', [
      { id: '1', nombre: 'Fibrilación Auricular' },
      { id: '2', nombre: 'Precarga' },
    ])).toHaveLength(1)
  })

  it('permite editar un término sin marcarlo como duplicado de sí mismo', () => {
    const existentes = [{ id: '1', nombre: 'Precarga' }]
    expect(buscarDuplicados('Precarga', existentes, '1')).toEqual([])
  })

  it('no propone coincidencias para una búsqueda vacía', () => {
    expect(buscarDuplicados('  ', [{ id: '1', nombre: 'Precarga' }])).toEqual([])
  })
})
