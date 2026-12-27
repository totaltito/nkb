import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { applyEncryptionMiddleware, NON_INDEXED_FIELDS } from 'dexie-encrypted'
import { afterAll, describe, expect, it } from 'vitest'
import { db, type Ficha } from '../src/db'
import { aHexadecimal, crearSalCifrado, derivarClaveCifrado, desdeHexadecimal } from '../src/seguridadLocal'

describe('cifrado local de NKB', () => {
  it('deriva la misma clave con la misma contraseña y sal, y claves distintas con otra sal', async () => {
    const sal = crearSalCifrado()
    const primera = await derivarClaveCifrado('frase segura de prueba', sal)
    const segunda = await derivarClaveCifrado('frase segura de prueba', desdeHexadecimal(aHexadecimal(sal)))
    const distinta = await derivarClaveCifrado('frase segura de prueba', crearSalCifrado())
    expect(primera).toEqual(segunda)
    expect(primera).not.toEqual(distinta)
    expect(primera).toHaveLength(32)
  })

  it('exige contraseña robusta y una sal válida', async () => {
    await expect(derivarClaveCifrado('corta', new Uint8Array(16))).rejects.toThrow('12 caracteres')
    await expect(derivarClaveCifrado('frase segura de prueba', new Uint8Array(8))).rejects.toThrow('sal')
  })

  it('guarda cifrado el contenido no indexado y lo devuelve descifrado a la aplicación', async () => {
    const ficha: Ficha = {
      id: 'prueba-cifrado-local',
      origen: 'manual',
      estado: 'pendiente',
      creada: '2026-12-27T10:00:00.000Z',
      modificada: '2026-12-27T10:00:00.000Z',
      titulo: 'Título confidencial',
      contenido: 'Contenido privado de prueba',
    }
    await db.open()
    await db.fichas.put(ficha)

    const lectura = await db.fichas.get(ficha.id)
    expect(lectura).toEqual(ficha)

    const conexion = await new Promise<IDBDatabase>((resolve, reject) => {
      const solicitud = indexedDB.open('nkb')
      solicitud.onsuccess = () => resolve(solicitud.result)
      solicitud.onerror = () => reject(solicitud.error)
    })
    const almacenado = await new Promise<Record<string, unknown>>((resolve, reject) => {
      const solicitud = conexion.transaction('fichas', 'readonly').objectStore('fichas').get(ficha.id)
      solicitud.onsuccess = () => resolve(solicitud.result)
      solicitud.onerror = () => reject(solicitud.error)
    })
    conexion.close()

    expect(almacenado.titulo).toBeUndefined()
    expect(almacenado.contenido).toBeUndefined()
    expect(almacenado.__encryptedData).toBeInstanceOf(Uint8Array)
    await db.fichas.delete(ficha.id)
  })

  it('cifra también el nombre, el archivo y el contenido binario de los PDF', async () => {
    const contenido = new Blob(['%PDF-1.4\\nTexto privado'], { type: 'application/pdf' })
    const documento = {
      id: 'pdf-prueba-cifrado',
      titulo: 'Título PDF confidencial',
      nombreArchivo: 'documento-privado.pdf',
      mime: 'application/pdf' as const,
      tamano: contenido.size,
      contenido: new Uint8Array(await contenido.arrayBuffer()),
      marcadores: [],
      anotaciones: [],
      creada: '2026-12-27T10:00:00.000Z',
      modificada: '2026-12-27T10:00:00.000Z',
    }
    await db.documentosPdf.put(documento)
    const lectura = await db.documentosPdf.get(documento.id)
    expect(lectura?.titulo).toBe(documento.titulo)
    expect(await new Blob([lectura!.contenido]).text()).toContain('Texto privado')

    const conexion = await new Promise<IDBDatabase>((resolve, reject) => {
      const solicitud = indexedDB.open('nkb')
      solicitud.onsuccess = () => resolve(solicitud.result)
      solicitud.onerror = () => reject(solicitud.error)
    })
    const almacenado = await new Promise<Record<string, unknown>>((resolve, reject) => {
      const solicitud = conexion.transaction('documentosPdf', 'readonly').objectStore('documentosPdf').get(documento.id)
      solicitud.onsuccess = () => resolve(solicitud.result)
      solicitud.onerror = () => reject(solicitud.error)
    })
    conexion.close()
    expect(almacenado.titulo).toBeUndefined()
    expect(almacenado.nombreArchivo).toBeUndefined()
    expect(almacenado.contenido).toBeUndefined()
    expect(almacenado.__encryptedData).toBeInstanceOf(Uint8Array)
    await db.documentosPdf.delete(documento.id)
  })


  it('migra registros y PDF antiguos antes de cifrarlos, y rechaza una clave incorrecta sin borrar datos', async () => {
    const nombre = 'nkb-cifrado-migracion-test'
    const original = {
      id: 'ficha-antigua',
      modificada: '2026-12-27T10:00:00.000Z',
      titulo: 'Ficha previa a la protección',
      contenido: 'Este texto debe conservarse durante la migración.',
    }
    const pdfAnterior = new Blob(['%PDF-1.4\\nPDF antiguo'], { type: 'application/pdf' })
    const documentoPdf = {
      id: 'pdf-antiguo',
      titulo: 'Documento anterior',
      nombreArchivo: 'anterior.pdf',
      mime: 'application/pdf',
      tamano: pdfAnterior.size,
      contenido: pdfAnterior,
      articuloId: 'articulo-antiguo',
      marcadores: [],
      anotaciones: [],
      creada: '2026-12-27T09:00:00.000Z',
      modificada: '2026-12-27T10:00:00.000Z',
    }
    const esquema = { fichas: 'id, modificada', documentosPdf: 'id, articuloId, modificada' }
    const antigua = new Dexie(nombre)
    antigua.version(1).stores(esquema)
    await antigua.open()
    await antigua.table('fichas').put(original)
    await antigua.table('documentosPdf').put(documentoPdf)
    antigua.close()

    const clave = new Uint8Array(32).fill(81)
    const protegida = new Dexie(nombre)
    applyEncryptionMiddleware(protegida, clave, {
      fichas: NON_INDEXED_FIELDS,
      documentosPdf: NON_INDEXED_FIELDS,
    }, async () => {
      throw new Error('Clave incorrecta: no se borran datos.')
    })
    protegida.version(1).stores(esquema)
    protegida.version(2).stores(esquema).upgrade(async (tx) => {
      const documentos = await tx.table('documentosPdf').toArray()
      for (const documento of documentos) {
        if (documento.contenido instanceof Blob) {
          await tx.table('documentosPdf').put({
            ...documento,
            contenido: new Uint8Array(await documento.contenido.arrayBuffer()),
          })
        }
      }
    })
    await protegida.open()
    expect(await protegida.table('fichas').get(original.id)).toEqual(original)
    const pdfLeido = await protegida.table('documentosPdf').get(documentoPdf.id)
    expect(pdfLeido.contenido).toBeInstanceOf(Uint8Array)
    expect(await new Blob([pdfLeido.contenido]).text()).toContain('PDF antiguo')

    const conexion = await new Promise<IDBDatabase>((resolve, reject) => {
      const solicitud = indexedDB.open(nombre)
      solicitud.onsuccess = () => resolve(solicitud.result)
      solicitud.onerror = () => reject(solicitud.error)
    })
    const almacenado = await new Promise<Record<string, unknown>>((resolve, reject) => {
      const solicitud = conexion.transaction('fichas', 'readonly').objectStore('fichas').get(original.id)
      solicitud.onsuccess = () => resolve(solicitud.result)
      solicitud.onerror = () => reject(solicitud.error)
    })
    const pdfAlmacenado = await new Promise<Record<string, unknown>>((resolve, reject) => {
      const solicitud = conexion.transaction('documentosPdf', 'readonly').objectStore('documentosPdf').get(documentoPdf.id)
      solicitud.onsuccess = () => resolve(solicitud.result)
      solicitud.onerror = () => reject(solicitud.error)
    })
    conexion.close()
    expect(almacenado.titulo).toBeUndefined()
    expect(almacenado.contenido).toBeUndefined()
    expect(almacenado.__encryptedData).toBeInstanceOf(Uint8Array)
    expect(pdfAlmacenado.titulo).toBeUndefined()
    expect(pdfAlmacenado.nombreArchivo).toBeUndefined()
    expect(pdfAlmacenado.contenido).toBeUndefined()
    expect(pdfAlmacenado.__encryptedData).toBeInstanceOf(Uint8Array)

    const claveIncorrecta = new Dexie(nombre)
    applyEncryptionMiddleware(claveIncorrecta, new Uint8Array(32).fill(12), {
      fichas: NON_INDEXED_FIELDS,
      documentosPdf: NON_INDEXED_FIELDS,
    }, async () => {
      throw new Error('Clave incorrecta: no se borran datos.')
    })
    claveIncorrecta.version(1).stores(esquema)
    claveIncorrecta.version(2).stores(esquema).upgrade(async () => {})
    await expect(claveIncorrecta.open()).rejects.toThrow()
    expect(await protegida.table('fichas').get(original.id)).toEqual(original)
    protegida.close()
    claveIncorrecta.close()
  })
})
