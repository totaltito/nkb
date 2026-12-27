export type MetadatosDoi = {
  doi: string
  titulo: string
  autores: string
  anio: string
  revista: string
  url: string
}

type RegistroCrossref = {
  DOI?: string
  title?: string[]
  author?: { given?: string; family?: string; name?: string }[]
  'container-title'?: string[]
  'published-print'?: { 'date-parts'?: number[][] }
  'published-online'?: { 'date-parts'?: number[][] }
  issued?: { 'date-parts'?: number[][] }
  URL?: string
}

export function normalizarDoi(valor: string): string {
  return valor.trim().replace(/^(https?:\/\/(dx\.)?doi\.org\/|doi:\s*)/i, '').replace(/[\s.]+$/, '')
}

export function extraerMetadatosDoi(registro: RegistroCrossref): MetadatosDoi {
  const fecha = registro['published-print']?.['date-parts']?.[0]
    ?? registro['published-online']?.['date-parts']?.[0]
    ?? registro.issued?.['date-parts']?.[0]
  const autores = (registro.author ?? [])
    .map((autor) => autor.name || [autor.given, autor.family].filter(Boolean).join(' '))
    .filter(Boolean)
    .join('; ')

  return {
    doi: normalizarDoi(registro.DOI ?? ''),
    titulo: registro.title?.[0] ?? '',
    autores,
    anio: fecha?.[0] ? String(fecha[0]) : '',
    revista: registro['container-title']?.[0] ?? '',
    url: registro.URL ?? (registro.DOI ? `https://doi.org/${registro.DOI}` : ''),
  }
}

export async function buscarMetadatosDoi(doiEntrada: string): Promise<MetadatosDoi> {
  const doi = normalizarDoi(doiEntrada)
  if (!/^10\.\d{4,9}\/\S+$/i.test(doi)) {
    throw new Error('El DOI no parece tener un formato válido.')
  }

  let respuesta: Response
  try {
    respuesta = await fetch(`https://api.crossref.org/works/${encodeURIComponent(doi)}`, {
      headers: { Accept: 'application/json' },
    })
  } catch {
    throw new Error('No se pudo conectar con Crossref. Comprueba tu conexión a internet.')
  }

  if (respuesta.status === 404) {
    throw new Error('Crossref no encontró ese DOI. Puede pertenecer a otra agencia o estar escrito incorrectamente.')
  }
  if (!respuesta.ok) {
    throw new Error(`Crossref no pudo responder (HTTP ${respuesta.status}). Inténtalo más tarde.`)
  }

  const datos = await respuesta.json() as { message?: RegistroCrossref }
  if (!datos.message) throw new Error('Crossref respondió sin datos bibliográficos.')
  const metadatos = extraerMetadatosDoi(datos.message)
  if (!metadatos.titulo) throw new Error('El DOI existe, pero Crossref no entregó un título.')
  return metadatos
}
