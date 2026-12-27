import Dexie, { type Table } from 'dexie'

export const estados = ['pendiente', 'revisado', 'corregido', 'validado', 'descartado'] as const
export type Estado = (typeof estados)[number]

type Comun = {
  id: string
  origen: 'manual' | 'articulo' | 'ia'
  estado: Estado
  creada: string
  modificada: string
}

export type Ficha = Comun & { titulo: string; contenido: string }

export const camposArticulo = [
  ['titulo', 'Título'], ['autores', 'Autores'], ['anio', 'Año'], ['revista', 'Revista'],
  ['doi', 'DOI'], ['pmid', 'PMID'], ['url', 'URL'], ['tipoEstudio', 'Tipo de estudio'],
  ['objetivo', 'Objetivo'], ['poblacion', 'Población'], ['metodologia', 'Metodología'],
  ['resultados', 'Resultados principales'], ['limitaciones', 'Limitaciones'],
  ['sesgo', 'Riesgo de sesgo'], ['conclusiones', 'Conclusiones'],
  ['relevancia', 'Relevancia para enfermería'],
] as const
export type CampoArticulo = (typeof camposArticulo)[number][0]
export type Articulo = Comun & Record<CampoArticulo, string>

export type MotivoPapelera =
  | 'conflicto-id'
  | 'conflicto-doi'
  | 'conflicto-pmid'
  | 'version-anterior'
  | 'eliminado'

export type RegistroPapelera = {
  id: string
  tipo: 'ficha' | 'articulo'
  registroId: string
  motivo: MotivoPapelera
  fecha: string
  registro: Ficha | Articulo
}

// Registro opcional: se puede estudiar y crear fichas sin completar estos datos.
// Cada afirmación puede reunir varias fuentes; cada fuente conserva su ubicación.
export type RespaldoAfirmacion = {
  articuloId?: string
  ubicacion: string
  fragmento: string
  relacion: 'directa' | 'indirecta' | 'extrapolada' | 'sin-respaldo'
}

export type Afirmacion = {
  id: string
  fichaId?: string
  texto: string
  naturaleza: 'extraccion' | 'interpretacion'
  estado: 'pendiente' | 'revisada' | 'validada'
  respaldos: RespaldoAfirmacion[]
  creada: string
  modificada: string
}

export const db = new Dexie('nkb') as Dexie & {
  fichas: Table<Ficha, string>
  articulos: Table<Articulo, string>
  papelera: Table<RegistroPapelera, string>
  afirmaciones: Table<Afirmacion, string>
}
db.version(1).stores({ fichas: 'id, modificada' })
db.version(2).stores({ articulos: 'id, modificada' })
db.version(3).stores({ papelera: 'id, tipo, registroId, motivo, fecha' })
db.version(4).stores({ afirmaciones: 'id, fichaId, estado, modificada' })
