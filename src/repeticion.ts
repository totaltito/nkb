export type ResultadoRepaso = 'correcta' | 'requiere-revision' | 'auto-revisada'

export function calcularProximaRevision(intervaloActual: number | undefined, resultado: ResultadoRepaso, fecha = new Date()) {
  const intervaloDias = resultado === 'requiere-revision'
    ? 1
    : Math.min(intervaloActual ? intervaloActual * 2 : 3, 30)
  const proxima = new Date(fecha)
  proxima.setDate(proxima.getDate() + intervaloDias)
  return { intervaloDias, proximaRevision: proxima.toISOString() }
}

export function repasoDisponible(proximaRevision?: string, ahora = new Date()) {
  return !proximaRevision || new Date(proximaRevision).getTime() <= ahora.getTime()
}
