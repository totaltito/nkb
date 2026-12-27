import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { strToU8, unzipSync, zipSync } from 'fflate'
import { comparar, crearPaqueteRespaldo, leerCopia, restaurar, cifrarRespaldo, descifrarRespaldo } from '../src/respaldo'
import { db, type Articulo, type Caso, type PreguntaCaso, type RegistroPapelera, type EntradaBitacora } from '../src/db'
import { recuperarRegistro } from '../src/Papelera'

beforeEach(async () => {
  await db.open()
  await db.documentosPdf.clear()
  await db.objetivos.clear()
  await db.bitacora.clear()
})

async function crearArchivo(
  datos: { fichas: unknown[]; articulos?: unknown[]; papelera?: unknown[]; afirmaciones?: unknown[]; casos?: unknown[]; preguntas?: unknown[] },
  versionEsquema = 2,
) {
  const bytes = strToU8(JSON.stringify(datos))
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  const hash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
  const conteos: Record<string, number> = { fichas: datos.fichas.length }
  if (versionEsquema >= 2) conteos.articulos = datos.articulos?.length ?? 0
  if (versionEsquema >= 3) conteos.papelera = datos.papelera?.length ?? 0
  if (versionEsquema >= 4) conteos.afirmaciones = datos.afirmaciones?.length ?? 0
  if (versionEsquema >= 5) { conteos.casos = datos.casos?.length ?? 0; conteos.preguntas = datos.preguntas?.length ?? 0 }
  const manifiesto = {
    formato: 'nkb-respaldo',
    versionFormato: 1,
    versionEsquema,
    fecha: '2026-12-26T12:00:00.000Z',
    conteos,
    archivos: { 'datos.json': hash },
  }
  const zip = zipSync({
    'manifest.json': strToU8(JSON.stringify(manifiesto)),
    'datos.json': bytes,
  })
  return new File([zip], 'respaldo.zip', { type: 'application/zip' })
}

const ficha = {
  id: 'ficha-1',
  origen: 'manual',
  estado: 'pendiente',
  creada: '2026-12-26T10:00:00.000Z',
  modificada: '2026-12-26T11:00:00.000Z',
  titulo: 'Estenosis mitral',
  contenido: 'Contenido de prueba',
}

describe('comparar registros de biblioteca', () => {
  it('identifica registros nuevos, iguales y exclusivos del teléfono', () => {
    const telefono = [
      { id: 'igual', titulo: 'Igual', modificada: '2026-01-01' },
      { id: 'local', titulo: 'Solo teléfono', modificada: '2026-01-02' },
    ]
    const copia = [
      { id: 'igual', titulo: 'Igual', modificada: '2026-01-01' },
      { id: 'nuevo', titulo: 'Solo copia', modificada: '2026-01-03' },
    ]
    const resultado = comparar(telefono, copia)
    expect(resultado.iguales).toBe(1)
    expect(resultado.nuevas.map((x) => x.id)).toEqual(['nuevo'])
    expect(resultado.cambian).toHaveLength(0)
    expect(resultado.soloTelefono.map((x) => x.id)).toEqual(['local'])
  })

  it('detecta versiones diferentes del mismo registro', () => {
    const telefono = [{ id: 'a', titulo: 'Versión teléfono', modificada: '2026-01-02' }]
    const copia = [{ id: 'a', titulo: 'Versión copia', modificada: '2026-01-01' }]
    const resultado = comparar(telefono, copia)
    expect(resultado.cambian).toHaveLength(1)
    expect(resultado.cambian[0].telefono.titulo).toBe('Versión teléfono')
    expect(resultado.cambian[0].copia.titulo).toBe('Versión copia')
  })
})

