import Dexie, { type Table } from 'dexie'

export const estados = ['pendiente', 'revisado', 'corregido', 'validado', 'descartado'] as const
export type Estado = (typeof estados)[number]

export type Ficha = {
  id: string
  titulo: string
  contenido: string
  origen: 'manual' | 'articulo' | 'ia'
  estado: Estado
  creada: string
  modificada: string
}

export const db = new Dexie('nkb') as Dexie & { fichas: Table<Ficha, string> }
db.version(1).stores({ fichas: 'id, modificada' })
