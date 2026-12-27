export function normalizarTextoBusqueda(valor: string | number | undefined | null): string {
  return String(valor ?? '')
    .toLocaleLowerCase('es')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ')
}

export function coincideBusqueda(valores: Array<string | number | undefined | null>, termino: string): boolean {
  const consulta = normalizarTextoBusqueda(termino)
  if (!consulta) return true
  return valores.some((valor) => normalizarTextoBusqueda(valor).includes(consulta))
}
