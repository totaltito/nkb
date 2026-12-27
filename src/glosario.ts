export function normalizarTermino(valor: string) {
  return valor.trim().toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ')
}

export function buscarDuplicados<T extends { id: string; nombre: string }>(termino: string, elementos: T[], excluirId = '') {
  const normalizado = normalizarTermino(termino)
  if (!normalizado) return []
  return elementos.filter(x => x.id !== excluirId && normalizarTermino(x.nombre) === normalizado)
}
