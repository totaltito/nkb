export type FiltroFechaBusqueda = 'todos' | '30dias' | '12meses'

type ResultadoFiltrable = {
  tipo: string
  sistemaId?: string
  fecha?: string
}

export function filtrarResultadosBusqueda<T extends ResultadoFiltrable>(
  resultados: readonly T[],
  tipo: string,
  sistemaId: string,
  fecha: FiltroFechaBusqueda,
  ahora = Date.now(),
): T[] {
  const dias = fecha === '30dias' ? 30 : fecha === '12meses' ? 365 : 0
  const limite = ahora - dias * 24 * 60 * 60 * 1000

  return resultados.filter(resultado => {
    if (tipo !== 'todos' && resultado.tipo !== tipo) return false
    if (sistemaId !== 'todos' && resultado.sistemaId !== sistemaId) return false
    if (!dias) return true
    if (!resultado.fecha) return false
    const fechaRegistro = Date.parse(resultado.fecha)
    return Number.isFinite(fechaRegistro) && fechaRegistro >= limite && fechaRegistro <= ahora
  })
}
