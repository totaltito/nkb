import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import { z } from 'zod'
import {
  db, estados, camposArticulo,
  type Afirmacion, type Articulo, type CampoArticulo, type Caso, type Ficha,
  type PreguntaCaso, type RegistroPapelera, type Patologia, type SistemaPatologias,
  type EstudioArticulo, type ConceptoEstudio, type PreguntaEstudio, type ObjetivoAprendizaje, type DocumentoPdf, type EntradaBitacora,
} from './db'

export class ErrorCopia extends Error {}

const comun = {
  id: z.string().min(1),
  origen: z.enum(['manual', 'articulo', 'ia']),
  estado: z.enum(estados),
  creada: z.string(),
  modificada: z.string(),
}
const esquemaFicha = z.object({ ...comun, titulo: z.string(), contenido: z.string() })
const textos = Object.fromEntries(
  camposArticulo.map(([k]) => [k, z.string()]),
) as Record<CampoArticulo, z.ZodString>
const esquemaCriterio = z.object({ nivel: z.enum(['sin-evaluar','baja','media','alta']), razon: z.string() })
const esquemaEvaluacion = z.object({
  pertinencia: esquemaCriterio, aporteEducativo: esquemaCriterio,
  calidadMetodologica: esquemaCriterio, actualidad: esquemaCriterio,
  aplicabilidadClinica: esquemaCriterio,
})
const esquemaArticulo = z.object({
  ...comun, ...textos, resumen: z.string().optional(), preguntasRelacionadas: z.array(z.string()).optional(),
  gruposBiblioteca: z.array(z.enum(['fundamental','reciente','clinica'])).optional(),
  areas: z.array(z.enum(['fisiologia','fisiopatologia','manifestaciones','diagnostico','tratamiento','farmacologia','enfermeria'])).optional(),
  intenciones: z.array(z.enum(['fundamentos','mecanismo','reciente','comparar','guias','estudios','casos'])).optional(),
  evaluacion: esquemaEvaluacion.optional(),
  historialCientifico: z.array(z.object({ id:z.string(), campo:z.enum(['titulo','autores','anio','revista','doi','pmid','url','resumen']), anterior:z.string(), nuevo:z.string(), fuente:z.string(), urlFuente:z.string().optional(), clasificacion:z.enum(['sin-clasificar','metadatos','ampliacion','cambio','contradiccion']).optional(), fecha:z.string(), estado:z.enum(['pendiente','aplicado','descartado']) })).optional(),
})
const esquemaCaso = z.object({
  id: z.string().min(1), titulo: z.string(), contexto: z.string(), objetivo: z.string(),
  estado: z.enum(['en-curso', 'pausado', 'completado']),
  etapaActual: z.number().int().min(1).max(6), versionRestaurada: z.boolean().optional(), creada: z.string(), modificada: z.string(),
})
const esquemaPregunta = z.object({
  id: z.string().min(1), casoId: z.string().min(1), texto: z.string(),
  categoria: z.enum(['fisiologia', 'fisiopatologia', 'farmacologia', 'diagnostico', 'tratamiento', 'cuidados', 'guias', 'revisiones', 'general']),
  estado: z.enum(['abierta', 'respondida', 'en-espera']), etapa: z.number().int().min(1).max(4).optional(), versionRestaurada: z.boolean().optional(), creada: z.string(), modificada: z.string(),
})
const esquemaPapelera = z.object({
  id: z.string().min(1),
  tipo: z.enum(['ficha', 'articulo']),
  registroId: z.string().min(1),
  motivo: z.enum(['conflicto-id', 'conflicto-doi', 'conflicto-pmid', 'version-anterior', 'eliminado']),
  fecha: z.string(),
  registro: z.union([esquemaFicha, esquemaArticulo]),
})

const esquemaPatologia = z.object({ id:z.string().min(1), nombre:z.string(), sistemaId:z.string(), descripcion:z.string(), nivelDesarrollo:z.enum(['basico','en-estudio','desarrollado']), relaciones:z.array(z.object({ id:z.string(), tipo:z.enum(['patologia','caso','articulo','concepto','modelo']), destinoId:z.string(), etiqueta:z.string(), origen:z.enum(['manual','sugerida']), verificacion:z.enum(['respaldada','pendiente']) })), creada:z.string(), modificada:z.string() })
const esquemaSistemaPatologias = z.object({ id:z.string(), nombre:z.string(), orden:z.number().int() })
const esquemaObjetivo = z.object({ id:z.string(), titulo:z.string(), descripcion:z.string(), estado:z.enum(['activo','pausado','completado']), relaciones:z.array(z.object({ tipo:z.enum(['patologia','caso','articulo','sistema']), destinoId:z.string(), etiqueta:z.string() })), creada:z.string(), modificada:z.string(), versionRestaurada:z.boolean().optional() })
const esquemaDocumentoPdf = z.object({ id:z.string(), titulo:z.string(), nombreArchivo:z.string(), mime:z.literal('application/pdf'), tamano:z.number().int().nonnegative(), articuloId:z.string().optional(), marcadores:z.array(z.object({id:z.string(),pagina:z.number().int().positive(),etiqueta:z.string(),creada:z.string()})), anotaciones:z.array(z.object({id:z.string(),pagina:z.number().int().positive(),texto:z.string(),fragmento:z.string().optional(),creada:z.string(),modificada:z.string()})), creada:z.string(), modificada:z.string(), versionRestaurada:z.boolean().optional(), archivo:z.string().regex(/^documentos-pdf\/\d+\.pdf$/) })

