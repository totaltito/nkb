import { describe, expect, it } from 'vitest'
import { MODELOS_EDUCATIVOS, modelosVinculados } from '../src/modelos'
import { RECORRIDO_SANGUINEO, obtenerFlujosFase } from '../src/ModeloCardiovascular'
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

  it('muestra flujo aórtico solo durante la eyección y reflujo mitral durante la sístole en insuficiencia', () => {
    expect(obtenerFlujosFase(0, 'normal')).toEqual({ flujoMitral: false, flujoAortico: false, flujoRegurgitante: false })
    expect(obtenerFlujosFase(1, 'normal')).toEqual({ flujoMitral: true, flujoAortico: false, flujoRegurgitante: false })
    expect(obtenerFlujosFase(5, 'normal')).toEqual({ flujoMitral: false, flujoAortico: true, flujoRegurgitante: false })
    expect(obtenerFlujosFase(4, 'normal')).toEqual({ flujoMitral: false, flujoAortico: false, flujoRegurgitante: false })
    expect(obtenerFlujosFase(4, 'insuficiencia')).toEqual({ flujoMitral: false, flujoAortico: false, flujoRegurgitante: true })
    expect(obtenerFlujosFase(5, 'insuficiencia')).toEqual({ flujoMitral: false, flujoAortico: true, flujoRegurgitante: true })
    expect(obtenerFlujosFase(3, 'estenosis').flujoMitral).toBe(true)
  })

  it('recorre de forma continua las circulaciones pulmonar y sistémica', () => {
    expect(RECORRIDO_SANGUINEO.map(x => x.nombre)).toEqual([
      'Venas cavas', 'Aurícula derecha', 'Ventrículo derecho', 'Arterias pulmonares',
      'Venas pulmonares', 'Aurícula izquierda', 'Ventrículo izquierdo', 'Aorta y tejidos',
    ])
    expect(RECORRIDO_SANGUINEO).toHaveLength(8)
  })

  it('incluye modelos base reutilizables para respiratorio, renal, digestivo e inmunológico', () => {
    const esperados = [
      ['ventilacion-perfusion','respiratorio'],
      ['funcion-nefrona','renal-urinario'],
      ['digestion-absorcion','digestivo'],
      ['respuesta-inmunitaria','inmunologico-reumatologico'],
    ]
    for (const [id,sistema] of esperados) {
      const modelo = MODELOS_EDUCATIVOS.find(x=>x.id===id)
      expect(modelo?.sistemaId).toBe(sistema)
      expect(modelo?.componente).toBe('secuencia')
      expect(modelo?.pasos?.length).toBeGreaterThanOrEqual(5)
      expect(modelo?.fuentes.length).toBeGreaterThan(0)
      expect(modelo?.estadoRevision).toBe('pendiente-de-verificar')
    }
  })

  it('permite reutilizar cada modelo solo en patologías de su sistema', () => {
    const respiratoria = {...crearPatologia('asma','Asma'), sistemaId:'respiratorio'}
    expect(modelosVinculados(respiratoria,['ventilacion-perfusion']).map(x=>x.id)).toEqual(['ventilacion-perfusion'])
    const renal = {...crearPatologia('renal','Enfermedad renal'), sistemaId:'renal-urinario'}
    expect(modelosVinculados(renal,['funcion-nefrona']).map(x=>x.id)).toEqual(['funcion-nefrona'])
  })

  it('no muestra un modelo en patologías de otro sistema', () => {
    const renal = { ...crearPatologia('renal', 'Enfermedad renal'), sistemaId: 'renal-urinario' }
    expect(modelosVinculados(renal, ['ciclo-cardiaco'])).toEqual([])
  })
})
