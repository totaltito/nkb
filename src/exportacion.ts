import { strToU8, zipSync } from 'fflate'
import { camposArticulo, type Afirmacion, type Articulo, type Ficha } from './db'

export type BibliotecaExportable = {
  fichas: Ficha[]
  articulos: Articulo[]
  afirmaciones: Afirmacion[]
}

const etiquetasRelacion: Record<string, string> = {
  directa: 'Directa',
  indirecta: 'Indirecta',
  extrapolada: 'Extrapolada',
  'sin-respaldo': 'Sin respaldo identificado',
}

const etiquetasNaturaleza: Record<string, string> = {
  extraccion: 'Extracción del artículo',
  interpretacion: 'Interpretación',
}

const etiquetasEstado: Record<string, string> = {
  pendiente: 'Pendiente',
  revisada: 'Revisada',
  validada: 'Validada',
}

function nombreSeguro(valor: string) {
  return valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'registro'
}

function articuloPorId(articulos: Articulo[]) {
  return new Map(articulos.map((a) => [a.id, a]))
}

export function markdownArticulo(articulo: Articulo) {
  const campos = camposArticulo.map(([clave, etiqueta]) =>
    `### ${etiqueta}\n\n${articulo[clave] || 'No informado'}`,
  )
  return [
    `# ${articulo.titulo || 'Artículo sin título'}`,
    '',
    `**Estado de revisión:** ${articulo.estado}`,
    `**Última modificación:** ${articulo.modificada}`,
    '',
    ...campos,
    '',
    '> Documento de consulta exportado desde NKB. Los campos vacíos se muestran como «No informado».',
  ].join('\n')
}

export function markdownFicha(
  ficha: Ficha,
  afirmaciones: Afirmacion[],
  articulos: Articulo[],
) {
  const mapa = articuloPorId(articulos)
  const partes = [
    `# ${ficha.titulo}`,
    '',
    `**Estado:** ${ficha.estado}`,
    `**Origen:** ${ficha.origen}`,
    `**Última modificación:** ${ficha.modificada}`,
    '',
    '## Contenido de la ficha',
    '',
    ficha.contenido || 'Sin contenido registrado.',
    '',
    '## Afirmaciones y respaldos',
    '',
  ]
  if (!afirmaciones.length) partes.push('No hay afirmaciones asociadas a esta ficha.')
  for (const afirmacion of afirmaciones) {
    partes.push(
      `### ${afirmacion.texto}`,
      '',
      `- Tipo: ${etiquetasNaturaleza[afirmacion.naturaleza]}`,
      `- Revisión: ${etiquetasEstado[afirmacion.estado]}`,
    )
    if (!afirmacion.respaldos.length) partes.push('- Sin respaldo registrado.')
    for (const respaldo of afirmacion.respaldos) {
      const articulo = respaldo.articuloId ? mapa.get(respaldo.articuloId) : undefined
      partes.push(
        `- Fuente: ${articulo ? [articulo.autores, articulo.titulo, articulo.revista, articulo.anio].filter(Boolean).join('. ') : 'No vinculada o no disponible'}`,
        `  - DOI: ${articulo?.doi || 'No informado'}`,
        `  - Ubicación: ${respaldo.ubicacion || 'No informada'}`,
        `  - Relación: ${etiquetasRelacion[respaldo.relacion]}`,
      )
      if (respaldo.fragmento) partes.push(`  - Fragmento: “${respaldo.fragmento}”`)
    }
    partes.push('')
  }
  partes.push('---', '', '> Documento de consulta exportado desde NKB. Verifica las fuentes originales antes de utilizar la información en decisiones clínicas.')
  return partes.join('\n')
}

export function markdownBiblioteca(todo: BibliotecaExportable) {
  const afirmacionesSueltas = todo.afirmaciones.filter((a) => !a.fichaId)
  return [
    '# Nursing Knowledge Base (NKB)',
    '',
    `Exportación: ${new Date().toISOString()}`,
    '',
    `- Fichas: ${todo.fichas.length}`,
    `- Artículos: ${todo.articulos.length}`,
    `- Afirmaciones sin ficha: ${afirmacionesSueltas.length}`,
    '',
    'Los documentos individuales se encuentran en las carpetas «fichas» y «articulos». Las afirmaciones vinculadas y sus respaldos están dentro del documento de cada ficha.',
    '',
    'Este conjunto sirve para consulta y reutilización. Para recuperar la biblioteca dentro de NKB, utiliza el respaldo ZIP propio de la aplicación.',
  ].join('\n')
}

