import { describe, expect, it } from 'vitest'
import { MODELOS_EDUCATIVOS, modelosVinculados } from '../src/modelos'
import { RECORRIDO_SANGUINEO } from '../src/ModeloCardiovascular'
import type { Patologia } from '../src/db'

const crearPatologia = (id: string, nombre: string): Patologia => ({
  id, nombre, sistemaId: 'cardiovascular', descripcion: '',
  nivelDesarrollo: 'basico', relaciones: [{
    id: 'vinculo-' + id, tipo: 'modelo', destinoId: 'ciclo-cardiaco',
    etiqueta: 'Ciclo cardíaco', origen: 'manual', verificacion: 'pendiente',
  }],
  creada: '2026-12-27T00:00:00.000Z', modificada: '2026-12-27T00:00:00.000Z',
})

describe('catálogo de modelos educativos reutilizables', () => {
  it('mantiene una única definición de ciclo cardíaco reutilizable desde varias patologías', () => {
    const estenosis = modelosVinculados(crearPatologia('estenosis', 'Estenosis mitral'), ['ciclo-cardiaco'])
    const insuficiencia = modelosVinculados(crearPatologia('insuficiencia', 'Insuficiencia mitral'), ['ciclo-cardiaco'])

    expect(MODELOS_EDUCATIVOS.filter(x => x.id === 'ciclo-cardiaco')).toHaveLength(1)
    expect(estenosis.map(x => x.id)).toEqual(['ciclo-cardiaco'])
    expect(insuficiencia.map(x => x.id)).toEqual(['ciclo-cardiaco'])
    expect(estenosis[0]).toBe(insuficiencia[0])
  })

  it('declara las variantes fisiológicas y patológicas disponibles para el modelo mitral', () => {
    const ciclo = MODELOS_EDUCATIVOS.find(x => x.id === 'ciclo-cardiaco')
    expect(ciclo?.variantes).toEqual(['normal', 'estenosis', 'insuficiencia'])
  })

  it('recorre de forma continua las circulaciones pulmonar y sistémica', () => {
    expect(RECORRIDO_SANGUINEO.map(x => x.nombre)).toEqual([
      'Venas cavas', 'Aurícula derecha', 'Ventrículo derecho', 'Arterias pulmonares',
      'Venas pulmonares', 'Aurícula izquierda', 'Ventrículo izquierdo', 'Aorta y tejidos',
    ])
    expect(RECORRIDO_SANGUINEO).toHaveLength(8)
  })

  it('no muestra un modelo en patologías de otro sistema', () => {
    const renal = { ...crearPatologia('renal', 'Enfermedad renal'), sistemaId: 'renal-urinario' }
    expect(modelosVinculados(renal, ['ciclo-cardiaco'])).toEqual([])
  })
})
