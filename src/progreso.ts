import type { Articulo, Caso, ConceptoEstudio, EstudioArticulo, EntradaBitacora, Patologia, PreguntaEstudio } from './db'

export function calcularResumen(datos: {
  patologias: Patologia[]
  casos: Caso[]
  articulos: Articulo[]
  estudios: EstudioArticulo[]
  conceptos: ConceptoEstudio[]
  preguntas: PreguntaEstudio[]
  bitacora?: EntradaBitacora[]
}) {
  const { patologias, casos, articulos, estudios, conceptos, preguntas } = datos
  const bitacora = datos.bitacora ?? []
  const fechas = [
    ...patologias.map(x => x.modificada), ...casos.map(x => x.modificada),
    ...articulos.map(x => x.modificada), ...estudios.map(x => x.modificada),
    ...conceptos.map(x => x.modificada), ...preguntas.map(x => x.modificada),
    ...bitacora.map(x => x.modificada || x.fecha),
  ].filter(Boolean).sort().reverse()
  return {
    patologias: {
      total: patologias.length,
      enEstudio: patologias.filter(x => x.nivelDesarrollo === 'en-estudio').length,
      desarrolladas: patologias.filter(x => x.nivelDesarrollo === 'desarrollado').length,
    },
    casos: {
      activos: casos.filter(x => x.estado === 'en-curso').length,
      pausados: casos.filter(x => x.estado === 'pausado').length,
      cerrados: casos.filter(x => x.estado === 'completado').length,
    },
    articulos: articulos.length,
    estudios: { total: estudios.length, completos: estudios.filter(x => x.posicion >= 100).length },
    conceptos: conceptos.length,
    bitacora: { sesiones: bitacora.length, minutos: bitacora.reduce((total,x)=>total+(x.duracionMin??0),0), ultima: [...bitacora].sort((a,b)=>b.fecha.localeCompare(a.fecha))[0]?.fecha ?? '' },
    preguntas: {
      pendientes: preguntas.filter(x => x.estado === 'pendiente').length,
      enRevision: preguntas.filter(x => x.estado === 'en-revision').length,
      resueltas: preguntas.filter(x => x.estado === 'resuelta').length,
    },
    ultimaActividad: fechas[0] ?? '',
    patologiasRecientes: [...patologias].sort((a,b) => b.modificada.localeCompare(a.modificada)).slice(0,5)
      .map(x => ({ id:x.id, nombre:x.nombre, nivelDesarrollo:x.nivelDesarrollo, modificada:x.modificada })),
  }
}
