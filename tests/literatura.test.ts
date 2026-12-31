import { describe, expect, it, vi } from 'vitest'
import { buscarLiteraturaMultifuente, generarEstrategiaBusqueda, normalizarResultadosEuropePmc, normalizarResultadosScielo } from '../src/literatura'

describe('resultados de Europe PMC', () => {
  it('extrae metadatos disponibles y distingue acceso abierto', () => {
    expect(normalizarResultadosEuropePmc({
      resultList: { result: [{
        id: '123', source: 'MED', title: 'Estudio sobre válvula mitral',
        authorString: 'Pérez A; Soto B', firstPublicationDate: '2024-03-01',
        journalTitle: 'Revista clínica', doi: '10.1000/mitral', pmid: '98765',
        abstractText: 'Resumen del estudio.', isOpenAccess: 'Y', pubTypeList: { pubType: ['Journal Article'] },
        fullTextUrlList: { fullTextUrl: [{ url: 'https://example.org/fulltext' }] },
      }] },
    })).toEqual([{
      id: 'MED:123', titulo: 'Estudio sobre válvula mitral', autores: 'Pérez A; Soto B',
      anio: '2024', revista: 'Revista clínica', doi: '10.1000/mitral', pmid: '98765',
      resumen: 'Resumen del estudio.', url: 'https://example.org/fulltext',
      accesoAbierto: true, fuente: 'Europe PMC', tipoFuente: 'Journal Article',
    }])
  })

  it('omite registros sin título y deja vacíos los datos no informados', () => {
    expect(normalizarResultadosEuropePmc({ resultList: { result: [
      { id: '1' }, { id: '2', title: 'Artículo sin metadatos' },
    ] } })).toEqual([{
      id: 'EuropePMC:2', titulo: 'Artículo sin metadatos', autores: '', anio: '',
      revista: '', doi: '', pmid: '', resumen: '', url: '', accesoAbierto: false,
      fuente: 'Europe PMC', tipoFuente: '',
    }])
  })

  it('rechaza respuestas con formato inesperado', () => {
    expect(() => normalizarResultadosEuropePmc({ results: [] })).toThrow('formato')
  })

  it('valida la consulta y muestra errores de conexión', async () => {
    expect(() => generarEstrategiaBusqueda('  ')).toThrow('demasiado breve')
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    const resultado = await buscarLiteraturaMultifuente('estenosis mitral')
    expect(resultado.fuentes).toHaveLength(5)
    expect(resultado.fuentes.every(f => f.estado === 'error')).toBe(true)
    vi.unstubAllGlobals()
  })
  it('prioriza guías clínicas con tipos de publicación específicos de PubMed', () => {
    const estrategia = generarEstrategiaBusqueda('estenosis mitral y reemplazo valvular', 'guias')
    expect(estrategia.consultas[0].consulta).toContain('"Practice Guidelines as Topic"[Mesh]')
    expect(estrategia.consultas[0].consulta).toContain('"Guideline"[pt]')
    expect(estrategia.consultas[0].consulta).toContain('"Practice Guideline"[pt]')
  })

  it('prioriza revisiones sistemáticas y metaanálisis', () => {
    const estrategia = generarEstrategiaBusqueda('estenosis mitral y reemplazo valvular', 'revisiones')
    expect(estrategia.consultas[0].consulta).toContain('"Systematic Review"[pt]')
    expect(estrategia.consultas[0].consulta).toContain('"Meta-Analysis"[pt]')
  })

  it('consulta Cochrane mediante registros indexados en PubMed al elegir revisiones', async () => {
    const respuesta = {
      ok: true,
      json: async () => ({
        esearchresult: { idlist: [] },
        resultList: { result: [] },
        results: [],
        message: { items: [] },
      }),
    }
    const fetchMock = vi.fn().mockResolvedValue(respuesta)
    vi.stubGlobal('fetch', fetchMock)
    const resultado = await buscarLiteraturaMultifuente('estenosis mitral y reemplazo valvular', 5, '', 'revisiones')
    expect(resultado.fuentes.map(f => f.nombre)).toContain('Cochrane (registros indexados en PubMed)')
    expect(resultado.fuentes).toHaveLength(6)
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('Cochrane%20Database%20Syst%20Rev'))).toBe(true)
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


  it('prioriza fisiología y no obliga a incluir el procedimiento del caso', () => {
    const estrategia = generarEstrategiaBusqueda('¿Cómo funciona normalmente la circulación en la estenosis mitral y el reemplazo valvular?', 'fisiologia')
    const pubmed = estrategia.consultas.find(x => x.fuente === 'PubMed')?.consulta ?? ''
    expect(pubmed).toContain('Physiology')
    expect(pubmed).not.toContain('Heart Valve Prosthesis')
  })

  it('excluye reportes y series de casos por defecto, pero permite incluirlos', () => {
    const porDefecto = generarEstrategiaBusqueda('¿Qué mecanismos explican la estenosis mitral?', 'fisiopatologia')
    const ampliada = generarEstrategiaBusqueda('¿Qué mecanismos explican la estenosis mitral?', 'fisiopatologia', true)
    expect(porDefecto.consultas[0].consulta).toContain('Case Reports[pt]')
    expect(porDefecto.consultas[1].consulta).toContain('case series')
    expect(ampliada.consultas[0].consulta).not.toContain('Case Reports[pt]')
  })

  it('incluye reportes de casos cuando la pregunta los solicita explícitamente', () => {
    const estrategia = generarEstrategiaBusqueda('Buscar reportes de caso sobre estenosis mitral')
    expect(estrategia.consultas[0].consulta).not.toContain('Case Reports[pt]')
  })

  it('explica que la calidad metodológica no se puede determinar solo por metadatos', () => {
    const estrategia = generarEstrategiaBusqueda('Estenosis mitral y hemodinámica')
    expect(estrategia.advertencias.join(' ')).toContain('calidad metodológica')
  })
})