describe('leer copia de seguridad', () => {
  it('acepta un ZIP válido y devuelve sus fichas', async () => {
    const archivo = await crearArchivo({ fichas: [ficha], articulos: [] })
    const resultado = await leerCopia(archivo)
    expect(resultado.fichas).toEqual([ficha])
    expect(resultado.articulos).toEqual([])
  })

  it('rechaza una copia cuyo contenido no coincide con la huella', async () => {
    const archivo = await crearArchivo({ fichas: [ficha], articulos: [] })
    const zipBytes = new Uint8Array(await archivo.arrayBuffer())
    const { unzipSync } = await import('fflate')
    const archivos = unzipSync(zipBytes)
    archivos['datos.json'] = strToU8(JSON.stringify({ fichas: [], articulos: [] }))
    const zipAlterado = zipSync(archivos)
    const archivoAlterado = new File([zipAlterado], 'alterado.zip')
    await expect(leerCopia(archivoAlterado)).rejects.toThrow('La copia está dañada o fue alterada.')
  })

  it('rechaza fichas con identificadores repetidos', async () => {
    const archivo = await crearArchivo({ fichas: [ficha, ficha], articulos: [] })
    await expect(leerCopia(archivo)).rejects.toThrow('El contenido de la copia no coincide.')
  })

  it('exporta el esquema 17 incluyendo entorno de estudio y clasificación científica y patologías, casos, preguntas, afirmaciones y elementos anteriores', async () => {
    const archivada: RegistroPapelera = {
      id: 'papelera-exportada',
      tipo: 'ficha',
      registroId: 'ficha-antigua',
      motivo: 'eliminado',
      fecha: '2026-12-25T10:00:00.000Z',
      registro: { ...ficha, id: 'ficha-antigua' },
    }
    const { zip, manifiesto } = await crearPaqueteRespaldo(
      { fichas: [ficha], articulos: [articulo({ id: 'articulo-exportado' })], papelera: [archivada], afirmaciones: [] },
      '2026-12-26T12:00:00.000Z',
    )
    expect(manifiesto.versionEsquema).toBe(17)
    expect(manifiesto.conteos).toEqual({ fichas: 1, articulos: 1, papelera: 1, afirmaciones: 0, casos: 0, preguntas: 0, patologias: 0, sistemasPatologias: 0, estudiosArticulos: 0, conceptos: 0, preguntasEstudio: 0, objetivos: 0, documentosPdf: 0, bitacora: 0 })
    const leido = await leerCopia(new File([zip], 'respaldo-exportado.zip'))
    expect(leido.fichas).toEqual([ficha])
    expect(leido.articulos).toHaveLength(1)
    expect(leido.papelera).toEqual([archivada])
    expect(leido.afirmaciones).toEqual([])
  })



  it('respalda y restaura los datos del entorno de estudio, conceptos y preguntas', async () => {
    const estudio = { id:'articulo-1', articuloId:'articulo-1', seccionActual:'resultados', posicion:45, sintesis:'Síntesis propia', apuntes:'Mi observación', etiquetas:['hemodinamica'], modificada:'2026-12-27T10:00:00.000Z' }
    const concepto = { id:'concepto-1', nombre:'Precarga', explicacionPersonal:'Volumen de llenado ventricular.', articuloIds:['articulo-1'], ubicaciones:[{articuloId:'articulo-1',ubicacion:'Resultados'}], etiquetas:['fisiologia'], creada:'2026-12-27T09:00:00.000Z', modificada:'2026-12-27T10:00:00.000Z' }
    const preguntaEstudio = { id:'pregunta-estudio-1', articuloId:'articulo-1', texto:'¿Cómo cambia la presión auricular?', estado:'pendiente' as const, creada:'2026-12-27T09:00:00.000Z', modificada:'2026-12-27T10:00:00.000Z' }
    const { zip } = await crearPaqueteRespaldo({
      fichas:[], articulos:[articulo()], papelera:[], afirmaciones:[],
      estudiosArticulos:[estudio], conceptos:[concepto], preguntasEstudio:[preguntaEstudio],
    })
    const leido = await leerCopia(new File([zip], 'entorno-estudio.zip'))
    expect(leido.estudiosArticulos).toEqual([estudio])
    expect(leido.conceptos).toEqual([concepto])
    expect(leido.preguntasEstudio).toEqual([preguntaEstudio])
  })

  it('respalda PDF seleccionados con huella, marcadores y anotaciones y los restaura', async () => {
    const bytes = new Blob(['%PDF-1.4\\nDocumento de prueba'], { type:'application/pdf' })
    const documento = {
      id:'pdf-1', titulo:'Artículo guardado', nombreArchivo:'articulo.pdf', mime:'application/pdf' as const,
      tamano:bytes.size, contenido:new Uint8Array(await bytes.arrayBuffer()), articuloId:'articulo-1',
      marcadores:[{id:'m1',pagina:2,etiqueta:'Métodos',creada:'2026-12-27T10:00:00.000Z'}],
      anotaciones:[{id:'n1',pagina:3,texto:'Revisar este resultado',fragmento:'El gradiente medio disminuyó.',creada:'2026-12-27T10:00:00.000Z',modificada:'2026-12-27T10:00:00.000Z'}],
      creada:'2026-12-27T09:00:00.000Z', modificada:'2026-12-27T10:00:00.000Z',
    }
    const {zip,manifiesto}=await crearPaqueteRespaldo({
      fichas:[],articulos:[articulo()],papelera:[],afirmaciones:[],documentosPdf:[documento],
    })
    expect(manifiesto.versionEsquema).toBe(17)
    expect(manifiesto.conteos.documentosPdf).toBe(1)
    const copia=await leerCopia(new File([zip],'pdfs.zip'))
    expect(copia.documentosPdf).toHaveLength(1)
    expect(await new Blob([copia.documentosPdf[0].contenido]).text()).toContain('%PDF-1.4')
    expect(copia.documentosPdf[0].marcadores).toEqual(documento.marcadores)
    expect(copia.documentosPdf[0].textoExtraido).toBeUndefined()
    expect(copia.documentosPdf[0].anotaciones).toEqual(documento.anotaciones)

    await db.open()
    await db.transaction('rw', db.fichas, db.articulos, db.papelera, db.afirmaciones, db.casos, db.preguntas, db.patologias, db.sistemasPatologias, db.estudiosArticulos, db.conceptos, db.preguntasEstudio, db.objetivos, db.documentosPdf, async () => {
      await db.fichas.clear(); await db.articulos.clear(); await db.papelera.clear(); await db.afirmaciones.clear()
      await db.casos.clear(); await db.preguntas.clear(); await db.patologias.clear(); await db.sistemasPatologias.clear()
      await db.estudiosArticulos.clear(); await db.conceptos.clear(); await db.preguntasEstudio.clear(); await db.objetivos.clear(); await db.documentosPdf.clear()
    })
    const foto=JSON.stringify({
      fichas:[],articulos:[],papelera:[],afirmaciones:[],casos:[],preguntas:[],patologias:[],
      sistemasPatologias:[],estudiosArticulos:[],conceptos:[],preguntasEstudio:[],objetivos:[],documentosPdf:[],
    })
    const resultado=await restaurar(copia,foto)
    expect(resultado.documentosPdfNuevos).toBe(1)
    expect((await db.documentosPdf.get('pdf-1'))?.titulo).toBe('Artículo guardado')
  })

  it('conserva la estructura y el historial de preguntas interactivas en el respaldo', async () => {
    const pregunta = {
      id:'pregunta-interactiva-1',articuloId:'articulo-1',casoId:'caso-evaluacion',patologiaId:'patologia-evaluacion',
      texto:'¿Qué ocurre con el llenado ventricular en la estenosis mitral?',estado:'pendiente' as const,
      tipo:'seleccion-multiple' as const,
      opciones:[{id:'a',texto:'Aumenta el paso mitral'},{id:'b',texto:'Se dificulta el llenado'}],
      respuestaCorrecta:'b',respuestaEsperada:'El flujo diastólico se ve limitado por el orificio estrecho.',
      palabrasClave:['diástole','gradiente'],explicacion:'El estrechamiento aumenta la resistencia al flujo.',
      historial:[{id:'intento-1',respuesta:'Aumenta el paso',resultado:'requiere-revision' as const,coincidencias:[],fecha:'2026-12-27T10:00:00.000Z'}],intervaloDias:1,proximaRevision:'2026-12-28T10:00:00.000Z',
      creada:'2026-12-27T09:00:00.000Z',modificada:'2026-12-27T10:00:00.000Z',
    }
    const caso = {id:'caso-evaluacion',titulo:'Caso mitral',contexto:'',objetivo:'',estado:'en-curso' as const,etapaActual:1,creada:'2026-12-27T08:00:00.000Z',modificada:'2026-12-27T08:00:00.000Z'}
    const patologia = {id:'patologia-evaluacion',nombre:'Estenosis mitral',sistemaId:'cardiovascular',descripcion:'',nivelDesarrollo:'basico' as const,relaciones:[],creada:'2026-12-27T08:00:00.000Z',modificada:'2026-12-27T08:00:00.000Z'}
    const {zip}=await crearPaqueteRespaldo({
      fichas:[],articulos:[articulo()],papelera:[],afirmaciones:[],
      casos:[caso],preguntas:[],patologias:[patologia],sistemasPatologias:[],
      preguntasEstudio:[pregunta],
    })
    const copia=await leerCopia(new File([zip],'autoevaluacion.zip'))
    expect(copia.preguntasEstudio?.[0]).toMatchObject({
      tipo:'seleccion-multiple',respuestaCorrecta:'b',intervaloDias:1,proximaRevision:'2026-12-28T10:00:00.000Z',casoId:'caso-evaluacion',
      patologiaId:'patologia-evaluacion',historial:[{resultado:'requiere-revision'}],
    })
    expect(copia.preguntasEstudio?.[0].opciones).toHaveLength(2)
  })

  it('cifra y descifra una copia con contraseña sin guardarla en el archivo', async () => {
    const original = new Uint8Array([78,75,66,1,2,3,4,5])
    const protegida = await cifrarRespaldo(original,'clave-segura-123')
    expect(protegida.slice(0,8)).toEqual(new TextEncoder().encode('NKBENC01'))
    expect(await descifrarRespaldo(protegida,'clave-segura-123')).toEqual(original)
    await expect(descifrarRespaldo(protegida,'clave-incorrecta')).rejects.toThrow('Contraseña incorrecta')
    await expect(descifrarRespaldo(protegida)).rejects.toThrow('Introduce su contraseña')
    await expect(cifrarRespaldo(original,'corta')).rejects.toThrow('al menos 8 caracteres')
  })

  it('abre una copia ZIP cifrada solo con la contraseña correcta', async () => {
    const {zip}=await crearPaqueteRespaldo({fichas:[],articulos:[],papelera:[],afirmaciones:[]})
    const protegida=await cifrarRespaldo(zip,'mi-clave-de-respaldo')
    const archivo=new File([protegida],'nkb.nkb.enc')
    await expect(leerCopia(archivo,'otra-clave')).rejects.toThrow('Contraseña incorrecta')
    const copia=await leerCopia(archivo,'mi-clave-de-respaldo')
    expect(copia.fichas).toEqual([])
  })

  it('conserva los borradores del asistente IA separados de la síntesis y los apuntes', async () => {
    const borrador={id:'ia-1',funcion:'analizar' as const,contenido:'Borrador de análisis crítico pendiente de revisar.',fecha:'2026-12-27T10:00:00.000Z',estado:'pendiente' as const}
    const estudio={id:'articulo-1',articuloId:'articulo-1',seccionActual:'resumen',posicion:45,sintesis:'Síntesis humana',apuntes:'Notas propias',etiquetas:['lectura'],borradoresIA:[borrador],traduccion:{texto:'Traducción del resumen',servicio:'deepl' as const,fecha:'2026-12-27T10:30:00.000Z'},modificada:'2026-12-27T10:00:00.000Z'}
    const {zip}=await crearPaqueteRespaldo({fichas:[],articulos:[articulo()],papelera:[],afirmaciones:[],estudiosArticulos:[estudio]})
    const copia=await leerCopia(new File([zip],'asistente-ia.zip'))
    expect(copia.estudiosArticulos?.[0]).toMatchObject({
      sintesis:'Síntesis humana',apuntes:'Notas propias',borradoresIA:[borrador],traduccion:{texto:'Traducción del resumen',servicio:'deepl',fecha:'2026-12-27T10:30:00.000Z'},
    })
  })

  it('rechaza un PDF del ZIP cuya huella no coincide', async () => {
    const bytes = new Blob(['%PDF-1.4\\nOriginal'], { type:'application/pdf' })
    const documento = {
      id:'pdf-hash', titulo:'PDF', nombreArchivo:'hash.pdf', mime:'application/pdf' as const,
      tamano:bytes.size, contenido:new Uint8Array(await bytes.arrayBuffer()), marcadores:[], anotaciones:[],
      creada:'2026-12-27T09:00:00.000Z', modificada:'2026-12-27T10:00:00.000Z',
    }
    const {zip}=await crearPaqueteRespaldo({fichas:[],articulos:[articulo()],papelera:[],afirmaciones:[],documentosPdf:[documento]})
    const archivos=unzipSync(zip)
    archivos['documentos-pdf/0.pdf']=strToU8('%PDF-1.4\\nAlterado')
    const alterado=new File([zipSync(archivos)],'pdf-alterado.zip')
    await expect(leerCopia(alterado)).rejects.toThrow('Un documento PDF está dañado o no coincide con su huella.')
  })

  it('conserva resumen y vínculos de preguntas en los artículos del respaldo v6', async () => {
    const articuloVinculado = { ...articulo({ id: 'articulo-vinculado' }), resumen: 'Resumen bibliográfico', preguntasRelacionadas: ['pregunta-1'] }
    const { zip, manifiesto } = await crearPaqueteRespaldo(
      { fichas: [ficha], articulos: [articuloVinculado], papelera: [], afirmaciones: [] },
      '2026-12-26T12:00:00.000Z',
    )
    expect(manifiesto.versionEsquema).toBe(17)
    const leido = await leerCopia(new File([zip], 'respaldo-v6.zip'))
    expect(leido.articulos?.[0].resumen).toBe('Resumen bibliográfico')
    expect(leido.articulos?.[0].preguntasRelacionadas).toEqual(['pregunta-1'])
  })

  it('lee el esquema 1 sin artículos ni papelera', async () => {
    const archivo = await crearArchivo({ fichas: [ficha] }, 1)
    const resultado = await leerCopia(archivo)
    expect(resultado.fichas).toEqual([ficha])
    expect(resultado.articulos).toBeNull()
    expect(resultado.papelera).toEqual([])
  })

  it('lee el esquema 2 con artículos y sin papelera', async () => {
    const articuloAntiguo = articulo({ id: 'articulo-esquema-2' })
    const archivo = await crearArchivo({ fichas: [ficha], articulos: [articuloAntiguo] }, 2)
    const resultado = await leerCopia(archivo)
    expect(resultado.fichas).toEqual([ficha])
    expect(resultado.articulos).toEqual([articuloAntiguo])
    expect(resultado.papelera).toEqual([])
  })

  it('lee el esquema 4 conservando afirmaciones y sus respaldos', async () => {
    const afirmacion = {
      id: 'afirmacion-respaldo', fichaId: 'ficha-1', texto: 'La afirmación de prueba',
      naturaleza: 'interpretacion', estado: 'revisada',
      respaldos: [{ articuloId: 'articulo-1', ubicacion: 'Resultados, p. 4', fragmento: 'Texto fuente', relacion: 'directa' }],
      creada: '2026-12-26T10:00:00.000Z', modificada: '2026-12-26T11:00:00.000Z',
    }
    const archivo = await crearArchivo({ fichas: [ficha], articulos: [articulo()], papelera: [], afirmaciones: [afirmacion] }, 4)
    const resultado = await leerCopia(archivo)
    expect(resultado.afirmaciones).toEqual([afirmacion])
  })

  it('lee el esquema 3 conservando fichas, artículos y papelera', async () => {
    const articuloNuevo = articulo({ id: 'articulo-esquema-3' })
    const papelera = [{
      id: 'papelera-1',
      tipo: 'ficha',
      registroId: 'ficha-antigua',
      motivo: 'eliminado',
      fecha: '2026-12-25T10:00:00.000Z',
      registro: { ...ficha, id: 'ficha-antigua' },
    }]
    const archivo = await crearArchivo(
      { fichas: [ficha], articulos: [articuloNuevo], papelera },
      3,
    )
    const resultado = await leerCopia(archivo)
    expect(resultado.fichas).toEqual([ficha])
    expect(resultado.articulos).toEqual([articuloNuevo])
    expect(resultado.papelera).toEqual(papelera)
  })
})


