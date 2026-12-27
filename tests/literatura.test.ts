import { describe, expect, it, vi } from 'vitest'
import { buscarLiteraturaMultifuente, generarEstrategiaBusqueda, normalizarResultadosEuropePmc } from '../src/literatura'

describe('resultados de Europe PMC', () => {
  it('extrae metadatos disponibles y distingue acceso abierto', () => {
    expect(normalizarResultadosEuropePmc({
      resultList: { result: [{
        id: '123', source: 'MED', title: 'Estudio sobre válvula mitral',
        authorString: 'Pérez A; Soto B', firstPublicationDate: '2024-03-01',
        journalTitle: 'Revista clínica', doi: '10.1000/mitral', pmid: '98765',
        abstractText: 'Resumen del estudio.', isOpenAccess: 'Y',
        fullTextUrlList: { fullTextUrl: [{ url: 'https://example.org/fulltext' }] },
      }] },
    })).toEqual([{
      id: 'MED:123', titulo: 'Estudio sobre válvula mitral', autores: 'Pérez A; Soto B',
      anio: '2024', revista: 'Revista clínica', doi: '10.1000/mitral', pmid: '98765',
      resumen: 'Resumen del estudio.', url: 'https://example.org/fulltext',
      accesoAbierto: true, fuente: 'Europe PMC',
    }])
  })

  it('omite registros sin título y deja vacíos los datos no informados', () => {
    expect(normalizarResultadosEuropePmc({ resultList: { result: [
      { id: '1' }, { id: '2', title: 'Artículo sin metadatos' },
    ] } })).toEqual([{
      id: 'EuropePMC:2', titulo: 'Artículo sin metadatos', autores: '', anio: '',
      revista: '', doi: '', pmid: '', resumen: '', url: '', accesoAbierto: false,
      fuente: 'Europe PMC',
    }])
  })

  it('rechaza respuestas con formato inesperado', () => {
    expect(() => normalizarResultadosEuropePmc({ results: [] })).toThrow('formato')
  })

  it('valida la consulta y muestra errores de conexión', async () => {
    expect(() => generarEstrategiaBusqueda('  ')).toThrow('demasiado breve')
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    const resultado = await buscarLiteraturaMultifuente('estenosis mitral')
    expect(resultado.fuentes).toHaveLength(4)
    expect(resultado.fuentes.every(f => f.estado === 'error')).toBe(true)
    vi.unstubAllGlobals()
  })
})


describe('estrategias de búsqueda por fuente', () => {
  it('construye grupos OR y los combina con AND para PubMed', () => {
    const estrategia = generarEstrategiaBusqueda('¿Cómo afecta la estenosis mitral a la hemodinámica pulmonar?')
    const pubmed = estrategia.consultas.find(x => x.fuente === 'PubMed')?.consulta ?? ''
    expect(pubmed).toContain('[Mesh]')
    expect(pubmed).toContain('[tiab]')
    expect(pubmed).toContain(' OR ')
    expect(pubmed).toContain(' AND ')
  })

  it('genera una consulta TITLE_ABS distinta para Europe PMC', () => {
    const estrategia = generarEstrategiaBusqueda('¿Qué cuidados de enfermería requiere el periodo perioperatorio?')
    const europe = estrategia.consultas.find(x => x.fuente === 'Europe PMC')?.consulta ?? ''
    expect(europe).toContain('TITLE_ABS:')
    expect(europe).toContain(' OR ')
    expect(estrategia.consultas.find(x => x.fuente === 'OpenAlex')?.consulta).not.toContain('[tiab]')
  })

  it('explica que la calidad metodológica no se puede determinar solo por metadatos', () => {
    const estrategia = generarEstrategiaBusqueda('Estenosis mitral y hemodinámica')
    expect(estrategia.advertencias.join(' ')).toContain('calidad metodológica')
  })
})
