import 'fake-indexeddb/auto'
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
})
