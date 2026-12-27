import Dexie, { type Table } from 'dexie'
import { applyEncryptionMiddleware, NON_INDEXED_FIELDS } from 'dexie-encrypted'
import { claveCifrado } from './seguridadLocal'

export const estados = ['pendiente', 'revisado', 'corregido', 'validado', 'descartado'] as const
export type Estado = (typeof estados)[number]

type Comun = {
  id: string
  origen: 'manual' | 'articulo' | 'ia'
  estado: Estado
  creada: string
  modificada: string
}

export type Ficha = Comun & { titulo: string; contenido: string }

export const camposArticulo = [
  ['titulo', 'Título'], ['autores', 'Autores'], ['anio', 'Año'], ['revista', 'Revista'],
  ['doi', 'DOI'], ['pmid', 'PMID'], ['url', 'URL'], ['tipoEstudio', 'Tipo de estudio'],
  ['objetivo', 'Objetivo'], ['poblacion', 'Población'], ['metodologia', 'Metodología'],
  ['resultados', 'Resultados principales'], ['limitaciones', 'Limitaciones'],
  ['sesgo', 'Riesgo de sesgo'], ['conclusiones', 'Conclusiones'],
  ['relevancia', 'Relevancia para enfermería'],
] as const
export type CampoArticulo = (typeof camposArticulo)[number][0]
export type GrupoBiblioteca = 'fundamental' | 'reciente' | 'clinica'
export type AreaArticulo = 'fisiologia' | 'fisiopatologia' | 'manifestaciones' | 'diagnostico' | 'tratamiento' | 'farmacologia' | 'enfermeria'
export type IntencionArticulo = 'fundamentos' | 'mecanismo' | 'reciente' | 'comparar' | 'guias' | 'estudios' | 'casos'
export type CriterioEvaluacion = { nivel: 'sin-evaluar' | 'baja' | 'media' | 'alta'; razon: string }
export type EvaluacionArticulo = {
  pertinencia: CriterioEvaluacion
  aporteEducativo: CriterioEvaluacion
  calidadMetodologica: CriterioEvaluacion
  actualidad: CriterioEvaluacion
  aplicabilidadClinica: CriterioEvaluacion
}
export type CampoCambioCientifico = 'titulo' | 'autores' | 'anio' | 'revista' | 'doi' | 'pmid' | 'url' | 'resumen'
export type ClasificacionCambioCientifico = 'sin-clasificar' | 'metadatos' | 'ampliacion' | 'cambio' | 'contradiccion'
export type CambioCientificoArticulo = { id: string; campo: CampoCambioCientifico; anterior: string; nuevo: string; fuente: string; urlFuente?: string; clasificacion?: ClasificacionCambioCientifico; fecha: string; estado: 'pendiente' | 'aplicado' | 'descartado' }
export type Articulo = Comun & Record<CampoArticulo, string> & {
  resumen?: string
  preguntasRelacionadas?: string[]
  gruposBiblioteca?: GrupoBiblioteca[]
  areas?: AreaArticulo[]
  intenciones?: IntencionArticulo[]
  evaluacion?: EvaluacionArticulo
  historialCientifico?: CambioCientificoArticulo[]
}

export type EstadoCaso = 'en-curso' | 'pausado' | 'completado'
export type Caso = {
  id: string
  titulo: string
  contexto: string
  objetivo: string
  estado: EstadoCaso
  etapaActual: number
  versionRestaurada?: boolean
  creada: string
  modificada: string
}

export type CategoriaPregunta = 'fisiologia' | 'fisiopatologia' | 'farmacologia' | 'diagnostico' | 'tratamiento' | 'cuidados' | 'guias' | 'revisiones' | 'general'
export type EstadoPregunta = 'abierta' | 'respondida' | 'en-espera'
export type EntradaBitacora = { id:string; fecha:string; contenido:string; duracionMin?:number; articuloId?:string; casoId?:string; versionRestaurada?:boolean; creada:string; modificada:string }
export type PreguntaCaso = {
  id: string
  casoId: string
  texto: string
  categoria: CategoriaPregunta
  estado: EstadoPregunta
  etapa?: number
  versionRestaurada?: boolean
  creada: string
  modificada: string
}

