import { describe, expect, it } from 'vitest'
import type { Articulo } from '../src/db'
import { cambiarEstadoCambioArticulo, clasificarCambioArticulo, detectarCambiosArticulo } from '../src/actualizacionCientifica'

const articuloBase: Articulo = {
  id: 'articulo-1',
  origen: 'articulo',
  estado: 'pendiente',
  creada: '2026-01-01T00:00:00.000Z',
  modificada: '2026-01-01T00:00:00.000Z',
  titulo: 'Estudio de válvula mitral',
  autores: 'Pérez A',
  anio: '2024',
  revista: 'Revista Clínica',
  doi: '10.1234/mitral.1',
  pmid: '123456',
  url: 'https://pubmed.ncbi.nlm.nih.gov/123456/',
  tipoEstudio: 'Cohorte',
  objetivo: 'Objetivo conservado',
  poblacion: 'Población conservada',
  metodologia: 'Metodología escrita por el usuario',
  resultados: 'Resultados revisados por el usuario',
  limitaciones: 'Limitaciones',
  sesgo: '',
  conclusiones: 'Conclusión',
  relevancia: 'Relevancia de enfermería',
  resumen: 'Resumen anterior',
}

describe('historial de actualizaciones científicas', () => {
  it('detecta diferencias y conserva los valores originales hasta que se revisen', () => {
    const cambios = detectarCambiosArticulo(articuloBase, {
      titulo: 'Título corregido',
      autores: 'Pérez A; Soto B',
      resumen: 'Resumen actualizado',
    }, 'PubMed', '2026-12-27T12:00:00.000Z', 'https://pubmed.ncbi.nlm.nih.gov/123456/')
    expect(cambios.map(c => c.campo)).toEqual(['titulo', 'autores', 'resumen'])
    expect(cambios[0].anterior).toBe('Estudio de válvula mitral')
    expect(cambios[0].nuevo).toBe('Título corregido')
    expect(cambios[0].clasificacion).toBe('metadatos')
    expect(cambios.find(c=>c.campo==='resumen')?.clasificacion).toBe('sin-clasificar')
    expect(cambios[0].urlFuente).toBe('https://pubmed.ncbi.nlm.nih.gov/123456/')
    expect(articuloBase.titulo).toBe('Estudio de válvula mitral')
    expect(articuloBase.metodologia).toBe('Metodología escrita por el usuario')
  })

  it('ignora diferencias de espacios, mayúsculas y prefijos DOI', () => {
    const cambios = detectarCambiosArticulo(articuloBase, {
      titulo: '  ESTUDIO   DE VÁLVULA MITRAL ',
      doi: 'https://doi.org/10.1234/MITRAL.1',
      autores: 'Pérez A',
    }, 'Europe PMC', '2026-12-27T12:00:00.000Z')
    expect(cambios).toEqual([])
  })

  it('no repite un cambio que ya está en el historial', () => {
    const articulo: Articulo = {
      ...articuloBase,
      historialCientifico: [{
        id: 'cambio-1', campo: 'titulo', anterior: articuloBase.titulo,
        nuevo: 'Título corregido', fuente: 'PubMed', fecha: '2026-12-26T00:00:00.000Z',
        estado: 'descartado',
      }],
    }
    const cambios = detectarCambiosArticulo(articulo, {
      titulo: 'Título corregido',
      resumen: 'Resumen nuevo',
    }, 'PubMed', '2026-12-27T12:00:00.000Z')
    expect(cambios.map(c => c.campo)).toEqual(['resumen'])
  })

  it('aplica solo el campo aceptado y conserva el historial y los apuntes', () => {
    const cambios = detectarCambiosArticulo(articuloBase, { titulo: 'Nuevo título', resumen: 'Nuevo resumen' }, 'PubMed', '2026-12-27T12:00:00.000Z')
    const conHistorial: Articulo = { ...articuloBase, historialCientifico: cambios }
    const actualizado = cambiarEstadoCambioArticulo(conHistorial, cambios[0].id, 'aplicado')
    expect(actualizado.titulo).toBe('Nuevo título')
    expect(actualizado.resumen).toBe('Resumen anterior')
    expect(actualizado.metodologia).toBe(articuloBase.metodologia)
    expect(actualizado.historialCientifico?.[0].estado).toBe('aplicado')
    expect(cambiarEstadoCambioArticulo(actualizado, cambios[0].id, 'descartado')).toBe(actualizado)
  })

  it('descarta un cambio sin modificar los metadatos guardados', () => {
    const cambios = detectarCambiosArticulo(articuloBase, { resumen: 'Resumen nuevo' }, 'Europe PMC', '2026-12-27T12:00:00.000Z')
    const conHistorial: Articulo = { ...articuloBase, historialCientifico: cambios }
    const actualizado = cambiarEstadoCambioArticulo(conHistorial, cambios[0].id, 'descartado')
    expect(actualizado.resumen).toBe('Resumen anterior')
    expect(actualizado.historialCientifico?.[0].estado).toBe('descartado')
  })
  it('no confunde títulos iguales cuando DOI o PMID identifican trabajos distintos', async () => {
    const { coincideArticuloPorIdentidad } = await import('../src/actualizacionCientifica')
    const otro = { ...articuloBase, doi: '10.9999/otro', pmid: '99999' }
    expect(coincideArticuloPorIdentidad(otro, {
      titulo: articuloBase.titulo, doi: '10.1234/mitral.1', pmid: '123456',
    })).toBe(false)
    expect(coincideArticuloPorIdentidad(articuloBase, {
      titulo: 'Título cambiado', doi: 'https://doi.org/10.1234/MITRAL.1', pmid: '',
    })).toBe(true)
  })

  it('permite al usuario clasificar manualmente una posible contradicción', () => {
    const cambios = detectarCambiosArticulo(articuloBase, { resumen: 'Resumen que podría cambiar la interpretación' }, 'PubMed', '2026-12-27T12:00:00.000Z')
    const conHistorial: Articulo = { ...articuloBase, historialCientifico: cambios }
    const clasificado = clasificarCambioArticulo(conHistorial, cambios[0].id, 'contradiccion')
    expect(clasificado.historialCientifico?.[0].clasificacion).toBe('contradiccion')
    expect(clasificado.resumen).toBe('Resumen anterior')
  })

})
