import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { strToU8, zipSync } from 'fflate'
import { comparar, leerCopia } from '../src/respaldo'

async function crearArchivo(datos: unknown) {
  const bytes = strToU8(JSON.stringify(datos))
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  const hash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
  const manifiesto = {
    formato: 'nkb-respaldo',
    versionFormato: 1,
    versionEsquema: 2,
    fecha: '2026-12-26T12:00:00.000Z',
    conteos: { fichas: 1, articulos: 0 },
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
})
