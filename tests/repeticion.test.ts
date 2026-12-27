import { describe, expect, it } from 'vitest'
import { calcularProximaRevision, repasoDisponible } from '../src/repeticion'

describe('repetición espaciada', () => {
  it('acorta el intervalo cuando la respuesta requiere refuerzo', () => {
    const fecha=new Date('2026-12-27T12:00:00.000Z')
    const resultado=calcularProximaRevision(14,'requiere-revision',fecha)
    expect(resultado.intervaloDias).toBe(1)
    expect(resultado.proximaRevision).toBe('2026-12-28T12:00:00.000Z')
  })
  it('duplica progresivamente el intervalo con tope de 30 días', () => {
    const fecha=new Date('2026-12-27T12:00:00.000Z')
    expect(calcularProximaRevision(undefined,'correcta',fecha).intervaloDias).toBe(3)
    expect(calcularProximaRevision(3,'correcta',fecha).intervaloDias).toBe(6)
    expect(calcularProximaRevision(20,'correcta',fecha).intervaloDias).toBe(30)
  })
  it('considera disponibles las preguntas nuevas o cuya fecha ya llegó', () => {
    const ahora=new Date('2026-12-27T12:00:00.000Z')
    expect(repasoDisponible(undefined,ahora)).toBe(true)
    expect(repasoDisponible('2026-12-26T12:00:00.000Z',ahora)).toBe(true)
    expect(repasoDisponible('2026-12-28T12:00:00.000Z',ahora)).toBe(false)
  })
})
