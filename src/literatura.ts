export type ResultadoLiteratura = {
  id: string
  titulo: string
  autores: string
  anio: string
  revista: string
  doi: string
  pmid: string
  resumen: string
  url: string
  accesoAbierto: boolean
  fuente: string
}

type RegistroEuropePmc = {
  id?: string
  source?: string
  title?: string
  authorString?: string
  firstPublicationDate?: string
  journalTitle?: string
  doi?: string
  pmid?: string
  abstractText?: string
  isOpenAccess?: string
  fullTextUrlList?: { fullTextUrl?: { url?: string; documentStyle?: string }[] }
}

export function normalizarResultadosEuropePmc(datos: unknown): ResultadoLiteratura[] {
  if (!datos || typeof datos !== 'object' || !Array.isArray((datos as { resultList?: { result?: unknown[] } }).resultList?.result)) {
    throw new Error('La fuente respondió con un formato que no se pudo reconocer.')
  }
  const registros = (datos as { resultList: { result: RegistroEuropePmc[] } }).resultList.result
  return registros.flatMap((r) => {
    const titulo = r.title?.trim()
    if (!titulo) return []
    const doi = r.doi?.trim() ?? ''
    const pmid = r.pmid?.trim() ?? ''
    const enlaceCompleto = r.fullTextUrlList?.fullTextUrl?.find((x) => x.url)?.url
    const url = enlaceCompleto || (pmid ? `https://europepmc.org/article/MED/${encodeURIComponent(pmid)}` : doi ? `https://doi.org/${encodeURIComponent(doi)}` : '')
    return [{
      id: `${r.source ?? 'EuropePMC'}:${r.id ?? pmid ?? doi ?? titulo}`,
      titulo,
      autores: r.authorString?.trim() ?? '',
      anio: r.firstPublicationDate?.slice(0, 4) ?? '',
      revista: r.journalTitle?.trim() ?? '',
      doi,
      pmid,
      resumen: r.abstractText?.trim() ?? '',
      url,
      accesoAbierto: r.isOpenAccess === 'Y',
      fuente: 'Europe PMC',
    }]
  })
}

export async function buscarLiteratura(pregunta: string, limite = 10): Promise<ResultadoLiteratura[]> {
  const consulta = pregunta.trim()
  if (consulta.length < 3) throw new Error('La pregunta es demasiado breve para buscar literatura.')
  let respuesta: Response
  try {
    const url = `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(consulta)}&format=json&pageSize=${Math.min(Math.max(limite, 1), 25)}&resultType=core`
    respuesta = await fetch(url, { headers: { Accept: 'application/json' } })
  } catch {
    throw new Error('No se pudo conectar con Europe PMC. Comprueba tu conexión a internet.')
  }
  if (!respuesta.ok) throw new Error(`Europe PMC no pudo responder (HTTP ${respuesta.status}). Inténtalo más tarde.`)
  let datos: unknown
  try { datos = await respuesta.json() } catch {
    throw new Error('Europe PMC respondió con datos que no se pudieron leer.')
  }
  return normalizarResultadosEuropePmc(datos)
}
