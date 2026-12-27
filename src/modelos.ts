import type { Patologia } from './db'

export type ModeloEducativo = {
  id: string
  titulo: string
  descripcion: string
  sistemaId: string
  componente: 'ciclo-cardiaco'
  nivel: 'introductorio' | 'en-desarrollo' | 'revisado'
  estadoRevision: 'pendiente-de-verificar' | 'en-revision' | 'revisado'
  variantes: ('normal' | 'estenosis' | 'insuficiencia')[]
  fuentes: { titulo: string; url: string }[]
}

export const MODELOS_EDUCATIVOS: ModeloEducativo[] = [
  {
    id: 'ciclo-cardiaco',
    titulo: 'Ciclo cardíaco y válvula mitral',
    descripcion: 'Explora las fases del llenado y la eyección ventricular y la función de la válvula mitral.',
    sistemaId: 'cardiovascular',
    componente: 'ciclo-cardiaco',
    nivel: 'introductorio',
    estadoRevision: 'pendiente-de-verificar',
    variantes: ['normal', 'estenosis', 'insuficiencia'],
    fuentes: [
      { titulo: 'NCBI Bookshelf — Physiology, Cardiac Cycle', url: 'https://www.ncbi.nlm.nih.gov/books/NBK459327/' },
      { titulo: 'NCBI Bookshelf — Mitral Stenosis', url: 'https://www.ncbi.nlm.nih.gov/books/NBK430742/' },
      { titulo: 'NCBI Bookshelf — Physiology, Cardiac', url: 'https://www.ncbi.nlm.nih.gov/books/NBK526089/' },
    ],
  },
]

export function modelosVinculados(patologia: Patologia, ids: string[]) {
  return MODELOS_EDUCATIVOS.filter(modelo =>
    ids.includes(modelo.id) && modelo.sistemaId === patologia.sistemaId,
  )
}