export type NivelDesarrollo = 'basico' | 'en-estudio' | 'desarrollado'
export type TipoRelacionPatologia = 'patologia' | 'caso' | 'articulo' | 'concepto' | 'modelo'
export type RelacionPatologia = {
  id: string
  tipo: TipoRelacionPatologia
  destinoId: string
  etiqueta: string
  origen: 'manual' | 'sugerida'
  verificacion: 'respaldada' | 'pendiente'
}
export type Patologia = {
  id: string
  nombre: string
  sistemaId: string
  descripcion: string
  nivelDesarrollo: NivelDesarrollo
  relaciones: RelacionPatologia[]
  creada: string
  modificada: string
}
export type SistemaPatologias = { id: string; nombre: string; orden: number }
export type ConfiguracionCifradoLocal = { id: 'maestra'; version: 1; sal: string }

export type FuncionAsistenteIA = 'explicar' | 'profundizar' | 'comparar' | 'relacionar' | 'analizar' | 'crear-apuntes'
export type BorradorIA = { id:string; funcion:FuncionAsistenteIA; contenido:string; fecha:string; estado:'pendiente'|'integrado'|'descartado' }
export type TraduccionResumen = { texto:string; servicio:'deepl'|'libretranslate'|'otro'; fecha:string }
export type EstudioArticulo = {
  id: string
  articuloId: string
  seccionActual: string
  posicion: number
  sintesis: string
  apuntes: string
  etiquetas: string[]
  borradoresIA?: BorradorIA[]
  traduccion?: TraduccionResumen
  modificada: string
}
export type ConceptoEstudio = {
  id: string
  nombre: string
  explicacionPersonal: string
  articuloIds: string[]
  ubicaciones: { articuloId: string; ubicacion: string }[]
  etiquetas: string[]
  creada: string
  modificada: string
}
export type TipoPreguntaEstudio = 'seleccion-multiple' | 'respuesta-breve' | 'razonamiento-clinico' | 'fisiologia' | 'aplicacion-enfermeria' | 'caso-integrador'
export type OpcionPreguntaEstudio = { id: string; texto: string }
export type IntentoPreguntaEstudio = {
  id: string
  respuesta: string
  resultado: 'correcta' | 'requiere-revision' | 'auto-revisada'
  coincidencias?: string[]
  fecha: string
}

export type PreguntaEstudio = {
  id: string
  articuloId?: string
  texto: string
  estado: 'pendiente' | 'en-revision' | 'resuelta' | 'descartada'
  tipo?: TipoPreguntaEstudio
  opciones?: OpcionPreguntaEstudio[]
  respuestaCorrecta?: string
  respuestaEsperada?: string
  palabrasClave?: string[]
  explicacion?: string
  casoId?: string
  patologiaId?: string
  historial?: IntentoPreguntaEstudio[]
  intervaloDias?: number
  proximaRevision?: string
  creada: string
  modificada: string
}

export type MarcadorPdf = { id: string; pagina: number; etiqueta: string; creada: string }
export type AnotacionPdf = { id: string; pagina: number; texto: string; fragmento?: string; creada: string; modificada: string }
export type DocumentoPdf = {
  id: string
  titulo: string
  nombreArchivo: string
  mime: 'application/pdf'
  tamano: number
  contenido: Uint8Array
  articuloId?: string
  marcadores: MarcadorPdf[]
  anotaciones: AnotacionPdf[]
  creada: string
  modificada: string
  versionRestaurada?: boolean
}

export type ObjetivoAprendizaje = {
  id: string
  titulo: string
  descripcion: string
  estado: 'activo' | 'pausado' | 'completado'
  relaciones: { tipo: 'patologia' | 'caso' | 'articulo' | 'sistema'; destinoId: string; etiqueta: string }[]
  creada: string
  modificada: string
  versionRestaurada?: boolean
}

export type MotivoPapelera =
  | 'conflicto-id'
  | 'conflicto-doi'
  | 'conflicto-pmid'
  | 'version-anterior'
  | 'eliminado'

export type RegistroPapelera = {
  id: string
  tipo: 'ficha' | 'articulo'
  registroId: string
  motivo: MotivoPapelera
  fecha: string
  registro: Ficha | Articulo
}

export type RespaldoAfirmacion = {
  articuloId?: string
  ubicacion: string
  fragmento: string
  relacion: 'directa' | 'indirecta' | 'extrapolada' | 'sin-respaldo'
}

export type Afirmacion = {
  id: string
  fichaId?: string
  texto: string
  naturaleza: 'extraccion' | 'interpretacion'
  estado: 'pendiente' | 'revisada' | 'validada'
  respaldos: RespaldoAfirmacion[]
  creada: string
  modificada: string
}

