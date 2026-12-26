import { strToU8, zipSync } from 'fflate'
import { db } from './db'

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
  return { nombre, total: fichas.length }
}