const articulo = (cambios: Partial<Articulo> = {}): Articulo => ({
  id: 'articulo-1', origen: 'manual', estado: 'pendiente',
  creada: '2026-12-26T10:00:00.000Z', modificada: '2026-12-26T11:00:00.000Z',
  titulo: 'Estudio de prueba', autores: '', anio: '', revista: '',
  doi: '10.1234/abc', pmid: '12345', url: '', tipoEstudio: '',
  objetivo: '', poblacion: '', metodologia: '', resultados: '',
  limitaciones: '', sesgo: '', conclusiones: '', relevancia: '',
  ...cambios,
})

describe('historial de cambios bibliográficos en respaldos', () => {
  it('conserva las diferencias, su estado y la URL de la fuente original', async () => {
    const historial = [{
      id: 'cambio-1',
      campo: 'resumen' as const,
      anterior: 'Resumen anterior',
      nuevo: 'Resumen actualizado',
      fuente: 'Europe PMC',
      urlFuente: 'https://europepmc.org/article/MED/12345',
      clasificacion: 'contradiccion' as const,
      fecha: '2026-12-27T12:00:00.000Z',
      estado: 'pendiente' as const,
    }]
    const { zip, manifiesto } = await crearPaqueteRespaldo({
      fichas: [],
      articulos: [articulo({ historialCientifico: historial })],
      papelera: [],
      afirmaciones: [],
    })
    expect(manifiesto.versionEsquema).toBe(17)
    const copia = await leerCopia(new File([zip], 'historial.zip'))
    expect(copia.articulos?.[0].historialCientifico).toEqual(historial)
  })
})