export function crearPaqueteMarkdown(todo: BibliotecaExportable) {
  const archivos: Record<string, Uint8Array> = {
    'LEEME.md': strToU8(markdownBiblioteca(todo)),
  }
  for (const ficha of todo.fichas) {
    const afirmaciones = todo.afirmaciones.filter((a) => a.fichaId === ficha.id)
    archivos[`fichas/${nombreSeguro(ficha.titulo)}-${ficha.id.slice(0, 8)}.md`] =
      strToU8(markdownFicha(ficha, afirmaciones, todo.articulos))
  }
  for (const articulo of todo.articulos) {
    archivos[`articulos/${nombreSeguro(articulo.titulo)}-${articulo.id.slice(0, 8)}.md`] =
      strToU8(markdownArticulo(articulo))
  }
  const sueltas = todo.afirmaciones.filter((a) => !a.fichaId)
  if (sueltas.length) {
    const mapa = articuloPorId(todo.articulos)
    archivos['afirmaciones/sin-ficha.md'] = strToU8([
      '# Afirmaciones sin ficha asociada',
      '',
      ...sueltas.flatMap((a) => [
        `## ${a.texto}`, '',
        `- Tipo: ${etiquetasNaturaleza[a.naturaleza]}`,
        `- Revisión: ${etiquetasEstado[a.estado]}`,
        ...(a.respaldos.length ? a.respaldos.flatMap((r) => {
          const articulo = r.articuloId ? mapa.get(r.articuloId) : undefined
          return [
            `- Fuente: ${articulo ? [articulo.autores, articulo.titulo, articulo.revista, articulo.anio].filter(Boolean).join('. ') : 'No vinculada o no disponible'}`,
            `  - DOI: ${articulo?.doi || 'No informado'}`,
            `  - Ubicación: ${r.ubicacion || 'No informada'}`,
            `  - Relación: ${etiquetasRelacion[r.relacion]}`,
            ...(r.fragmento ? [`  - Fragmento: “${r.fragmento}”`] : []),
          ]
        }) : ['- Sin respaldo registrado.']),
        '',
      ]),
    ].join('\n'))
  }
  return zipSync(archivos)
}

