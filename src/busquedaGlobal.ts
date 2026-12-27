import { normalizarTermino } from './glosario'

export function coincideConsulta(consulta: string, ...valores: (string | undefined)[]) {
  const q = normalizarTermino(consulta)
  if (q.length < 2) return false
  const texto = normalizarTermino(valores.filter(Boolean).join(' '))
  return q.split(' ').every(token => texto.includes(token))
}
