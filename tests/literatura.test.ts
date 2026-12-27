import { describe, expect, it, vi } from 'vitest'
import { buscarLiteratura, normalizarResultadosEuropePmc } from '../src/literatura'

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
    await expect(buscarLiteratura('  ')).rejects.toThrow('demasiado breve')
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    await expect(buscarLiteratura('estenosis mitral')).rejects.toThrow('conectar con Europe PMC')
    vi.unstubAllGlobals()
  })
})
