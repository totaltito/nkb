import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import { z } from 'zod'
import { db, estados, camposArticulo, type Articulo, type CampoArticulo, type Ficha } from './db'

export class ErrorCopia extends Error {}

const comun = {
  id: z.string().min(1),
  origen: z.enum(['manual', 'articulo', 'ia']),
  estado: z.enum(estados),
  creada: z.string(),
  modificada: z.string(),
}
const textos = Object.fromEntries(
  camposArticulo.map(([k]) => [k, z.string()]),
) as Record<CampoArticulo, z.ZodString>

const esquemaManifiesto = z.object({
  formato: z.literal('nkb-respaldo'),
  versionFormato: z.literal(1),
  versionEsquema: z.union([z.literal(1), z.literal(2)]),
  fecha: z.string(),
  conteos: z.object({ fichas: z.number(), articulos: z.number().optional() }),
  archivos: z.object({ 'datos.json': z.string() }),
})
const esquemaDatos = z.object({
  fichas: z.array(z.object({ ...comun, titulo: z.string(), contenido: z.string() })),
  articulos: z.array(z.object({ ...comun, ...textos })).optional(),
})

async function huella(datos: Uint8Array) {
  const hash = await crypto.subtle.digest('SHA-256', datos)
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('')
}

const normalizarDoi = (valor: string) => valor.trim().toLowerCase()
  .replace(/^https?:\/\/(dx\.)?doi\.org\//, '').replace(/^doi:\s*/, '')

async function actual() {
  return { fichas: await db.fichas.toArray(), articulos: await db.articulos.toArray() }
}

export async function exportar() {
  const todo = await db.transaction('r', db.fichas, db.articulos, actual)
  const datos = strToU8(JSON.stringify(todo))
  const fecha = new Date().toISOString()
  const manifiesto = {
    formato: 'nkb-respaldo',
    versionFormato: 1,
    versionEsquema: 2,
    fecha,
    conteos: { fichas: todo.fichas.length, articulos: todo.articulos.length },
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
  return { nombre, conteos: manifiesto.conteos, foto: JSON.stringify(todo) }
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
  const leido = esquemaDatos.parse(JSON.parse(strFromU8(datos)))
  const fichas = leido.fichas as Ficha[]
  const articulos = (leido.articulos ?? null) as Articulo[] | null
  const sinRepetir = (l: { id: string }[]) => new Set(l.map((x) => x.id)).size === l.length
  if (
    (manifiesto.versionEsquema === 2 && !articulos) ||
    fichas.length !== manifiesto.conteos.fichas ||
    (articulos?.length ?? 0) !== (manifiesto.conteos.articulos ?? 0) ||
    !sinRepetir(fichas) || !sinRepetir(articulos ?? [])
  ) {
    throw new ErrorCopia('El contenido de la copia no coincide.')
  }
  return { fecha: manifiesto.fecha, fichas, articulos }
}

type Registro = { id: string; titulo: string; modificada: string }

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
  }
}

export async function restaurar(copia: Awaited<ReturnType<typeof leerCopia>>, foto: string) {
  return db.transaction('rw', db.fichas, db.articulos, async () => {
    if (JSON.stringify(await actual()) !== foto) {
      throw new ErrorCopia('Los datos cambiaron. Guarda la copia actual y vuelve a elegir el archivo.')
    }

    const fichasActuales = await db.fichas.toArray()
    const idsFichas = new Set(fichasActuales.map((f) => f.id))
    const fichasNuevas = copia.fichas.filter((f) => !idsFichas.has(f.id))
    await db.fichas.bulkAdd(fichasNuevas)

    let articulosNuevos = 0
    let articulosEnConflicto = 0
    if (copia.articulos) {
      const articulosActuales = await db.articulos.toArray()
      const ids = new Set(articulosActuales.map((a) => a.id))
      const dois = new Set(articulosActuales.map((a) => normalizarDoi(a.doi)).filter(Boolean))
      const pmids = new Set(articulosActuales.map((a) => a.pmid.trim()).filter(Boolean))
      const aceptados: Articulo[] = []
      for (const a of copia.articulos) {
        const doi = normalizarDoi(a.doi)
        const pmid = a.pmid.trim()
        if (ids.has(a.id) || (doi && dois.has(doi)) || (pmid && pmids.has(pmid))) {
          articulosEnConflicto++
          continue
        }
        aceptados.push(a)
        ids.add(a.id)
        if (doi) dois.add(doi)
        if (pmid) pmids.add(pmid)
      }
      await db.articulos.bulkAdd(aceptados)
      articulosNuevos = aceptados.length
    }
    return {
      fichasNuevas: fichasNuevas.length,
      fichasEnConflicto: copia.fichas.length - fichasNuevas.length,
      articulosNuevos,
      articulosEnConflicto,
    }
  })
}