describe('categorías nuevas de búsqueda en respaldos', () => {
  it('conserva las categorías guías y revisiones sistemáticas', async () => {
    const caso = {
      id: 'caso-categorias',
      titulo: 'Caso educativo',
      contexto: 'Contexto de prueba',
      objetivo: 'Estudiar evidencia',
      estado: 'en-curso' as const,
      etapaActual: 1,
      creada: '2026-12-27T10:00:00.000Z',
      modificada: '2026-12-27T10:00:00.000Z',
    }
    const preguntas = ['guias', 'revisiones'].map((categoria, indice) => ({
      id: 'pregunta-' + indice,
      casoId: caso.id,
      texto: 'Buscar evidencia de prueba',
      categoria: categoria as 'guias' | 'revisiones',
      estado: 'abierta' as const,
      etapa: 1,
      creada: '2026-12-27T10:00:00.000Z',
      modificada: '2026-12-27T10:00:00.000Z',
    }))
    const { zip, manifiesto } = await crearPaqueteRespaldo({
      fichas: [], articulos: [], casos: [caso], preguntas, papelera: [], afirmaciones: [],
    })
    expect(manifiesto.versionEsquema).toBe(17)
    const copia = await leerCopia(new File([zip], 'categorias.zip'))
    expect(copia.preguntas?.map(p => p.categoria)).toEqual(['guias', 'revisiones'])
  })
})

describe('respaldo de bitácora de estudio', () => {
  it('conserva notas, duración y relaciones al exportar e importar', async () => {
    const entrada: EntradaBitacora = {
      id: 'bitacora-1', fecha: '2026-12-27T12:00:00.000Z',
      contenido: 'Comprendí la diferencia entre estenosis e insuficiencia mitral.',
      duracionMin: 25, articuloId: 'articulo-1', creada: '2026-12-27T12:00:00.000Z',
      modificada: '2026-12-27T12:00:00.000Z',
    }
    const { zip, manifiesto } = await crearPaqueteRespaldo({
      fichas: [], articulos: [], papelera: [], afirmaciones: [], bitacora: [entrada],
    })
    expect(manifiesto.versionEsquema).toBe(17)
    const copia = await leerCopia(new File([zip], 'bitacora.zip'))
    expect(copia.bitacora).toEqual([entrada])
  })

  it('restaura nuevas entradas y conserva ambas versiones cuando hay conflicto', async () => {
    await db.open()
    const articuloLocal = articulo({ id:'articulo-local', doi:'10.1234/shared', pmid:'12345' })
    await db.articulos.clear()
    await db.articulos.add(articuloLocal)
    const local: EntradaBitacora = {
      id: 'bitacora-conflicto', fecha: '2026-12-26T12:00:00.000Z',
      contenido: 'Nota del teléfono', duracionMin: 15,
      creada: '2026-12-26T12:00:00.000Z', modificada: '2026-12-26T12:00:00.000Z',
    }
    await db.bitacora.add(local)
    const foto = JSON.stringify({
      fichas: await db.fichas.toArray(), articulos: await db.articulos.toArray(),
      papelera: await db.papelera.toArray(), afirmaciones: await db.afirmaciones.toArray(),
      casos: await db.casos.toArray(), preguntas: await db.preguntas.toArray(),
      patologias: await db.patologias.toArray(), sistemasPatologias: await db.sistemasPatologias.toArray(),
      estudiosArticulos: await db.estudiosArticulos.toArray(), conceptos: await db.conceptos.toArray(),
      preguntasEstudio: await db.preguntasEstudio.toArray(), objetivos: await db.objetivos.toArray(),
      documentosPdf: await db.documentosPdf.toArray(), bitacora: await db.bitacora.toArray(),
    })
    const copia = {
      fecha: '2026-12-27T12:00:00.000Z', fichas: [], articulos: [articulo({ id:'articulo-copia', doi:'10.1234/shared', pmid:'12345' })], papelera: [],
      afirmaciones: [], casos: [], preguntas: [], patologias: [], sistemasPatologias: [],
      estudiosArticulos: [], conceptos: [], preguntasEstudio: [], objetivos: [], documentosPdf: [],
      bitacora: [
        { ...local, contenido: 'Versión de la copia' },
        { id: 'bitacora-nueva', fecha: '2026-12-27T12:00:00.000Z', contenido: 'Nueva sesión', articuloId:'articulo-copia', creada: '2026-12-27T12:00:00.000Z', modificada: '2026-12-27T12:00:00.000Z' },
      ],
    } as Awaited<ReturnType<typeof leerCopia>>
    const resultado = await restaurar(copia, foto)
    expect(resultado.bitacoraNuevas).toBe(2)
    expect(resultado.bitacoraEnConflicto).toBe(1)
    const registros = await db.bitacora.toArray()
    expect(registros.find(x=>x.id===local.id)?.contenido).toBe('Nota del teléfono')
    expect(registros.find(x=>x.id==='bitacora-nueva')?.articuloId).toBe(articuloLocal.id)
    expect(registros.some(x=>x.versionRestaurada && x.contenido==='Versión de la copia')).toBe(true)
  })
})

