import { normalizarTermino } from './glosario'

export function coincideConsulta(consulta: string, ...valores: (string | undefined)[]) {
  const q = normalizarTermino(consulta)
  if (q.length < 2) return false
  return normalizarTermino(valores.filter(Boolean).join(' ')).includes(q)
}