const esquemaBitacora = z.object({
  id:z.string(), fecha:z.string(), contenido:z.string(), duracionMin:z.number().int().min(1).max(600).optional(),
  articuloId:z.string().optional(), casoId:z.string().optional(), versionRestaurada:z.boolean().optional(),
  creada:z.string(), modificada:z.string(),
})
const esquemaManifiesto = z.object({
  formato: z.literal('nkb-respaldo'),
  versionFormato: z.literal(1),
  versionEsquema: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5), z.literal(6), z.literal(7), z.literal(8), z.literal(9), z.literal(10), z.literal(11), z.literal(12), z.literal(13), z.literal(14), z.literal(15), z.literal(16), z.literal(17)]),
  fecha: z.string(),
  conteos: z.object({
    fichas: z.number(),
    articulos: z.number().optional(),
    papelera: z.number().optional(),
    afirmaciones: z.number().optional(),
    casos: z.number().optional(),
    preguntas: z.number().optional(),
    patologias: z.number().optional(),
    sistemasPatologias: z.number().optional(),
    estudiosArticulos: z.number().optional(), conceptos: z.number().optional(), preguntasEstudio: z.number().optional(), objetivos: z.number().optional(), documentosPdf: z.number().optional(), bitacora: z.number().optional(),
  }),
  archivos: z.object({ 'datos.json': z.string() }).catchall(z.string()),
})
const esquemaDatos = z.object({
  fichas: z.array(esquemaFicha),
  articulos: z.array(esquemaArticulo).optional(),
  papelera: z.array(esquemaPapelera).optional(),
  afirmaciones: z.array(z.object({
    id: z.string().min(1), fichaId: z.string().optional(), texto: z.string(),
    naturaleza: z.enum(['extraccion', 'interpretacion']),
    estado: z.enum(['pendiente', 'revisada', 'validada']),
    respaldos: z.array(z.object({
      articuloId: z.string().optional(), ubicacion: z.string(), fragmento: z.string(),
      relacion: z.enum(['directa', 'indirecta', 'extrapolada', 'sin-respaldo']),
    })), creada: z.string(), modificada: z.string(),
  })).optional(),
  casos: z.array(esquemaCaso).optional(),
  preguntas: z.array(esquemaPregunta).optional(),
  patologias: z.array(esquemaPatologia).optional(),
  sistemasPatologias: z.array(esquemaSistemaPatologias).optional(),
  estudiosArticulos: z.array(z.object({ id:z.string(), articuloId:z.string(), seccionActual:z.string(), posicion:z.number(), sintesis:z.string(), apuntes:z.string(), etiquetas:z.array(z.string()), borradoresIA:z.array(z.object({id:z.string(),funcion:z.enum(['explicar','profundizar','comparar','relacionar','analizar','crear-apuntes']),contenido:z.string(),fecha:z.string(),estado:z.enum(['pendiente','integrado','descartado'])})).optional(), traduccion:z.object({texto:z.string(),servicio:z.enum(['deepl','libretranslate','otro']),fecha:z.string()}).optional(), modificada:z.string() })).optional(),
  conceptos: z.array(z.object({ id:z.string(), nombre:z.string(), explicacionPersonal:z.string(), articuloIds:z.array(z.string()), ubicaciones:z.array(z.object({ articuloId:z.string(), ubicacion:z.string() })), etiquetas:z.array(z.string()), creada:z.string(), modificada:z.string() })).optional(),
  preguntasEstudio: z.array(z.object({ id:z.string(), articuloId:z.string().optional(), texto:z.string(), estado:z.enum(['pendiente','en-revision','resuelta','descartada']), tipo:z.enum(['seleccion-multiple','respuesta-breve','razonamiento-clinico','fisiologia','aplicacion-enfermeria','caso-integrador']).optional(), opciones:z.array(z.object({id:z.string(),texto:z.string()})).optional(), respuestaCorrecta:z.string().optional(), respuestaEsperada:z.string().optional(), palabrasClave:z.array(z.string()).optional(), explicacion:z.string().optional(), casoId:z.string().optional(), patologiaId:z.string().optional(), historial:z.array(z.object({id:z.string(),respuesta:z.string(),resultado:z.enum(['correcta','requiere-revision','auto-revisada']),coincidencias:z.array(z.string()).optional(),fecha:z.string()})).optional(), intervaloDias:z.number().optional(), proximaRevision:z.string().optional(), creada:z.string(), modificada:z.string() })).optional(),
  objetivos: z.array(esquemaObjetivo).optional(),
  documentosPdf: z.array(esquemaDocumentoPdf).optional(),
  bitacora: z.array(esquemaBitacora).optional(),
})