function escaparHtml(valor: string) {
  return valor.replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

function parrafo(valor: string) {
  return escaparHtml(valor || 'No informado').replace(/\n/g, '<br>')
}

function htmlFicha(ficha: Ficha, afirmaciones: Afirmacion[], articulos: Articulo[]) {
  const mapa = articuloPorId(articulos)
  const evidencias = afirmaciones.map((a) => `
    <article class="afirmacion">
      <h3>${parrafo(a.texto)}</h3>
      <p><strong>${etiquetasNaturaleza[a.naturaleza]}</strong> · ${etiquetasEstado[a.estado]}</p>
      ${a.respaldos.length ? a.respaldos.map((r) => {
        const art = r.articuloId ? mapa.get(r.articuloId) : undefined
        return `<div class="fuente"><p><strong>Fuente:</strong> ${parrafo(art ? [art.autores, art.titulo, art.revista, art.anio].filter(Boolean).join('. ') : 'No vinculada o no disponible')}</p><p><strong>DOI:</strong> ${parrafo(art?.doi || 'No informado')}</p><p><strong>Ubicación:</strong> ${parrafo(r.ubicacion || 'No informada')} · <strong>Relación:</strong> ${etiquetasRelacion[r.relacion]}</p>${r.fragmento ? `<blockquote>${parrafo(r.fragmento)}</blockquote>` : ''}</div>`
      }).join('') : '<p>Sin respaldo registrado.</p>'}
    </article>`).join('')
  return `<section class="documento"><h1>${parrafo(ficha.titulo)}</h1><p class="meta">Ficha · Estado: ${ficha.estado} · Modificada: ${ficha.modificada}</p><h2>Contenido</h2><div class="contenido">${parrafo(ficha.contenido || 'Sin contenido registrado.')}</div><h2>Afirmaciones y respaldos</h2>${evidencias || '<p>No hay afirmaciones asociadas.</p>'}</section>`
}

function htmlArticulo(articulo: Articulo) {
  const campos = camposArticulo.map(([clave, etiqueta]) =>
    `<div class="campo"><h3>${etiqueta}</h3><p>${parrafo(articulo[clave])}</p></div>`,
  ).join('')
  return `<section class="documento"><h1>${parrafo(articulo.titulo)}</h1><p class="meta">Artículo · Estado: ${articulo.estado} · Modificada: ${articulo.modificada}</p>${campos}</section>`
}

export function htmlImpresion(todo: BibliotecaExportable, fichaId?: string) {
  const fichas = fichaId ? todo.fichas.filter((f) => f.id === fichaId) : todo.fichas
  const afirmaciones = todo.afirmaciones
  const contenidoFichas = fichas.map((f) =>
    htmlFicha(f, afirmaciones.filter((a) => a.fichaId === f.id), todo.articulos),
  ).join('')
  const contenidoArticulos = fichaId ? '' : todo.articulos.map(htmlArticulo).join('')
  const sueltas = fichaId ? [] : afirmaciones.filter((a) => !a.fichaId)
  const mapaArticulos = articuloPorId(todo.articulos)
  const contenidoSueltas = sueltas.map((a) => {
    const fuentes = a.respaldos.map((r) => {
      const art = r.articuloId ? mapaArticulos.get(r.articuloId) : undefined
      return `<div class="fuente"><p><strong>Fuente:</strong> ${parrafo(art ? [art.autores, art.titulo, art.revista, art.anio].filter(Boolean).join('. ') : 'No vinculada o no disponible')}</p><p><strong>DOI:</strong> ${parrafo(art?.doi || 'No informado')}</p><p><strong>Ubicación:</strong> ${parrafo(r.ubicacion || 'No informada')} · <strong>Relación:</strong> ${etiquetasRelacion[r.relacion]}</p>${r.fragmento ? `<blockquote>${parrafo(r.fragmento)}</blockquote>` : ''}</div>`
    }).join('') || '<p>Sin respaldo registrado.</p>'
    return `<section class="documento"><h2>${parrafo(a.texto)}</h2><p>${etiquetasNaturaleza[a.naturaleza]} · ${etiquetasEstado[a.estado]}</p>${fuentes}</section>`
  }).join('')
  const titulo = fichaId ? (fichas[0]?.titulo || 'Ficha NKB') : 'Biblioteca NKB'
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${parrafo(titulo)}</title><style>
    body{font-family:Arial,sans-serif;color:#17212b;line-height:1.5;margin:24px}h1{font-size:24px;border-bottom:2px solid #426b68;padding-bottom:8px}h2{font-size:19px;margin-top:24px}h3{font-size:15px;margin-bottom:4px}.meta{color:#555;font-size:12px}.documento{page-break-after:always;break-after:page}.documento:last-child{page-break-after:auto;break-after:auto}.contenido{white-space:normal}.afirmacion,.campo{margin:12px 0;padding:8px;border:1px solid #ddd;break-inside:avoid}.fuente{margin:8px 0 8px 12px;padding-left:10px;border-left:3px solid #ddd}blockquote{margin:8px 0;padding:8px;background:#f5f5f5}.aviso{font-size:11px;color:#555;margin-top:24px}
    @media print{body{margin:14mm}.no-print{display:none}.documento{break-after:page}.documento:last-child{break-after:auto}}
  </style></head><body><div class="no-print"><p>Documento preparado por NKB. En el menú de impresión de Chrome, elige «Guardar como PDF».</p><button onclick="window.print()">Imprimir / Guardar como PDF</button></div><h1>${parrafo(titulo)}</h1><p class="meta">Generado: ${new Date().toLocaleString('es-CL')}</p>${contenidoFichas}${contenidoArticulos}${contenidoSueltas}<p class="aviso">Documento de consulta. No reemplaza el respaldo ZIP de NKB ni la revisión de las fuentes originales. Verifica la información antes de utilizarla en decisiones clínicas.</p><script>window.addEventListener('load',()=>setTimeout(()=>window.print(),300))</script></body></html>`
}

export async function leerBibliotecaExportable(): Promise<BibliotecaExportable> {
  const { db } = await import('./db')
  return db.transaction('r', db.fichas, db.articulos, db.afirmaciones, async () => {
    const [fichas, articulos, afirmaciones] = await Promise.all([
      db.fichas.toArray(), db.articulos.toArray(), db.afirmaciones.toArray(),
    ])
    return { fichas, articulos, afirmaciones }
  })
}

export function descargarMarkdown(texto: string, nombre: string) {
  const url = URL.createObjectURL(new Blob([texto], { type: 'text/markdown;charset=utf-8' }))
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombre
  enlace.click()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}

export function descargarZipMarkdown(todo: BibliotecaExportable) {
  const bytes = crearPaqueteMarkdown(todo)
  const fecha = new Date().toISOString().slice(0, 10)
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/zip' }))
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = `nkb-documentos-markdown-${fecha}.zip`
  enlace.click()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}

export function abrirVentanaImpresion() {
  return window.open('', '_blank')
}

export function mostrarImpresion(ventana: Window, html: string) {
  ventana.document.open()
  ventana.document.write(html)
  ventana.document.close()
}