describe('resultados de SciELO', () => {
  it('genera una búsqueda web directa y codificada como alternativa al RSS', () => {
    const consulta = generarEstrategiaBusqueda('cuidados de enfermería & seguridad').consultas.find(x => x.fuente === 'SciELO')
    expect(consulta?.url).toContain('https://search.scielo.org/?')
    expect(consulta?.url).toContain('q=cuidados+de+enfermer%C3%ADa+%26+seguridad')
  })
  it('normaliza metadatos RSS y conserva enlace y procedencia', () => {
    const xml = `<?xml version="1.0"?><rss version="2.0"><channel><item>
      <title><![CDATA[Cuidados de enfermería &amp; salud]]></title>
      <link>https://www.scielo.cl/scielo.php?script=sci_arttext&amp;pid=S0034-98872024000100001</link>
      <description><![CDATA[<p>Estudio sobre cuidados &amp; salud.</p>]]></description><dc:creator>García A</dc:creator>
      <dc:date>2024-04-10</dc:date><dc:source>Revista Médica de Chile</dc:source>
    </item></channel></rss>`
    const [articulo] = normalizarResultadosScielo(xml)
    expect(articulo).toMatchObject({
      titulo: 'Cuidados de enfermería & salud', autores: 'García A', anio: '2024',
      revista: 'Revista Médica de Chile', url: 'https://www.scielo.cl/scielo.php?script=sci_arttext&pid=S0034-98872024000100001',
      resumen: 'Estudio sobre cuidados & salud.',
      fuente: 'SciELO', accesoAbierto: true,
    })
  })
  it('rechaza respuestas que no son RSS y omite entradas sin título', () => {
    expect(() => normalizarResultadosScielo('<html>error</html>')).toThrow('RSS')
    expect(normalizarResultadosScielo('<rss><channel><item><link>https://example.org</link></item></channel></rss>')).toEqual([])
  })
})

describe('integración multifuente y conservación de procedencia', () => {
  it('fusiona duplicados por DOI sin perder las fuentes ni los metadatos', async () => {
    const scielo = `<rss><channel><item>
      <title>Artículo sobre cuidados</title>
      <link>https://scielo.org/article/1</link>
      <description>Resumen desde SciELO</description>
      <dc:creator>Autora A</dc:creator><dc:date>2024-01-01</dc:date>
      <dc:source>Revista de Enfermería</dc:source>
      <dc:identifier>https://doi.org/10.1234/abcd.2024.1</dc:identifier>
    </item></channel></rss>`
    const respuestas = (url: string) => {
      if (url.includes('eutils.ncbi.nlm.nih.gov')) {
        if (url.includes('esearch.fcgi')) return { ok: true, json: async () => ({ esearchresult: { idlist: [] } }) }
        return { ok: true, json: async () => ({ result: {} }) }
      }
      if (url.includes('europepmc')) return { ok: true, json: async () => ({ resultList: { result: [{
        id: 'E1', source: 'MED', title: 'Artículo sobre cuidados', doi: '10.1234/abcd.2024.1',
        authorString: 'Autora A', firstPublicationDate: '2024-01-01', abstractText: '',
        journalTitle: '', isOpenAccess: 'Y',
      }] } }) }
      if (url.includes('api.openalex.org')) return { ok: true, json: async () => ({ results: [] }) }
      if (url.includes('api.crossref.org')) return { ok: true, json: async () => ({ message: { items: [] } }) }
      if (url.includes('search.scielo.org')) return { ok: true, text: async () => scielo }
      throw new Error('URL no contemplada: ' + url)
    }
    vi.stubGlobal('fetch', vi.fn((input: RequestInfo | URL) => Promise.resolve(respuestas(String(input)) as Response)))
    const resultado = await buscarLiteraturaMultifuente('cuidados de enfermería')
    vi.unstubAllGlobals()
    expect(resultado.resultados).toHaveLength(1)
    expect(resultado.resultados[0].fuente).toContain('Europe PMC')
    expect(resultado.resultados[0].fuente).toContain('SciELO')
    expect(resultado.resultados[0].resumen).toBe('Resumen desde SciELO')
    expect(resultado.resultados[0].doi).toBe('10.1234/abcd.2024.1')
  })

  it('conserva resultados de otras fuentes cuando SciELO no responde', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.includes('search.scielo.org')) throw new Error('SciELO no disponible')
      if (url.includes('eutils.ncbi.nlm.nih.gov')) {
        if (url.includes('esearch.fcgi')) return { ok: true, json: async () => ({ esearchresult: { idlist: [] } }) } as Response
        return { ok: true, json: async () => ({ result: {} }) } as Response
      }
      if (url.includes('europepmc')) return { ok: true, json: async () => ({ resultList: { result: [{
        id: 'E2', source: 'MED', title: 'Artículo conservado desde Europe PMC', doi: '10.1234/otro',
      }] } }) } as Response
      if (url.includes('api.openalex.org')) return { ok: true, json: async () => ({ results: [] }) } as Response
      if (url.includes('api.crossref.org')) return { ok: true, json: async () => ({ message: { items: [] } }) } as Response
      throw new Error('URL no contemplada: ' + url)
    })
    vi.stubGlobal('fetch', fetchMock)
    const resultado = await buscarLiteraturaMultifuente('cuidados de enfermería')
    vi.unstubAllGlobals()
    expect(resultado.fuentes.find(f => f.nombre === 'SciELO')?.estado).toBe('error')
    expect(resultado.resultados.some(r => r.titulo === 'Artículo conservado desde Europe PMC')).toBe(true)
  })
})
