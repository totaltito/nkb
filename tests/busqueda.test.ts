import { describe, expect, it } from 'vitest'
import { coincideBusqueda, normalizarTextoBusqueda } from '../src/busqueda'

describe('búsqueda tolerante', () => {
  const titulo = 'Conceptos actuales en hipertensión'

  it('ignora puntos y otros signos de puntuación', () => {
    expect(coincideBusqueda([titulo], 'Conceptos actuales en hipertensión.')).toBe(true)
    expect(coincideBusqueda([titulo], 'Conceptos actuales, en hipertensión')).toBe(true)
  })

  it('ignora mayúsculas y tildes', () => {
    expect(coincideBusqueda([titulo], 'CONCEPTOS ACTUALES EN HIPERTENSION')).toBe(true)
  })

  it('normaliza espacios repetidos', () => {
    expect(coincideBusqueda([titulo], '  Conceptos   actuales en hipertensión  ')).toBe(true)
  })

  it('permite buscar por fragmento', () => {
    expect(coincideBusqueda([titulo], 'actuales en hipertensión')).toBe(true)
  })

  it('no muestra coincidencias falsas', () => {
    expect(coincideBusqueda([titulo], 'insuficiencia cardiaca')).toBe(false)
  })

  it('trata una búsqueda vacía como sin filtro', () => {
    expect(coincideBusqueda([titulo], ' ... ')).toBe(true)
    expect(normalizarTextoBusqueda(' ... ')).toBe('')
  })
})
