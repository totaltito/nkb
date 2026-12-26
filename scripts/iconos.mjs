import { mkdirSync, writeFileSync } from 'node:fs'
import { crc32, deflateSync } from 'node:zlib'

function bloque(tipo, datos) {
  const cuerpo = Buffer.concat([Buffer.from(tipo), datos])
  const largo = Buffer.alloc(4)
  largo.writeUInt32BE(datos.length)
  const control = Buffer.alloc(4)
  control.writeUInt32BE(crc32(cuerpo))
  return Buffer.concat([largo, cuerpo, control])
}

function icono(n) {
  const filas = Buffer.alloc((n * 3 + 1) * n)
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = x / n
      const v = y / n
      const libro = v > 0.32 && v < 0.68 &&
        ((u > 0.24 && u < 0.48) || (u > 0.52 && u < 0.76))
      filas.set(libro ? [255, 255, 255] : [13, 94, 89], y * (n * 3 + 1) + 1 + x * 3)
    }
  }
  const cabecera = Buffer.alloc(13)
  cabecera.writeUInt32BE(n, 0)
  cabecera.writeUInt32BE(n, 4)
  cabecera.set([8, 2, 0, 0, 0], 8)
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    bloque('IHDR', cabecera),
    bloque('IDAT', deflateSync(filas)),
    bloque('IEND', Buffer.alloc(0)),
  ])
}

mkdirSync('public', { recursive: true })
for (const n of [192, 512]) writeFileSync(`public/icono-${n}.png`, icono(n))
