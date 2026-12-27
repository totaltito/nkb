import { describe, expect, it } from 'vitest'
import { extraerMetadatosDoi, normalizarDoi } from '../src/doi'

describe('consulta de metadatos DOI', () => {
  it('normaliza DOI con prefijo doi.org o DOI:', () => {
    expect(normalizarDoi(' https://doi.org/10.1000/ABC ')).toBe('10.1000/ABC')
    expect(normalizarDoi('doi: 10.1000/ABC')).toBe('10.1000/ABC')
    expect(normalizarDoi('https://dx.doi.org/10.1000/ABC')).toBe('10.1000/ABC')
  })

  it('extrae título, autores, año, revista y enlace sin inventar campos ausentes', () => {
    expect(extraerMetadatosDoi({
      DOI: '10.1000/xyz',
      title: ['Artículo de ejemplo'],
      author: [{ given: 'Ana María', family: 'Pérez' }, { name: 'Grupo de investigación' }],
      'container-title': ['Revista de Enfermería'],
      'published-print': { 'date-parts': [[2024, 5, 1]] },
      URL: 'https://api.crossref.org/works/10.1000/xyz',
    })).toEqual({
      doi: '10.1000/xyz',
      titulo: 'Artículo de ejemplo',
      autores: 'Ana María Pérez; Grupo de investigación',
      anio: '2024',
      revista: 'Revista de Enfermería',
      url: 'https://api.crossref.org/works/10.1000/xyz',
    })
  })

  it('usa fecha online o fecha de publicación cuando falta la impresa', () => {
    expect(extraerMetadatosDoi({
      DOI: '10.1000/xyz',
      title: ['Título'],
      'published-online': { 'date-parts': [[2022, 2]] },
    }).anio).toBe('2022')
    expect(extraerMetadatosDoi({
      DOI: '10.1000/xyz',
      title: ['Título'],
      issued: { 'date-parts': [[2021]] },
    }).anio).toBe('2021')
  })
})
