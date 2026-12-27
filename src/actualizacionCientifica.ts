import type { Articulo, CambioCientificoArticulo, CampoCambioCientifico } from './db'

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
  if (campo === 'doi') texto = texto.replace(/^https?:\/\/(dx\.)?doi\.org\//, '')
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