describe('restauración conservadora y Papelera', () => {
  it('conserva la ficha del teléfono y guarda la versión de la copia en Papelera', async () => {
    await db.open()
    await db.transaction('rw', db.fichas, db.articulos, db.papelera, async () => {
      await db.fichas.clear()
      await db.articulos.clear()
      await db.papelera.clear()
      await db.fichas.add({ ...ficha, titulo: 'Versión teléfono' })
    })
    const foto = JSON.stringify({
      fichas: [{ ...ficha, titulo: 'Versión teléfono' }],
      articulos: [],
      papelera: [],
    })
    const copia = {
      fecha: '2026-12-26T12:00:00.000Z',
      fichas: [{ ...ficha, titulo: 'Versión copia' }],
      articulos: [],
      papelera: [],
    } as Awaited<ReturnType<typeof leerCopia>>
    const resultado = await restaurar(copia, foto)
    expect(resultado.fichasNuevas).toBe(0)
    expect(resultado.fichasEnConflicto).toBe(1)
    expect(resultado.versionesGuardadas).toBe(1)
    expect((await db.fichas.get(ficha.id))?.titulo).toBe('Versión teléfono')
    const archivadas = await db.papelera.toArray()
    expect(archivadas).toHaveLength(1)
    expect((archivadas[0].registro as typeof ficha).titulo).toBe('Versión copia')
    expect(archivadas[0].motivo).toBe('conflicto-id')
  })

  it('guarda artículos con DOI equivalente en Papelera sin reemplazar el del teléfono', async () => {
    const local = articulo({ doi: 'https://doi.org/10.1234/ABC', titulo: 'Artículo teléfono' })
    const copiaArticulo = articulo({ id: 'articulo-copia', doi: 'doi: 10.1234/abc', titulo: 'Artículo copia' })
    await db.transaction('rw', db.fichas, db.articulos, db.papelera, async () => {
      await db.fichas.clear()
      await db.articulos.clear()
      await db.papelera.clear()
      await db.articulos.add(local)
    })
    const foto = JSON.stringify({ fichas: [], articulos: [local], papelera: [] })
    const copia = {
      fecha: '2026-12-26T12:00:00.000Z',
      fichas: [],
      articulos: [copiaArticulo],
      papelera: [],
    } as Awaited<ReturnType<typeof leerCopia>>
    const resultado = await restaurar(copia, foto)
    expect(resultado.articulosNuevos).toBe(0)
    expect(resultado.articulosEnConflicto).toBe(1)
    expect((await db.articulos.get(local.id))?.titulo).toBe('Artículo teléfono')
    const archivadas = await db.papelera.toArray()
    expect(archivadas).toHaveLength(1)
    expect(archivadas[0].motivo).toBe('conflicto-doi')
    expect((archivadas[0].registro as Articulo).titulo).toBe('Artículo copia')
  })
})

  it('importa elementos de la Papelera y resuelve IDs ocupados sin perder versiones', async () => {
    const local: RegistroPapelera = {
      id: 'papelera-compartida',
      tipo: 'ficha',
      registroId: 'ficha-local-antigua',
      motivo: 'eliminado',
      fecha: '2026-12-25T10:00:00.000Z',
      registro: { ...ficha, id: 'ficha-local-antigua', titulo: 'Versión local' },
    }
    const desdeCopia: RegistroPapelera = {
      id: 'papelera-compartida',
      tipo: 'ficha',
      registroId: 'ficha-copia-antigua',
      motivo: 'version-anterior',
      fecha: '2026-12-26T10:00:00.000Z',
      registro: { ...ficha, id: 'ficha-copia-antigua', titulo: 'Versión de la copia' },
    }
    await db.transaction('rw', db.fichas, db.articulos, db.papelera, async () => {
      await db.fichas.clear()
      await db.articulos.clear()
      await db.papelera.clear()
      await db.papelera.add(local)
    })
    const foto = JSON.stringify({ fichas: [], articulos: [], papelera: [local] })
    const copia = {
      fecha: '2026-12-26T12:00:00.000Z',
      fichas: [],
      articulos: [],
      papelera: [desdeCopia],
    } as Awaited<ReturnType<typeof leerCopia>>
    const resultado = await restaurar(copia, foto)
    expect(resultado.versionesGuardadas).toBe(1)
    const guardadas = await db.papelera.toArray()
    expect(guardadas).toHaveLength(2)
    expect(guardadas.find((p) => p.registroId === local.registroId)).toEqual(local)
    const versionImportada = guardadas.find((p) => p.registroId === desdeCopia.registroId)
    expect(versionImportada?.registro).toEqual(desdeCopia.registro)
    expect(versionImportada?.id).not.toBe(local.id)
  })



