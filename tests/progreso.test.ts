import { describe, expect, it } from 'vitest'
import { calcularResumen } from '../src/progreso'
import type { Patologia, Caso, Articulo, EstudioArticulo, ConceptoEstudio, PreguntaEstudio } from '../src/db'

describe('resumen de progreso', () => {
  it('cuenta estados de patologías, casos, lecturas y preguntas sin asignar calificaciones', () => {
    const resumen = calcularResumen({
      patologias: [
        { id:'p1', nombre:'A', sistemaId:'cardiovascular', descripcion:'', nivelDesarrollo:'en-estudio', relaciones:[], creada:'2026-01-01', modificada:'2026-02-01' },
        { id:'p2', nombre:'B', sistemaId:'renal-urinario', descripcion:'', nivelDesarrollo:'desarrollado', relaciones:[], creada:'2026-01-01', modificada:'2026-02-02' },
      ] as Patologia[],
      casos: [
        { id:'c1', titulo:'Caso 1', contexto:'', objetivo:'', estado:'en-curso', etapaActual:0, creada:'2026-01-01', modificada:'2026-02-03' },
        { id:'c2', titulo:'Caso 2', contexto:'', objetivo:'', estado:'pausado', etapaActual:0, creada:'2026-01-01', modificada:'2026-02-04' },
      ] as Caso[],
      articulos: [{ id:'a1', modificada:'2026-02-05' }] as Articulo[],
      estudios: [
        { id:'e1', posicion:100, modificada:'2026-02-06' },
        { id:'e2', posicion:40, modificada:'2026-02-07' },
      ] as EstudioArticulo[],
      conceptos: [{ id:'x1', modificada:'2026-02-08' }] as ConceptoEstudio[],
      preguntas: [
        { id:'q1', estado:'pendiente', modificada:'2026-02-09' },
        { id:'q2', estado:'en-revision', modificada:'2026-02-10' },
        { id:'q3', estado:'resuelta', modificada:'2026-02-11' },
      ] as PreguntaEstudio[],
    })
    expect(resumen.patologias).toEqual({ total:2, enEstudio:1, desarrolladas:1 })
    expect(resumen.casos).toEqual({ activos:1, pausados:1, cerrados:0 })
    expect(resumen.articulos).toBe(1)
    expect(resumen.estudios).toEqual({ total:2, completos:1 })
    expect(resumen.conceptos).toBe(1)
    expect(resumen.preguntas).toEqual({ pendientes:1, enRevision:1, resueltas:1 })
    expect(resumen.ultimaActividad).toBe('2026-02-11')
  })

  it('resume sesiones y tiempo de bitácora sin convertirlos en calificaciones', () => {
    const bitacora = [
      { id:'b1', fecha:'2026-02-12T10:00:00.000Z', contenido:'Revisé fisiopatología', duracionMin:25, creada:'2026-02-12T10:00:00.000Z', modificada:'2026-02-12T10:00:00.000Z' },
      { id:'b2', fecha:'2026-02-13T10:00:00.000Z', contenido:'Repasé cuidados', duracionMin:35, creada:'2026-02-13T10:00:00.000Z', modificada:'2026-02-13T10:00:00.000Z' },
    ] as EntradaBitacora[]
    const resumen = calcularResumen({ patologias:[], casos:[], articulos:[], estudios:[], conceptos:[], preguntas:[], bitacora })
    expect(resumen.bitacora).toEqual({ sesiones:2, minutos:60, ultima:'2026-02-13T10:00:00.000Z' })
    expect(resumen.ultimaActividad).toBe('2026-02-13T10:00:00.000Z')
  })

  it('devuelve un resumen vacío seguro cuando todavía no hay datos', () => {
    const resumen = calcularResumen({ patologias:[], casos:[], articulos:[], estudios:[], conceptos:[], preguntas:[] })
    expect(resumen.patologias.total).toBe(0)
    expect(resumen.ultimaActividad).toBe('')
    expect(resumen.patologiasRecientes).toEqual([])
  })
})
