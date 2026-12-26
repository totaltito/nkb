import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import { z } from 'zod'
import { db, estados, type Ficha } from './db'

export const VERSION = '0.5.0'
export class ErrorCopia extends Error {}

const esquemaManifiesto = z.object({
  formato: z.literal('nkb-respaldo'),
  versionFormato: z.literal(1),
  versionEsquema: z.literal(1),
  fecha: z.string(),
  conteos: z.object({ fichas: z.number() }),
  archivos: z.object({ 'datos.json': z.string() }),
})

const esquemaDatos = z.object({
  fichas: z.array(z.object({
    id: z.string().min(1),
    titulo: z.string(),
    contenido: z.string(),
    origen: z.enum(['manual', 'articulo', 'ia']),
    estado: z.enum(estados),
    creada: z.string(),
    modificada: z.string(),
  })),
})

export async function huella(datos: Uint8Array) {
  const hash = await crypto.subtle.digest('SHA-256', datos)
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('')
}

export async function exportar() {
  const fichas = await db.fichas.toArray()
  const datos = strToU8(JSON.stringify({ fichas }))
  const fecha = new Date().toISOString()
  const manifiesto = {
    formato: 'nkb-respaldo',
    versionFormato: 1,
    versionEsquema: 1,
    fecha,
    conteos: { fichas: fichas.length },
    archivos: { 'datos.json': await huella(datos) },
  }
  const zip = zipSync({
    'manifest.json': strToU8(JSON.stringify(manifiesto)),
    'datos.json': datos,
  })
  const nombre = `nkb-respaldo-${fecha.slice(0, 19).replace(/:/g, '-')}.zip`
  const url = URL.createObjectURL(new Blob([zip], { type: 'application/zip' }))
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombre
  enlace.click()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
  return { nombre, total: fichas.length, foto: JSON.stringify(fichas) }
}

export async function leerCopia(archivo: File) {
  const zip = unzipSync(new Uint8Array(await archivo.arrayBuffer()))
  const m = zip['manifest.json']
  const datos = zip['datos.json']
  if (!m || !datos) throw new ErrorCopia('No es una copia de NKB.')
  const manifiesto = esquemaManifiesto.parse(JSON.parse(strFromU8(m)))
  if ((await huella(datos)) !== manifiesto.archivos['datos.json']) {
    throw new ErrorCopia('La copia está dañada o fue alterada.')
  }
  const { fichas } = esquemaDatos.parse(JSON.parse(strFromU8(datos)))
  const unicas = new Set(fichas.map((f) => f.id)).size
  if (fichas.length !== manifiesto.conteos.fichas || unicas !== fichas.length) {
    throw new ErrorCopia('Las cantidades de la copia no coinciden.')
  }
  return { fecha: manifiesto.fecha, fichas: fichas as Ficha[] }
}

export function comparar(telefono: Ficha[], copia: Ficha[]) {
  const actuales = new Map(telefono.map((f) => [f.id, f]))
  const enCopia = new Set(copia.map((f) => f.id))
  const claves = ['titulo', 'contenido', 'origen', 'estado', 'creada', 'modificada'] as const
  const nuevas: Ficha[] = []
  const cambian: { copia: Ficha; telefono: Ficha }[] = []
  let iguales = 0
  for (const f of copia) {
    const actual = actuales.get(f.id)
    if (!actual) nuevas.push(f)
    else if (claves.every((k) => actual[k] === f[k])) iguales++
    else cambian.push({ copia: f, telefono: actual })
  }
  const soloTelefono = telefono.filter((f) => !enCopia.has(f.id))
  return { nuevas, cambian, iguales, soloTelefono }
}

export async function restaurar(fichas: Ficha[], foto: string, reemplazar: boolean) {
  await db.transaction('rw', db.fichas, async () => {
    if (JSON.stringify(await db.fichas.toArray()) !== foto) {
      throw new ErrorCopia('Las fichas cambiaron. Vuelve a elegir el archivo.')
    }
    if (reemplazar) await db.fichas.clear()
    await db.fichas.bulkPut(fichas)
  })
}