describe('seguridad transaccional de restauración', () => {
  it('revierte todos los cambios si ocurre un error a mitad de la restauración', async () => {
    const fichaLocal = { ...ficha, id: 'ficha-local', titulo: 'Conservada en teléfono' }
    const fichaCopia = { ...ficha, id: 'ficha-nueva', titulo: 'Ficha que no debe quedar añadida' }
    const archivadaLocal = {
      id: 'papelera-colision',
      tipo: 'ficha' as const,
      registroId: 'ficha-antigua',
      motivo: 'eliminado' as const,
      fecha: '2026-12-25T10:00:00.000Z',
      registro: { ...ficha, id: 'ficha-antigua' },
    }
    const archivadaCopia = {
      ...archivadaLocal,
      registroId: 'otra-ficha',
      motivo: 'version-anterior' as const,
      registro: { ...ficha, id: 'otra-ficha', titulo: 'Versión de la copia' },
    }

    await db.open()
    await db.transaction('rw', db.fichas, db.articulos, db.papelera, db.afirmaciones, async () => {
      await db.fichas.clear()
      await db.articulos.clear()
      await db.papelera.clear()
      await db.afirmaciones.clear()
      await db.fichas.add(fichaLocal)
      await db.articulos.add(articulo({ id: 'articulo-local' }))
      await db.papelera.add(archivadaLocal)
      await db.afirmaciones.add({ id: 'afirmacion-local', fichaId: fichaLocal.id, texto: 'Afirmación local intacta', naturaleza: 'interpretacion', estado: 'pendiente', respaldos: [], creada: '2026-12-26T10:00:00.000Z', modificada: '2026-12-26T11:00:00.000Z' })
    })

    const antes = {
      fichas: await db.fichas.toArray(),
      articulos: await db.articulos.toArray(),
      papelera: await db.papelera.toArray(),
      afirmaciones: await db.afirmaciones.toArray(),
    }
    const foto = JSON.stringify(antes)
    const copia = {
      fecha: '2026-12-26T12:00:00.000Z',
      fichas: [fichaCopia],
      articulos: [articulo({ id: 'articulo-nuevo', doi: '10.9999/nuevo', pmid: '99999' })],
      papelera: [archivadaCopia],
      afirmaciones: [{ id: 'afirmacion-nueva', fichaId: fichaCopia.id, texto: 'Afirmación que no debe quedar', naturaleza: 'extraccion', estado: 'pendiente', respaldos: [], creada: '2026-12-26T10:00:00.000Z', modificada: '2026-12-26T11:00:00.000Z' }],
    } as Awaited<ReturnType<typeof leerCopia>>

    const escrituraAfirmaciones = vi.spyOn(db.afirmaciones, 'bulkAdd')
      .mockRejectedValueOnce(new Error('Fallo simulado al guardar afirmaciones'))
    try {
      await expect(restaurar(copia, foto)).rejects.toThrow('Fallo simulado al guardar afirmaciones')
    } finally {
      escrituraAfirmaciones.mockRestore()
    }

    const despues = {
      fichas: await db.fichas.toArray(),
      articulos: await db.articulos.toArray(),
      papelera: await db.papelera.toArray(),
      afirmaciones: await db.afirmaciones.toArray(),
    }
    expect(despues).toEqual(antes)
  })
})


describe('recuperación segura desde Papelera', () => {
  async function preparar(p: RegistroPapelera, fichas: typeof ficha[] = [], articulos: Articulo[] = []) {
    await db.open()
    await db.transaction('rw', db.fichas, db.articulos, db.papelera, async () => {
      await db.fichas.clear()
      await db.articulos.clear()
      await db.papelera.clear()
      if (fichas.length) await db.fichas.bulkAdd(fichas)
      if (articulos.length) await db.articulos.bulkAdd(articulos)
      await db.papelera.add(p)
    })
  }

  it('recupera una ficha sin conflicto y la retira de Papelera', async () => {
    const archivada: RegistroPapelera = {
      id: 'papelera-ficha-normal', tipo: 'ficha', registroId: ficha.id,
      motivo: 'eliminado', fecha: '2026-12-25T10:00:00.000Z', registro: ficha,
    }
    await preparar(archivada)
    await recuperarRegistro(archivada)
    expect(await db.fichas.get(ficha.id)).toEqual(ficha)
    expect(await db.papelera.get(archivada.id)).toBeUndefined()
  })

  it('revierte la recuperación si falla al retirar el elemento de Papelera', async () => {
    const archivada: RegistroPapelera = {
      id: 'papelera-fallo-borrado', tipo: 'ficha', registroId: ficha.id,
      motivo: 'eliminado', fecha: '2026-12-25T10:00:00.000Z', registro: ficha,
    }
    await preparar(archivada)
    const borrar = vi.spyOn(db.papelera, 'delete').mockRejectedValueOnce(new Error('Fallo simulado al borrar'))
    try {
      await expect(recuperarRegistro(archivada)).rejects.toThrow('Fallo simulado al borrar')
      expect(await db.fichas.get(ficha.id)).toBeUndefined()
      expect(await db.papelera.get(archivada.id)).toEqual(archivada)
    } finally {
      borrar.mockRestore()
    }
  })

  it('recupera una ficha con ID ocupado usando otro ID y sin reemplazar la local', async () => {
    const local = { ...ficha, titulo: 'Ficha local intacta' }
    const archivada: RegistroPapelera = {
      id: 'papelera-ficha-colision', tipo: 'ficha', registroId: ficha.id,
      motivo: 'conflicto-id', fecha: '2026-12-25T10:00:00.000Z',
      registro: { ...ficha, titulo: 'Versión archivada' },
    }
    await preparar(archivada, [local])
    await recuperarRegistro(archivada)
    expect((await db.fichas.get(ficha.id))?.titulo).toBe('Ficha local intacta')
    const recuperadas = await db.fichas.toArray()
    expect(recuperadas).toHaveLength(2)
    expect(recuperadas.find(x => x.titulo === 'Versión archivada')?.id).not.toBe(ficha.id)
    expect(await db.papelera.get(archivada.id)).toBeUndefined()
  })

  it('bloquea la recuperación de artículos con DOI duplicado y conserva la papelera', async () => {
    const local = articulo({ id: 'local-doi', doi: 'https://doi.org/10.1234/ABC', pmid: '' })
    const copia = articulo({ id: 'copia-doi', doi: 'doi: 10.1234/abc', pmid: '', titulo: 'Versión archivada' })
    const archivada: RegistroPapelera = {
      id: 'papelera-doi', tipo: 'articulo', registroId: copia.id,
      motivo: 'conflicto-doi', fecha: '2026-12-25T10:00:00.000Z', registro: copia,
    }
    await preparar(archivada, [], [local])
    await expect(recuperarRegistro(archivada)).rejects.toThrow('mismo DOI o PMID')
    expect(await db.articulos.toArray()).toEqual([local])
    expect(await db.papelera.get(archivada.id)).toEqual(archivada)
  })

  it('bloquea la recuperación de artículos con PMID duplicado y conserva la papelera', async () => {
    const local = articulo({ id: 'local-pmid', doi: '', pmid: ' 12345 ' })
    const copia = articulo({ id: 'copia-pmid', doi: '', pmid: '12345', titulo: 'Versión archivada' })
    const archivada: RegistroPapelera = {
      id: 'papelera-pmid', tipo: 'articulo', registroId: copia.id,
      motivo: 'conflicto-pmid', fecha: '2026-12-25T10:00:00.000Z', registro: copia,
    }
    await preparar(archivada, [], [local])
    await expect(recuperarRegistro(archivada)).rejects.toThrow('mismo DOI o PMID')
    expect(await db.articulos.toArray()).toEqual([local])
    expect(await db.papelera.get(archivada.id)).toEqual(archivada)
  })

  it('recupera un artículo sin duplicados y asigna otro ID si el ID ya está ocupado', async () => {
    const local = articulo({ id: 'articulo-compartido', doi: '10.1111/local', pmid: '111' })
    const copia = articulo({
      id: 'articulo-compartido', doi: '10.2222/archivado', pmid: '222',
      titulo: 'Artículo recuperado',
    })
    const archivada: RegistroPapelera = {
      id: 'papelera-articulo-id', tipo: 'articulo', registroId: copia.id,
      motivo: 'conflicto-id', fecha: '2026-12-25T10:00:00.000Z', registro: copia,
    }
    await preparar(archivada, [], [local])
    await recuperarRegistro(archivada)
    expect(await db.articulos.get(local.id)).toEqual(local)
    const recuperado = (await db.articulos.toArray()).find(x => x.titulo === 'Artículo recuperado')
    expect(recuperado).toBeDefined()
    expect(recuperado?.id).not.toBe(local.id)
    expect(await db.papelera.get(archivada.id)).toBeUndefined()
  })
})