export const db = new Dexie('nkb') as Dexie & {
  fichas: Table<Ficha, string>
  articulos: Table<Articulo, string>
  papelera: Table<RegistroPapelera, string>
  afirmaciones: Table<Afirmacion, string>
  casos: Table<Caso, string>
  preguntas: Table<PreguntaCaso, string>
  patologias: Table<Patologia, string>
  sistemasPatologias: Table<SistemaPatologias, string>
  estudiosArticulos: Table<EstudioArticulo, string>
  conceptos: Table<ConceptoEstudio, string>
  preguntasEstudio: Table<PreguntaEstudio, string>
  objetivos: Table<ObjetivoAprendizaje, string>
  documentosPdf: Table<DocumentoPdf, string>
  configuracionCifrado: Table<ConfiguracionCifradoLocal, string>
  bitacora: Table<EntradaBitacora, string>
}
// El cifrado se instala antes de declarar el esquema. Los índices permanecen disponibles
// para búsquedas; el resto de los campos de cada registro se cifra en IndexedDB.
applyEncryptionMiddleware(db, claveCifrado, {
  fichas: NON_INDEXED_FIELDS,
  articulos: NON_INDEXED_FIELDS,
  papelera: NON_INDEXED_FIELDS,
  afirmaciones: NON_INDEXED_FIELDS,
  casos: NON_INDEXED_FIELDS,
  preguntas: NON_INDEXED_FIELDS,
  patologias: NON_INDEXED_FIELDS,
  sistemasPatologias: NON_INDEXED_FIELDS,
  estudiosArticulos: NON_INDEXED_FIELDS,
  conceptos: NON_INDEXED_FIELDS,
  preguntasEstudio: NON_INDEXED_FIELDS,
  objetivos: NON_INDEXED_FIELDS,
  documentosPdf: NON_INDEXED_FIELDS,
  bitacora: NON_INDEXED_FIELDS,
}, async () => {
  // Nunca borrar tablas ante una contraseña incorrecta o una configuración distinta.
  throw new Error('No se pudo verificar la contraseña de cifrado. Los datos locales se conservaron.')
})

db.version(1).stores({ fichas: 'id, modificada' })
db.version(2).stores({ articulos: 'id, modificada' })
db.version(3).stores({ papelera: 'id, tipo, registroId, motivo, fecha' })
db.version(4).stores({ afirmaciones: 'id, fichaId, estado, modificada' })
db.version(5).stores({
  casos: 'id, estado, modificada',
  preguntas: 'id, casoId, estado, modificada',
})

db.version(6).stores({
  casos: 'id, estado, modificada',
  preguntas: 'id, casoId, estado, modificada',
  patologias: 'id, sistemaId, nivelDesarrollo, modificada',
  sistemasPatologias: 'id, orden',
})

// Los nuevos campos bibliográficos son opcionales; esta versión conserva todos los registros anteriores.
db.version(7).stores({
  fichas: 'id, modificada',
  articulos: 'id, modificada',
  papelera: 'id, tipo, registroId, motivo, fecha',
  afirmaciones: 'id, fichaId, estado, modificada',
  casos: 'id, estado, modificada',
  preguntas: 'id, casoId, estado, modificada',
  patologias: 'id, nombre, sistemaId, nivelDesarrollo, modificada',
  sistemasPatologias: 'id, orden',
})

db.version(8).stores({
  fichas: 'id, modificada',
  articulos: 'id, modificada',
  papelera: 'id, tipo, registroId, motivo, fecha',
  afirmaciones: 'id, fichaId, estado, modificada',
  casos: 'id, estado, modificada',
  preguntas: 'id, casoId, estado, modificada',
  patologias: 'id, nombre, sistemaId, nivelDesarrollo, modificada',
  sistemasPatologias: 'id, orden',
  estudiosArticulos: 'id, articuloId, modificada',
  conceptos: 'id, modificada',
  preguntasEstudio: 'id, articuloId, estado, modificada',
})

db.version(9).stores({
  fichas: 'id, modificada',
  articulos: 'id, modificada',
  papelera: 'id, tipo, registroId, motivo, fecha',
  afirmaciones: 'id, fichaId, estado, modificada',
  casos: 'id, estado, modificada',
  preguntas: 'id, casoId, estado, modificada',
  patologias: 'id, nombre, sistemaId, nivelDesarrollo, modificada',
  sistemasPatologias: 'id, orden',
  estudiosArticulos: 'id, articuloId, modificada',
  conceptos: 'id, nombre, modificada',
  preguntasEstudio: 'id, articuloId, estado, modificada',
  objetivos: 'id, estado, modificada',
})

