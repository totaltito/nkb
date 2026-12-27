import { describe, expect, it } from 'vitest'
import {
  crearPaqueteMarkdown, htmlImpresion, markdownArticulo, markdownFicha,
  type BibliotecaExportable,
} from '../src/exportacion'
import { strFromU8, unzipSync } from 'fflate'
import type { Articulo, Ficha, Afirmacion } from '../src/db'

const ficha: Ficha = {
  id: 'ficha-12345678', origen: 'manual', estado: 'pendiente',
  creada: '2026-12-26T10:00:00.000Z', modificada: '2026-12-26T11:00:00.000Z',
  titulo: 'Estenosis mitral', contenido: 'Contenido con <signos> y & símbolos.',
}
const articulo: Articulo = {
  id: 'articulo-12345678', origen: 'manual', estado: 'revisado',
  creada: '2026-12-26T10:00:00.000Z', modificada: '2026-12-26T11:00:00.000Z',
  titulo: 'Artículo de prueba', autores: 'Autora, A.', anio: '2024', revista: 'Revista',
  doi: '10.1234/prueba', pmid: '', url: '', tipoEstudio: 'Cohorte',
  objetivo: '', poblacion: '', metodologia: '', resultados: 'Resultado', limitaciones: '',
  sesgo: '', conclusiones: '', relevancia: '',
}
const afirmacion: Afirmacion = {
  id: 'afirmacion-1', fichaId: ficha.id, texto: 'Afirmación vinculada',
  naturaleza: 'interpretacion', estado: 'revisada',
  respaldos: [{
    articuloId: articulo.id, ubicacion: 'Resultados, p. 4',
    fragmento: 'Fragmento de fuente', relacion: 'directa',
  }],
  creada: '2026-12-26T10:00:00.000Z', modificada: '2026-12-26T11:00:00.000Z',
}
const todo: BibliotecaExportable = {
  fichas: [ficha], articulos: [articulo], afirmaciones: [afirmacion],
}

describe('exportación Markdown y documento imprimible', () => {
  it('incluye las afirmaciones, fuentes, ubicación y fragmento en la ficha', () => {
    const texto = markdownFicha(ficha, [afirmacion], [articulo])
    expect(texto).toContain('Afirmación vinculada')
    expect(texto).toContain('Artículo de prueba')
    expect(texto).toContain('10.1234/prueba')
    expect(texto).toContain('Resultados, p. 4')
    expect(texto).toContain('Fragmento de fuente')
  })

  it('incluye los campos bibliográficos y de análisis del artículo', () => {
    const texto = markdownArticulo(articulo)
    expect(texto).toContain('Autora, A.')
    expect(texto).toContain('Tipo de estudio')
    expect(texto).toContain('Resultado')
    expect(texto).toContain('No informado')
  })

  it('crea un ZIP con documentos separados por ficha y artículo', () => {
    const archivos = unzipSync(crearPaqueteMarkdown(todo))
    const nombres = Object.keys(archivos)
    expect(nombres.some((n) => n.startsWith('fichas/'))).toBe(true)
    expect(nombres.some((n) => n.startsWith('articulos/'))).toBe(true)
    const fichaMd = strFromU8(archivos[nombres.find((n) => n.startsWith('fichas/'))!])
    expect(fichaMd).toContain('Artículo de prueba')
    expect(strFromU8(archivos['LEEME.md'])).toContain('Nursing Knowledge Base')
  })

  it('escapa HTML y prepara una vista imprimible con las fuentes', () => {
    const html = htmlImpresion(todo)
    expect(html).toContain('&lt;signos&gt;')
    expect(html).toContain('&amp; símbolos.')
    expect(html).toContain('Resultados, p. 4')
    expect(html).toContain('Guardar como PDF')
  })

  it('conserva los respaldos de afirmaciones sin ficha en Markdown y PDF', () => {
    const suelta: Afirmacion = { ...afirmacion, id: 'afirmacion-suelta', fichaId: undefined }
    const paquete = unzipSync(crearPaqueteMarkdown({ ...todo, afirmaciones: [suelta] }))
    const markdown = strFromU8(paquete['afirmaciones/sin-ficha.md'])
    const html = htmlImpresion({ ...todo, afirmaciones: [suelta] })
    expect(markdown).toContain('Resultados, p. 4')
    expect(markdown).toContain('10.1234/prueba')
    expect(html).toContain('Fragmento de fuente')
  })

  it('permite preparar la impresión de una ficha individual', () => {
    const html = htmlImpresion(todo, ficha.id)
    expect(html).toContain('Estenosis mitral')
    expect(html).not.toContain('Artículo de prueba</h1>')
  })
})