describe('importación conservadora de afirmaciones', () => {
  it('añade afirmaciones nuevas y conserva las locales ante un ID coincidente', async () => {
    const local = { id: 'afirmacion-compartida', fichaId: ficha.id, texto: 'Versión local', naturaleza: 'interpretacion' as const, estado: 'validada' as const, respaldos: [], creada: '2026-12-26T10:00:00.000Z', modificada: '2026-12-26T11:00:00.000Z' }
    const copiaNueva = { ...local, id: 'afirmacion-nueva', texto: 'Afirmación nueva' }
    const copiaConflicto = { ...local, texto: 'Versión de la copia' }
    await db.transaction('rw', db.fichas, db.articulos, db.papelera, db.afirmaciones, async () => {
      await db.fichas.clear(); await db.articulos.clear(); await db.papelera.clear(); await db.afirmaciones.clear()
      await db.afirmaciones.add(local)
    })
    const antes = { fichas: await db.fichas.toArray(), articulos: await db.articulos.toArray(), papelera: await db.papelera.toArray(), afirmaciones: await db.afirmaciones.toArray() }
    const copia = { fecha: '2026-12-26T12:00:00.000Z', fichas: [], articulos: [], papelera: [], afirmaciones: [copiaNueva, copiaConflicto] } as Awaited<ReturnType<typeof leerCopia>>
    const resultado = await restaurar(copia, JSON.stringify(antes))
    expect(resultado.afirmacionesNuevas).toBe(2)
    const guardadas = await db.afirmaciones.toArray()
    expect(guardadas.find((a) => a.id === local.id)).toEqual(local)
    expect(guardadas.find((a) => a.id === copiaNueva.id)).toEqual(copiaNueva)
    expect(guardadas.find((a) => a.texto === 'Versión de la copia')?.id).not.toBe(local.id)
  })
})

describe('estructura opcional de evidencias', () => {
  it('dispone de una tabla independiente para afirmaciones sin exigirla al crear fichas', async () => {
    await db.open()
    const afirmacion = {
      id: 'afirmacion-prueba',
      fichaId: ficha.id,
      texto: 'Afirmación de prueba',
      naturaleza: 'interpretacion' as const,
      estado: 'pendiente' as const,
      respaldos: [{ articuloId: 'articulo-1', ubicacion: 'Resultados, p. 4', fragmento: 'Fragmento citado', relacion: 'directa' as const }],
      creada: '2026-12-26T10:00:00.000Z',
      modificada: '2026-12-26T11:00:00.000Z',
    }
    await db.afirmaciones.put(afirmacion)
    expect(await db.afirmaciones.get(afirmacion.id)).toEqual(afirmacion)
    expect(await db.fichas.get(ficha.id)).toBeUndefined()
  })
})


describe('respaldo de casos y preguntas', () => {
  const caso: Caso = {
    id: 'caso-mitral', titulo: 'Estenosis mitral', contexto: 'Caso educativo sin identificadores.',
    objetivo: 'Comprender la fisiopatología', estado: 'en-curso', etapaActual: 1,
    creada: '2026-12-26T10:00:00.000Z', modificada: '2026-12-26T11:00:00.000Z',
  }
  const pregunta: PreguntaCaso = {
    id: 'pregunta-mitral', casoId: caso.id,
    texto: '¿Cómo afecta la estenosis mitral al llenado ventricular?', etapa: 2,
    categoria: 'fisiopatologia', estado: 'abierta',
    creada: '2026-12-26T10:00:00.000Z', modificada: '2026-12-26T11:00:00.000Z',
  }

  it('exporta y vuelve a leer casos y preguntas con sus relaciones', async () => {
    const { zip, manifiesto } = await crearPaqueteRespaldo({
      fichas: [], articulos: [], papelera: [], afirmaciones: [],
      casos: [caso], preguntas: [pregunta],
    })
    expect(manifiesto.versionEsquema).toBe(17) // incluye vínculos bibliográficos y objetivos
    expect(manifiesto.conteos.casos).toBe(1)
    expect(manifiesto.conteos.preguntas).toBe(1)
    const leido = await leerCopia(new File([zip], 'casos.zip'))
    expect(leido.casos).toEqual([caso])
    expect(leido.preguntas).toEqual([pregunta])
  })

  it('rechaza preguntas que apuntan a un caso inexistente', async () => {
    const archivo = await crearArchivo({
      fichas: [], articulos: [], papelera: [], afirmaciones: [],
      casos: [caso], preguntas: [{ ...pregunta, casoId: 'caso-inexistente' }],
    }, 5)
    await expect(leerCopia(archivo)).rejects.toThrow('El contenido de la copia no coincide.')
  })

  it('restaura casos y preguntas sin reemplazar registros locales', async () => {
    await db.open()
    await db.transaction('rw', db.fichas, db.articulos, db.papelera, db.afirmaciones, db.casos, db.preguntas, async () => {
      await db.fichas.clear()
      await db.articulos.clear()
      await db.papelera.clear()
      await db.afirmaciones.clear()
      await db.casos.clear()
      await db.preguntas.clear()
    })
    const foto = JSON.stringify({
      fichas: [], articulos: [], papelera: [], afirmaciones: [], casos: [], preguntas: [],
    })
    const copia = {
      fecha: '2026-12-26T12:00:00.000Z',
      fichas: [], articulos: [], papelera: [], afirmaciones: [],
      casos: [caso], preguntas: [pregunta],
    } as Awaited<ReturnType<typeof leerCopia>>
    const resultado = await restaurar(copia, foto)
    expect(resultado.casosNuevos).toBe(1)
    expect(resultado.preguntasNuevas).toBe(1)
    expect(await db.casos.get(caso.id)).toEqual(caso)
    expect(await db.preguntas.get(pregunta.id)).toEqual(pregunta)
  })
})