async function huella(datos: Uint8Array) {
  const hash = await crypto.subtle.digest('SHA-256', datos)
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('')
}


const marcaProtegida = new TextEncoder().encode('NKBENC01')
const iteracionesDerivacion = 250000

async function derivarClave(password: string, salt: Uint8Array, uso: KeyUsage[]) {
  if (!crypto.subtle) throw new ErrorCopia('Este navegador no permite cifrar copias de seguridad.')
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name:'PBKDF2', salt, iterations:iteracionesDerivacion, hash:'SHA-256' },
    material,
    { name:'AES-GCM', length:256 },
    false,
    uso,
  )
}

export async function cifrarRespaldo(datos: Uint8Array, password: string) {
  if (password.length < 8) throw new ErrorCopia('La contraseña debe tener al menos 8 caracteres.')
  const salt=crypto.getRandomValues(new Uint8Array(16))
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const clave=await derivarClave(password,salt,['encrypt'])
  const cifrado=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},clave,datos))
  const salida=new Uint8Array(marcaProtegida.length+salt.length+iv.length+cifrado.length)
  salida.set(marcaProtegida,0);salida.set(salt,8);salida.set(iv,24);salida.set(cifrado,36)
  return salida
}

export async function descifrarRespaldo(datos: Uint8Array, password?: string) {
  if(datos.length<8||!marcaProtegida.every((b,i)=>datos[i]===b))return datos
  if(!password)throw new ErrorCopia('Esta copia está protegida. Introduce su contraseña para abrirla.')
  if(datos.length<52)throw new ErrorCopia('La copia protegida está incompleta o dañada.')
  const salt=datos.slice(8,24),iv=datos.slice(24,36),cifrado=datos.slice(36)
  try{
    const clave=await derivarClave(password,salt,['decrypt'])
    return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv},clave,cifrado))
  }catch{
    throw new ErrorCopia('Contraseña incorrecta o copia protegida dañada.')
  }
}

