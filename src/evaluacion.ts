import { normalizarTermino } from './glosario'

export function opcionEsCorrecta(seleccionada: string, correcta: string) {
  return Boolean(seleccionada) && seleccionada === correcta
}

export function encontrarPalabrasClave(respuesta: string, palabrasClave: string[]) {
  const texto = normalizarTermino(respuesta)
  return palabrasClave.filter(palabra => {
    const termino = normalizarTermino(palabra)
    return termino.length > 0 && texto.includes(termino)
  })
}
