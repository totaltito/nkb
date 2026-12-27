import { describe, expect, it } from 'vitest'
import { encontrarPalabrasClave, opcionEsCorrecta } from '../src/evaluacion'

describe('autoevaluación', () => {
  it('compara opciones de selección múltiple sin calcular una nota', () => {
    expect(opcionEsCorrecta('b','b')).toBe(true)
    expect(opcionEsCorrecta('a','b')).toBe(false)
    expect(opcionEsCorrecta('','b')).toBe(false)
  })
  it('identifica palabras clave en respuestas breves sin declarar la respuesta correcta', () => {
    expect(encontrarPalabrasClave('La precarga ventricular depende del retorno venoso', ['precarga','poscarga','retorno venoso'])).toEqual(['precarga','retorno venoso'])
  })
})