const normalizarDoi = (valor: string) => valor.trim().toLowerCase()
  .replace(/^https?:\/\/(dx\.)?doi\.org\//, '').replace(/^doi:\s*/, '')

async function actual() {
  const [fichas, articulos, papelera, afirmaciones, casos, preguntas, patologias, sistemasPatologias, estudiosArticulos, conceptos, preguntasEstudio, objetivos, documentosPdf, bitacora] = await Promise.all([
    db.fichas.toArray(), db.articulos.toArray(), db.papelera.toArray(),
    db.afirmaciones.toArray(), db.casos.toArray(), db.preguntas.toArray(),
    db.patologias.toArray(), db.sistemasPatologias.toArray(), db.estudiosArticulos.toArray(), db.conceptos.toArray(), db.preguntasEstudio.toArray(), db.objetivos.toArray(), db.documentosPdf.toArray(), db.bitacora.toArray(),
  ])
  return { fichas, articulos, papelera, afirmaciones, casos, preguntas, patologias, sistemasPatologias, estudiosArticulos, conceptos, preguntasEstudio, objetivos, documentosPdf: documentosPdf.map(({textoExtraido,...documento})=>documento), bitacora }
}

export async function crearPaqueteRespaldo(
  todo: {
    fichas: Ficha[]; articulos: Articulo[]; papelera: RegistroPapelera[];
    afirmaciones: Afirmacion[]; casos?: Caso[]; preguntas?: PreguntaCaso[];
    patologias?: Patologia[]; sistemasPatologias?: SistemaPatologias[];
    estudiosArticulos?: EstudioArticulo[]; conceptos?: ConceptoEstudio[]; preguntasEstudio?: PreguntaEstudio[]; objetivos?: ObjetivoAprendizaje[]; documentosPdf?: DocumentoPdf[]; bitacora?: EntradaBitacora[];
  },
  fecha = new Date().toISOString(),
) {
  const documentos = todo.documentosPdf ?? []
  const metadatosDocumentos = documentos.map((doc, i) => { const { contenido, ...meta } = doc; return { ...meta, archivo: `documentos-pdf/${i}.pdf` } })
  const { documentosPdf: _documentosPdf, ...datosBase } = todo
  const completo = { ...datosBase, casos: todo.casos ?? [], preguntas: todo.preguntas ?? [], patologias: todo.patologias ?? [], sistemasPatologias: todo.sistemasPatologias ?? [], estudiosArticulos: todo.estudiosArticulos ?? [], conceptos: todo.conceptos ?? [], preguntasEstudio: todo.preguntasEstudio ?? [], objetivos: todo.objetivos ?? [], documentosPdf: metadatosDocumentos, bitacora: todo.bitacora ?? [] }
  const datos = strToU8(JSON.stringify(completo))
  const manifiesto = {
    formato: 'nkb-respaldo',
    versionFormato: 1,
    versionEsquema: 17,
    fecha,
    conteos: {
      fichas: todo.fichas.length, articulos: todo.articulos.length,
      papelera: todo.papelera.length, afirmaciones: todo.afirmaciones.length,
      casos: completo.casos.length, preguntas: completo.preguntas.length,
      patologias: completo.patologias.length, sistemasPatologias: completo.sistemasPatologias.length,
      estudiosArticulos: completo.estudiosArticulos.length, conceptos: completo.conceptos.length, preguntasEstudio: completo.preguntasEstudio.length, objetivos: completo.objetivos.length, documentosPdf: documentos.length, bitacora: completo.bitacora.length,
    },
    archivos: { 'datos.json': await huella(datos), ...Object.fromEntries(await Promise.all(documentos.map(async (doc, i) => [`documentos-pdf/${i}.pdf`, await huella(new Uint8Array(doc.contenido))] as const))) },
  }
  const archivosZip: Record<string, Uint8Array> = { 'manifest.json': strToU8(JSON.stringify(manifiesto)), 'datos.json': datos }
  for (let i = 0; i < documentos.length; i++) archivosZip[`documentos-pdf/${i}.pdf`] = new Uint8Array(documentos[i].contenido)
  const zip = zipSync(archivosZip)
  return { zip, manifiesto }
}

export async function exportar(documentosIds: string[] = [], password?: string) {
  const todo = await db.transaction(
    'r', [db.fichas, db.articulos, db.papelera, db.afirmaciones, db.casos, db.preguntas, db.patologias, db.sistemasPatologias, db.estudiosArticulos, db.conceptos, db.preguntasEstudio, db.objetivos, db.documentosPdf, db.bitacora], actual,
  ) as Awaited<ReturnType<typeof actual>>
  const fecha = new Date().toISOString()
  const documentosSeleccionados = todo.documentosPdf.filter(doc => documentosIds.includes(doc.id))
  const { zip, manifiesto } = await crearPaqueteRespaldo({ ...todo, documentosPdf: documentosSeleccionados }, fecha)
  const nombre = `nkb-respaldo-${fecha.slice(0, 19).replace(/:/g, '-')}.zip`
  const archivo = password ? await cifrarRespaldo(zip,password) : zip
  const nombreFinal = password ? nombre.replace(/\\.zip$/,'.nkb.enc') : nombre
  const url = URL.createObjectURL(new Blob([archivo], { type: password ? 'application/octet-stream' : 'application/zip' }))
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombreFinal
  enlace.click()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
  return { nombre: nombreFinal, conteos: manifiesto.conteos, foto: JSON.stringify(todo) }
}

export async function leerCopia(archivo: File, password?: string) {
  const bytes = new Uint8Array(await archivo.arrayBuffer())
  const zip = unzipSync(await descifrarRespaldo(bytes,password))
  const m = zip['manifest.json']
  const datos = zip['datos.json']
  if (!m || !datos) throw new ErrorCopia('No es una copia de NKB.')
  const manifiesto = esquemaManifiesto.parse(JSON.parse(strFromU8(m)))
  if ((await huella(datos)) !== manifiesto.archivos['datos.json']) {
    throw new ErrorCopia('La copia está dañada o fue alterada.')
  }
  const leido = esquemaDatos.parse(JSON.parse(strFromU8(datos)))
  const fichas = leido.fichas as Ficha[]
  const articulos = (leido.articulos ?? null) as Articulo[] | null
  const papelera = (leido.papelera ?? []) as RegistroPapelera[]
  const afirmaciones = (leido.afirmaciones ?? []) as Afirmacion[]
  const casos = (leido.casos ?? []) as Caso[]
  const preguntas = (leido.preguntas ?? []) as PreguntaCaso[]
  const patologias = (leido.patologias ?? []) as Patologia[]
  const sistemasPatologias = (leido.sistemasPatologias ?? []) as SistemaPatologias[]
  const estudiosArticulos = (leido.estudiosArticulos ?? []) as EstudioArticulo[]
  const conceptos = (leido.conceptos ?? []) as ConceptoEstudio[]
  const preguntasEstudio = (leido.preguntasEstudio ?? []) as PreguntaEstudio[]
  const objetivos = (leido.objetivos ?? []) as ObjetivoAprendizaje[]
  const bitacora = (leido.bitacora ?? []) as EntradaBitacora[]
  const documentosMeta = leido.documentosPdf ?? []
  const documentosPdf: DocumentoPdf[] = []
  for (const meta of documentosMeta) {
    const bytes = zip[meta.archivo]
    if (!bytes || (await huella(bytes)) !== manifiesto.archivos[meta.archivo]) throw new ErrorCopia('Un documento PDF está dañado o no coincide con su huella.')
    const { archivo: _archivo, ...registro } = meta
    documentosPdf.push({ ...registro, contenido: new Uint8Array(bytes) })
  }
  const sinRepetir = (l: { id: string }[]) => new Set(l.map((x) => x.id)).size === l.length
  const idsArticulos = new Set((articulos ?? []).map(a => a.id))
  if (
    (manifiesto.versionEsquema >= 2 && !articulos) ||
    (manifiesto.versionEsquema >= 3 && !leido.papelera) ||
    (manifiesto.versionEsquema >= 4 && !leido.afirmaciones) ||
    (manifiesto.versionEsquema >= 5 && (!leido.casos || !leido.preguntas)) ||
    (manifiesto.versionEsquema >= 8 && (!leido.patologias || !leido.sistemasPatologias)) ||
    (manifiesto.versionEsquema >= 10 && (!leido.estudiosArticulos || !leido.conceptos || !leido.preguntasEstudio)) ||
    (manifiesto.versionEsquema >= 12 && !leido.objetivos) ||
    (manifiesto.versionEsquema >= 13 && !leido.documentosPdf) ||
    (manifiesto.versionEsquema >= 17 && !leido.bitacora) ||
    fichas.length !== manifiesto.conteos.fichas ||
    (articulos?.length ?? 0) !== (manifiesto.conteos.articulos ?? 0) ||
    (manifiesto.versionEsquema >= 3 && papelera.length !== (manifiesto.conteos.papelera ?? -1)) ||
    (manifiesto.versionEsquema >= 4 && afirmaciones.length !== (manifiesto.conteos.afirmaciones ?? -1)) ||
    (manifiesto.versionEsquema >= 5 && (
      casos.length !== (manifiesto.conteos.casos ?? -1) ||
      preguntas.length !== (manifiesto.conteos.preguntas ?? -1)
    )) ||
    (manifiesto.versionEsquema >= 8 && (patologias.length !== (manifiesto.conteos.patologias ?? -1) || sistemasPatologias.length !== (manifiesto.conteos.sistemasPatologias ?? -1))) ||
    (manifiesto.versionEsquema >= 10 && (estudiosArticulos.length !== (manifiesto.conteos.estudiosArticulos ?? -1) || conceptos.length !== (manifiesto.conteos.conceptos ?? -1) || preguntasEstudio.length !== (manifiesto.conteos.preguntasEstudio ?? -1))) ||
    (manifiesto.versionEsquema >= 12 && objetivos.length !== (manifiesto.conteos.objetivos ?? -1)) ||
    (manifiesto.versionEsquema >= 13 && documentosPdf.length !== (manifiesto.conteos.documentosPdf ?? -1)) ||
    (manifiesto.versionEsquema >= 17 && bitacora.length !== (manifiesto.conteos.bitacora ?? -1)) ||
    !sinRepetir(fichas) || !sinRepetir(articulos ?? []) || !sinRepetir(papelera) ||
    !sinRepetir(afirmaciones) || !sinRepetir(casos) || !sinRepetir(preguntas) || !sinRepetir(patologias) || !sinRepetir(sistemasPatologias) || !sinRepetir(estudiosArticulos) || !sinRepetir(conceptos) || !sinRepetir(preguntasEstudio) || !sinRepetir(objetivos) || !sinRepetir(documentosPdf) || !sinRepetir(bitacora) ||
    preguntas.some((p) => !casos.some((c) => c.id === p.casoId)) ||
    (manifiesto.versionEsquema >= 13 && documentosPdf.some(d => d.articuloId && !idsArticulos.has(d.articuloId))) ||
    (manifiesto.versionEsquema >= 10 && (
      estudiosArticulos.some(e => !idsArticulos.has(e.articuloId)) ||
      conceptos.some(c => c.articuloIds.some(id => !idsArticulos.has(id)) || c.ubicaciones.some(u => !idsArticulos.has(u.articuloId))) ||
      preguntasEstudio.some(p => (p.articuloId && !idsArticulos.has(p.articuloId)) || (p.casoId && !casos.some(c => c.id === p.casoId)) || (p.patologiaId && !patologias.some(x => x.id === p.patologiaId)))
    ))
  ) {
    throw new ErrorCopia('El contenido de la copia no coincide.')
  }
  return { fecha: manifiesto.fecha, fichas, articulos, papelera, afirmaciones, casos, preguntas, patologias, sistemasPatologias, estudiosArticulos, conceptos, preguntasEstudio, objetivos, documentosPdf, bitacora }
}

type Registro = { id: string; modificada: string }

export function comparar<T extends Registro>(telefono: T[], copia: T[]) {
  const actuales = new Map(telefono.map((x) => [x.id, x]))
  const enCopia = new Set(copia.map((x) => x.id))
  const nuevas: T[] = []
  const cambian: { copia: T; telefono: T }[] = []
  let iguales = 0
  for (const x of copia) {
    const a = actuales.get(x.id)
    if (!a) nuevas.push(x)
    else if ((Object.keys(x) as (keyof T)[]).every((k) => a[k] === x[k])) iguales++
    else cambian.push({ copia: x, telefono: a })
  }
  return { nuevas, cambian, iguales, soloTelefono: telefono.filter((x) => !enCopia.has(x.id)) }
}

export async function planificar(copia: Awaited<ReturnType<typeof leerCopia>>) {
  const hoy = await actual()
  return {
    fichas: comparar(hoy.fichas, copia.fichas),
    articulos: copia.articulos ? comparar(hoy.articulos, copia.articulos) : null,
    casos: comparar(hoy.casos, copia.casos),
    preguntas: comparar(hoy.preguntas, copia.preguntas),
    patologias: comparar(hoy.patologias, copia.patologias),
    objetivos: comparar(hoy.objetivos, copia.objetivos ?? []),
    documentosPdf: comparar(hoy.documentosPdf.map(({contenido,...x})=>x), (copia.documentosPdf ?? []).map(({contenido,...x})=>x)),
    bitacora: comparar(hoy.bitacora, copia.bitacora ?? []),
  }
}

function archivar(
  tipo: 'ficha' | 'articulo',
  registro: Ficha | Articulo,
  motivo: RegistroPapelera['motivo'],
): RegistroPapelera {
  return {
    id: crypto.randomUUID(), tipo, registroId: registro.id, motivo,
    fecha: new Date().toISOString(), registro,
  }
}

type ResultadoRestauracion = {
  objetivosNuevos: number; objetivosEnConflicto: number; documentosPdfNuevos: number; documentosPdfEnConflicto: number; bitacoraNuevas: number; bitacoraEnConflicto: number;
  fichasNuevas: number; fichasEnConflicto: number; articulosNuevos: number;
  articulosEnConflicto: number; versionesGuardadas: number; afirmacionesNuevas: number;
  casosNuevos: number; casosEnConflicto: number; preguntasNuevas: number; preguntasEnConflicto: number;
}


function serializarEstable(valor: unknown): string {
  if (Array.isArray(valor)) return `[${valor.map(serializarEstable).join(',')}]`
  if (valor && typeof valor === 'object') {
    const registro = valor as Record<string, unknown>
    const campos = Object.keys(registro).filter(clave => registro[clave] !== undefined).sort()
    return `{${campos.map(clave => `${JSON.stringify(clave)}:${serializarEstable(registro[clave])}`).join(',')}}`
  }
  return JSON.stringify(valor) ?? 'null'
}

export async function restaurar(copia: Awaited<ReturnType<typeof leerCopia>>, foto: string): Promise<ResultadoRestauracion> {
  const resultado = await db.transaction(
    'rw', [db.fichas, db.articulos, db.papelera, db.afirmaciones, db.casos, db.preguntas, db.patologias, db.sistemasPatologias, db.estudiosArticulos, db.conceptos, db.preguntasEstudio, db.objetivos, db.documentosPdf, db.bitacora],
    async () => {
      const estadoActual = await actual()
      let estadoEsperado: Record<string, unknown>
      try { estadoEsperado = JSON.parse(foto) as Record<string, unknown> } catch { estadoEsperado = {} }
      const esperado = {
        ...estadoEsperado,
        afirmaciones: estadoEsperado.afirmaciones ?? [],
        casos: estadoEsperado.casos ?? [],
        preguntas: estadoEsperado.preguntas ?? [],
        patologias: estadoEsperado.patologias ?? [], sistemasPatologias: estadoEsperado.sistemasPatologias ?? [],
        estudiosArticulos: estadoEsperado.estudiosArticulos ?? [], conceptos: estadoEsperado.conceptos ?? [], preguntasEstudio: estadoEsperado.preguntasEstudio ?? [], objetivos: estadoEsperado.objetivos ?? [], documentosPdf: estadoEsperado.documentosPdf ?? [], bitacora: estadoEsperado.bitacora ?? [],
      }
      if (serializarEstable(esperado) !== serializarEstable(estadoActual)) {
        throw new ErrorCopia('Los datos cambiaron. Guarda la copia actual y vuelve a elegir el archivo.')
      }

      const fichasActuales = await db.fichas.toArray()
      const idsFichas = new Set(fichasActuales.map((f) => f.id))
      const fichasNuevas: Ficha[] = []
      const archivosNuevos: RegistroPapelera[] = []
      for (const f of copia.fichas) {
        if (idsFichas.has(f.id)) archivosNuevos.push(archivar('ficha', f, 'conflicto-id'))
        else { fichasNuevas.push(f); idsFichas.add(f.id) }
      }
      await db.fichas.bulkAdd(fichasNuevas)

      let articulosNuevos = 0
      let articulosEnConflicto = 0
      const mapaArticulos = new Map<string, string>()
      if (copia.articulos) {
        const articulosActuales = await db.articulos.toArray()
        const ids = new Set(articulosActuales.map((a) => a.id))
        const dois = new Set(articulosActuales.map((a) => normalizarDoi(a.doi)).filter(Boolean))
        const pmids = new Set(articulosActuales.map((a) => a.pmid.trim()).filter(Boolean))
        const aceptados: Articulo[] = []
        for (const a of copia.articulos) {
          const doi = normalizarDoi(a.doi)
          const pmid = a.pmid.trim()
          let motivo: RegistroPapelera['motivo'] | null = null
          if (ids.has(a.id)) motivo = 'conflicto-id'
          else if (doi && dois.has(doi)) motivo = 'conflicto-doi'
          else if (pmid && pmids.has(pmid)) motivo = 'conflicto-pmid'
          if (motivo) {
            const relacionado = motivo === 'conflicto-doi' && doi ? articulosActuales.find(x=>normalizarDoi(x.doi)===doi)
              : motivo === 'conflicto-pmid' && pmid ? articulosActuales.find(x=>x.pmid.trim()===pmid)
              : articulosActuales.find(x=>x.id===a.id)
            mapaArticulos.set(a.id, relacionado?.id ?? a.id)
            archivosNuevos.push(archivar('articulo', a, motivo)); articulosEnConflicto++; continue
          }
          mapaArticulos.set(a.id, a.id)
          aceptados.push(a); ids.add(a.id)
          if (doi) dois.add(doi)
          if (pmid) pmids.add(pmid)
        }
        await db.articulos.bulkAdd(aceptados)
        articulosNuevos = aceptados.length
      }

      const papeleraActual = await db.papelera.toArray()
      const firma = (p: RegistroPapelera) =>
        JSON.stringify({ tipo: p.tipo, registroId: p.registroId, motivo: p.motivo, registro: p.registro })
      const firmasExistentes = new Set(papeleraActual.map(firma))
      const idsPapelera = new Set(papeleraActual.map((p) => p.id))
      const nuevosUnicos = new Map<string, RegistroPapelera>()
      for (const p of [...(copia.papelera ?? []), ...archivosNuevos]) {
        const clave = firma(p)
        if (!firmasExistentes.has(clave)) {
          const id = idsPapelera.has(p.id) ? crypto.randomUUID() : p.id
          const guardable = { ...p, id }
          nuevosUnicos.set(id, guardable)
          idsPapelera.add(id); firmasExistentes.add(clave)
        }
      }
      await db.papelera.bulkAdd([...nuevosUnicos.values()])

      const afirmacionesActuales = await db.afirmaciones.toArray()
      const idsAfirmaciones = new Set(afirmacionesActuales.map((a) => a.id))
      const nuevasAfirmaciones: Afirmacion[] = []
      for (const a of copia.afirmaciones ?? []) {
        if (!idsAfirmaciones.has(a.id)) { nuevasAfirmaciones.push(a); idsAfirmaciones.add(a.id) }
        else {
          const existente = afirmacionesActuales.find((x) => x.id === a.id)
          if (existente && JSON.stringify(existente) !== JSON.stringify(a)) {
            nuevasAfirmaciones.push({ ...a, id: crypto.randomUUID() })
          }
        }
      }
      await db.afirmaciones.bulkAdd(nuevasAfirmaciones)

      const casosActuales = await db.casos.toArray()
      const casosPorId = new Map(casosActuales.map((c) => [c.id, c]))
      const casosNuevos: Caso[] = []
      const mapaCasos = new Map<string, string>()
      let casosEnConflicto = 0
      for (const c of copia.casos ?? []) {
        const existente = casosPorId.get(c.id)
        if (!existente) {
          casosNuevos.push(c)
          casosPorId.set(c.id, c)
          mapaCasos.set(c.id, c.id)
        } else if (JSON.stringify(existente) === JSON.stringify(c)) {
          mapaCasos.set(c.id, c.id)
        } else {
          const idAlternativo = crypto.randomUUID()
          casosNuevos.push({ ...c, id: idAlternativo, versionRestaurada: true })
          mapaCasos.set(c.id, idAlternativo)
          casosEnConflicto++
        }
      }
      await db.casos.bulkAdd(casosNuevos)

      const preguntasActuales = await db.preguntas.toArray()
      const preguntasPorId = new Map(preguntasActuales.map((p) => [p.id, p]))
      const preguntasNuevas: PreguntaCaso[] = []
      let preguntasEnConflicto = 0
      for (const p of copia.preguntas ?? []) {
        const candidata = { ...p, casoId: mapaCasos.get(p.casoId) ?? p.casoId }
        const existente = preguntasPorId.get(p.id)
        if (!existente) {
          preguntasNuevas.push(candidata)
          preguntasPorId.set(candidata.id, candidata)
        } else if (JSON.stringify(existente) !== JSON.stringify(candidata)) {
          const alternativa = { ...candidata, id: crypto.randomUUID(), versionRestaurada: true }
          preguntasNuevas.push(alternativa)
          preguntasEnConflicto++
        }
      }
      await db.preguntas.bulkAdd(preguntasNuevas)

      const sistemasActuales = new Set((await db.sistemasPatologias.toArray()).map(x => x.id))
      await db.sistemasPatologias.bulkAdd((copia.sistemasPatologias ?? []).filter(x => !sistemasActuales.has(x.id)))
      const patologiasActuales = new Map((await db.patologias.toArray()).map(x => [x.id, x]))
      const nuevasPatologias: Patologia[] = []
      for (const p of copia.patologias ?? []) {
        const existente = patologiasActuales.get(p.id)
        if (!existente) { nuevasPatologias.push(p); patologiasActuales.set(p.id, p) }
        else if (JSON.stringify(existente) !== JSON.stringify(p)) nuevasPatologias.push({ ...p, id: crypto.randomUUID(), relaciones: p.relaciones.map(r => ({ ...r, id: crypto.randomUUID() })) })
      }
      await db.patologias.bulkAdd(nuevasPatologias)

      const agregarConservador = async <T extends { id: string }>(tabla: import('dexie').Table<T, string>, elementos: T[]) => {
        const existentes = new Set((await tabla.toArray()).map(x => x.id))
        const nuevos = elementos.filter(x => !existentes.has(x.id))
        if (nuevos.length) await tabla.bulkAdd(nuevos)
      }
      await agregarConservador(db.estudiosArticulos, copia.estudiosArticulos ?? [])
      await agregarConservador(db.conceptos, copia.conceptos ?? [])
      await agregarConservador(db.preguntasEstudio, copia.preguntasEstudio ?? [])
      const objetivosActuales = new Map((await db.objetivos.toArray()).map(x => [x.id, x]))
      const objetivosNuevos: ObjetivoAprendizaje[] = []
      let objetivosEnConflicto = 0
      for (const objetivo of copia.objetivos ?? []) {
        const existente = objetivosActuales.get(objetivo.id)
        if (!existente) objetivosNuevos.push(objetivo)
        else if (JSON.stringify(existente) !== JSON.stringify(objetivo)) {
          objetivosNuevos.push({ ...objetivo, id: crypto.randomUUID(), versionRestaurada: true })
          objetivosEnConflicto++
        }
      }
      if (objetivosNuevos.length) await db.objetivos.bulkAdd(objetivosNuevos)
      const documentosActuales = new Map((await db.documentosPdf.toArray()).map(x => [x.id, x]))
      const documentosPdfNuevos: DocumentoPdf[] = []
      let documentosPdfEnConflicto = 0
      for (const documento of copia.documentosPdf ?? []) {
        const existente = documentosActuales.get(documento.id)
        if (!existente) documentosPdfNuevos.push(documento)
        else if (existente.modificada !== documento.modificada || existente.tamano !== documento.tamano || existente.titulo !== documento.titulo) {
          documentosPdfNuevos.push({ ...documento, id: crypto.randomUUID(), versionRestaurada: true })
          documentosPdfEnConflicto++
        }
      }
      if (documentosPdfNuevos.length) await db.documentosPdf.bulkAdd(documentosPdfNuevos)

      const bitacoraActual = new Map((await db.bitacora.toArray()).map(x => [x.id, x]))
      const bitacoraNuevas: EntradaBitacora[] = []
      let bitacoraEnConflicto = 0
      for (const entrada of copia.bitacora ?? []) {
        const candidata = { ...entrada, articuloId: entrada.articuloId ? (mapaArticulos.get(entrada.articuloId) ?? entrada.articuloId) : undefined, casoId: entrada.casoId ? (mapaCasos.get(entrada.casoId) ?? entrada.casoId) : undefined }
        const existente = bitacoraActual.get(candidata.id)
        if (!existente) bitacoraNuevas.push(candidata)
        else if (JSON.stringify(existente) !== JSON.stringify(candidata)) {
          bitacoraNuevas.push({ ...candidata, id: crypto.randomUUID(), versionRestaurada: true })
          bitacoraEnConflicto++
        }
      }
      if (bitacoraNuevas.length) await db.bitacora.bulkAdd(bitacoraNuevas)

      return {
        bitacoraNuevas: bitacoraNuevas.length,
        bitacoraEnConflicto,
        objetivosNuevos: objetivosNuevos.length,
        documentosPdfNuevos: documentosPdfNuevos.length,
        documentosPdfEnConflicto,
        objetivosEnConflicto,
        fichasNuevas: fichasNuevas.length,
        fichasEnConflicto: copia.fichas.length - fichasNuevas.length,
        articulosNuevos, articulosEnConflicto,
        versionesGuardadas: nuevosUnicos.size,
        afirmacionesNuevas: nuevasAfirmaciones.length,
        casosNuevos: casosNuevos.length,
        casosEnConflicto,
        preguntasNuevas: preguntasNuevas.length,
        preguntasEnConflicto,
      }
    },
  )
  return resultado as ResultadoRestauracion
}
