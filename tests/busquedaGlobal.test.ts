import { describe, expect, it } from 'vitest'
import { coincideConsulta } from '../src/busquedaGlobal'

describe('buscador global', () => {
  it('encuentra términos ignorando mayúsculas, acentos y espacios', () => {
    expect(coincideConsulta('  FIBRILACION auricular ', 'La fibrilación   auricular')).toBe(true)
  })
  it('busca en varios campos y omite campos ausentes', () => {
    expect(coincideConsulta('DOI 10.1234', undefined, 'Referencia DOI: 10.1234/abc')).toBe(true)
  })
  it('exige al menos dos caracteres', () => {
    expect(coincideConsulta('a', 'Anatomía')).toBe(false)
  })
})