db.version(10).stores({
  fichas: 'id, modificada',
  articulos: 'id, modificada',
  papelera: 'id, tipo, registroId, motivo, fecha',
  afirmaciones: 'id, fichaId, estado, modificada',
  casos: 'id, estado, modificada',
  preguntas: 'id, casoId, estado, modificada',
  patologias: 'id, nombre, sistemaId, nivelDesarrollo, modificada',
  sistemasPatologias: 'id, orden',
  estudiosArticulos: 'id, articuloId, modificada',
  conceptos: 'id, nombre, modificada',
  preguntasEstudio: 'id, articuloId, estado, modificada',
  objetivos: 'id, estado, modificada',
  documentosPdf: 'id, articuloId, modificada',
})


// Versión 11: añade la tabla interna de configuración que utiliza dexie-encrypted.
// No elimina ni cambia los índices ni los registros existentes.
db.version(11).stores({})


// Versión 12: retira índices de campos de contenido para que también puedan cifrarse.
db.version(12).stores({
  fichas: 'id, modificada',
  articulos: 'id, modificada',
  papelera: 'id, tipo, registroId, motivo, fecha',
  afirmaciones: 'id, fichaId, estado, modificada',
  casos: 'id, estado, modificada',
  preguntas: 'id, casoId, estado, modificada',
  patologias: 'id, sistemaId, nivelDesarrollo, modificada',
  sistemasPatologias: 'id, orden',
  estudiosArticulos: 'id, articuloId, modificada',
  conceptos: 'id, modificada',
  preguntasEstudio: 'id, articuloId, estado, modificada',
  objetivos: 'id, estado, modificada',
  documentosPdf: 'id, articuloId, modificada',
})
.upgrade(async (tx) => {
  // Las versiones anteriores guardaban PDF como Blob. Convertirlos a bytes antes
  // de aplicar el middleware: el cifrado necesita un formato binario estable.
  const documentos = await tx.table('documentosPdf').toArray() as unknown as { id: string; contenido: Blob | Uint8Array }[]
  for (const documento of documentos) {
    if (documento.contenido instanceof Blob) {
      await tx.table('documentosPdf').put({
        ...documento,
        contenido: new Uint8Array(await documento.contenido.arrayBuffer()),
      })
    }
  }
})


// Versión 13: conserva la sal de derivación en IndexedDB para poder recuperar
// la configuración si se limpia accidentalmente el almacenamiento local del navegador.
// Esta tabla solo contiene la sal (no la contraseña ni la clave) y queda fuera del cifrado.
db.version(13).stores({
  fichas: 'id, modificada',
  articulos: 'id, modificada',
  papelera: 'id, tipo, registroId, motivo, fecha',
  afirmaciones: 'id, fichaId, estado, modificada',
  casos: 'id, estado, modificada',
  preguntas: 'id, casoId, estado, modificada',
  patologias: 'id, sistemaId, nivelDesarrollo, modificada',
  sistemasPatologias: 'id, orden',
  estudiosArticulos: 'id, articuloId, modificada',
  conceptos: 'id, modificada',
  preguntasEstudio: 'id, articuloId, estado, modificada',
  objetivos: 'id, estado, modificada',
  documentosPdf: 'id, articuloId, modificada',
  configuracionCifrado: 'id',
})


// Versión 14: bitácora opcional de estudio, cifrada junto al resto de datos personales.
db.version(14).stores({
  fichas: 'id, modificada',
  articulos: 'id, modificada',
  papelera: 'id, tipo, registroId, motivo, fecha',
  afirmaciones: 'id, fichaId, estado, modificada',
  casos: 'id, estado, modificada',
  preguntas: 'id, casoId, estado, modificada',
  patologias: 'id, sistemaId, nivelDesarrollo, modificada',
  sistemasPatologias: 'id, orden',
  estudiosArticulos: 'id, articuloId, modificada',
  conceptos: 'id, modificada',
  preguntasEstudio: 'id, articuloId, estado, modificada',
  objetivos: 'id, estado, modificada',
  documentosPdf: 'id, articuloId, modificada',
  configuracionCifrado: 'id',
  bitacora: 'id, fecha, articuloId, casoId, modificada',
})
