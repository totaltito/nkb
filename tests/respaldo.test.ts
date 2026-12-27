import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { strToU8, zipSync } from 'fflate'
import { comparar, leerCopia, restaurar } from '../src/respaldo'
import { db, type Articulo } from '../src/db'

async function crearArchivo(
  datos: { fichas: unknown[]; articulos?: unknown[]; papelera?: unknown[] },
  versionEsquema = 2,
) {
  const bytes = strToU8(JSON.stringify(datos))
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  const hash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
  const conteos: Record<string, number> = { fichas: datos.fichas.length }
  if (versionEsquema >= 2) conteos.articulos = datos.articulos?.length ?? 0
  if (versionEsquema >= 3) conteos.papelera = datos.papelera?.length ?? 0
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
    await db.transaction('rw', db.fichas, db.articulos, db.papelera, async () => {
      await db.fichas.clear()
      await db.articulos.clear()
      await db.papelera.clear()
      await db.fichas.add(fichaLocal)
      await db.articulos.add(articulo({ id: 'articulo-local' }))
      await db.papelera.add(archivadaLocal)
    })

    const antes = {
      fichas: await db.fichas.toArray(),
      articulos: await db.articulos.toArray(),
      papelera: await db.papelera.toArray(),
    }
    const foto = JSON.stringify(antes)
    const copia = {
      fecha: '2026-12-26T12:00:00.000Z',
      fichas: [fichaCopia],
      articulos: [articulo({ id: 'articulo-nuevo', doi: '10.9999/nuevo', pmid: '99999' })],
      papelera: [archivadaCopia],
    } as Awaited<ReturnType<typeof leerCopia>>

    await expect(restaurar(copia, foto)).rejects.toThrow()

    const despues = {
      fichas: await db.fichas.toArray(),
      articulos: await db.articulos.toArray(),
      papelera: await db.papelera.toArray(),
    }
    expect(despues).toEqual(antes)
  })
})
