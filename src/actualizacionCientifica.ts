import type { Articulo, CambioCientificoArticulo, CampoCambioCientifico, ClasificacionCambioCientifico } from './db'

export const etiquetasCamposCambio: Record<CampoCambioCientifico, string> = {
  titulo: 'Título',
  autores: 'Autores',
  anio: 'Año',
  revista: 'Revista',
  doi: 'DOI',
  pmid: 'PMID',
  url: 'Enlace de la fuente',
  resumen: 'Resumen',
}

function normalizar(valor: string, campo: CampoCambioCientifico) {
  let texto = valor.normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('es')
  if (campo === 'doi') texto = texto.replace(/^https?:\/\/(dx\.)?doi\.org\//, '').replace(/^doi:\s*/i, '')
  return texto
}

export function detectarCambiosArticulo(
  articulo: Articulo,
  nuevos: Partial<Record<CampoCambioCientifico, string>>,
  fuente: string,
  fecha: string,
  urlFuente?: string,
): CambioCientificoArticulo[] {
  const historial = articulo.historialCientifico ?? []
  const cambios: CambioCientificoArticulo[] = []
  for (const campo of Object.keys(etiquetasCamposCambio) as CampoCambioCientifico[]) {
    const nuevo = (nuevos[campo] ?? '').trim()
    if (!nuevo) continue
    const anterior = campo === 'resumen' ? (articulo.resumen ?? '') : articulo[campo]
    if (normalizar(anterior, campo) === normalizar(nuevo, campo)) continue
    const yaRegistrado = historial.some(c =>
      c.campo === campo && (c.estado === 'pendiente' || normalizar(c.nuevo, campo) === normalizar(nuevo, campo)),
    )
    if (yaRegistrado) continue
    cambios.push({
      id: crypto.randomUUID(),
      campo,
      anterior,
      nuevo,
      fuente,
      urlFuente,
      clasificacion: campo === 'resumen' ? 'sin-clasificar' : 'metadatos',
      fecha,
      estado: 'pendiente',
    })
  }
  return cambios
}

export function cambiarEstadoCambioArticulo(
  articulo: Articulo,
  cambioId: string,
  estado: 'aplicado' | 'descartado',
): Articulo {
  const historial = articulo.historialCientifico ?? []
  const cambio = historial.find(c => c.id === cambioId)
  if (!cambio || cambio.estado !== 'pendiente') return articulo
  const actualizado: Articulo = {
    ...articulo,
    historialCientifico: historial.map(c => c.id === cambioId ? { ...c, estado } : c),
  }
  if (estado === 'aplicado') {
    if (cambio.campo === 'resumen') actualizado.resumen = cambio.nuevo
    else actualizado[cambio.campo] = cambio.nuevo
  }
  return actualizado
}

export function coincideArticuloPorIdentidad(
  articulo: Articulo,
  identidad: { titulo: string; doi: string; pmid: string },
) {
  const doiArticulo = normalizar(articulo.doi, 'doi')
  const doiNuevo = normalizar(identidad.doi, 'doi')
  const pmidArticulo = articulo.pmid.trim()
  const pmidNuevo = identidad.pmid.trim()
  if (doiNuevo && doiArticulo === doiNuevo) return true
  if (pmidNuevo && pmidArticulo && pmidArticulo === pmidNuevo) return true
  const conflictoDoi = Boolean(doiNuevo && doiArticulo && doiNuevo !== doiArticulo)
  const conflictoPmid = Boolean(pmidNuevo && pmidArticulo && pmidNuevo !== pmidArticulo)
  if (conflictoDoi || conflictoPmid) return false
  const tituloA = articulo.titulo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')
  const tituloB = identidad.titulo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')
  return Boolean(tituloA && tituloA === tituloB)
}

export function clasificarCambioArticulo(
  articulo: Articulo,
  cambioId: string,
  clasificacion: ClasificacionCambioCientifico,
): Articulo {
  const historial = articulo.historialCientifico ?? []
  if (!historial.some(c => c.id === cambioId && c.estado === 'pendiente')) return articulo
  return {
    ...articulo,
    historialCientifico: historial.map(c => c.id === cambioId ? { ...c, clasificacion } : c),
  }
}