describe('restauración de versiones alternativas de casos', () => {
  it('conserva el caso local y vincula las preguntas de la copia a una versión separada', async () => {
    await db.open()
    await db.transaction('rw', db.fichas, db.articulos, db.papelera, db.afirmaciones, db.casos, db.preguntas, async () => {
      await db.fichas.clear()
      await db.articulos.clear()
      await db.papelera.clear()
      await db.afirmaciones.clear()
      await db.casos.clear()
      await db.preguntas.clear()
    })
    const base = {
      id: 'caso-compartido', contexto: 'Contexto', objetivo: 'Objetivo',
      estado: 'en-curso' as const, etapaActual: 1,
      creada: '2026-12-26T10:00:00.000Z', modificada: '2026-12-26T11:00:00.000Z',
    }
    const casoLocal: Caso = { ...base, titulo: 'Versión del teléfono' }
    const casoCopia: Caso = { ...base, titulo: 'Versión del respaldo' }
    const preguntaLocal: PreguntaCaso = {
      id: 'pregunta-compartida', casoId: base.id, texto: 'Pregunta local',
      categoria: 'general', estado: 'abierta',
      creada: base.creada, modificada: base.modificada,
    }
    const preguntaCopia: PreguntaCaso = { ...preguntaLocal, texto: 'Pregunta del respaldo' }
    await db.transaction('rw', db.casos, db.preguntas, async () => {
      await db.casos.add(casoLocal)
      await db.preguntas.add(preguntaLocal)
    })
    const foto = JSON.stringify({
      fichas: [], articulos: [], papelera: [], afirmaciones: [],
      casos: [casoLocal], preguntas: [preguntaLocal],
    })
    const copia = {
      fecha: '2026-12-26T12:00:00.000Z',
      fichas: [], articulos: [], papelera: [], afirmaciones: [],
      casos: [casoCopia], preguntas: [preguntaCopia],
    } as Awaited<ReturnType<typeof leerCopia>>

    const resultado = await restaurar(copia, foto)
    expect(resultado.casosEnConflicto).toBe(1)
    expect(resultado.preguntasEnConflicto).toBe(1)
    expect(await db.casos.get(casoLocal.id)).toEqual(casoLocal)
    expect(await db.preguntas.get(preguntaLocal.id)).toEqual(preguntaLocal)
    const alternativa = (await db.casos.toArray()).find((c) => c.versionRestaurada)
    expect(alternativa?.titulo).toBe(casoCopia.titulo)
    expect(alternativa?.id).not.toBe(casoLocal.id)
    const preguntaAlternativa = (await db.preguntas.toArray()).find((p) => p.versionRestaurada)
    expect(preguntaAlternativa?.texto).toBe(preguntaCopia.texto)
    expect(preguntaAlternativa?.casoId).toBe(alternativa?.id)
  })
})
  it('respalda y restaura objetivos personales sin sobrescribir conflictos', async () => {
    const objetivo = {
      id:'objetivo-1', titulo:'Comprender la fisiopatología mitral', descripcion:'Relacionar presiones y flujo.',
      estado:'activo' as const, relaciones:[{tipo:'patologia' as const,destinoId:'estenosis-mitral',etiqueta:'Estenosis mitral'}],
      creada:'2026-12-27T10:00:00.000Z', modificada:'2026-12-27T11:00:00.000Z',
    }
    const { zip, manifiesto } = await crearPaqueteRespaldo({
      fichas:[], articulos:[], papelera:[], afirmaciones:[], objetivos:[objetivo],
    })
    expect(manifiesto.versionEsquema).toBe(17)
    expect(manifiesto.conteos.objetivos).toBe(1)
    const copia = await leerCopia(new File([zip], 'objetivos.zip'))
    expect(copia.objetivos).toEqual([objetivo])

    await db.open()
    await db.transaction('rw', db.fichas, db.articulos, db.papelera, db.afirmaciones, db.casos, db.preguntas, db.patologias, db.sistemasPatologias, db.estudiosArticulos, db.conceptos, db.preguntasEstudio, db.objetivos, async () => {
      await db.fichas.clear(); await db.articulos.clear(); await db.papelera.clear(); await db.afirmaciones.clear()
      await db.casos.clear(); await db.preguntas.clear(); await db.patologias.clear(); await db.sistemasPatologias.clear()
      await db.estudiosArticulos.clear(); await db.conceptos.clear(); await db.preguntasEstudio.clear(); await db.objetivos.clear()
    })
    const foto = JSON.stringify({
      fichas:[], articulos:[], papelera:[], afirmaciones:[], casos:[], preguntas:[],
      patologias:[], sistemasPatologias:[], estudiosArticulos:[], conceptos:[], preguntasEstudio:[], objetivos:[],
    })
    const restaurado = await restaurar(copia, foto)
    expect(restaurado.objetivosNuevos).toBe(1)
    expect((await db.objetivos.get('objetivo-1'))?.titulo).toBe(objetivo.titulo)
  })

