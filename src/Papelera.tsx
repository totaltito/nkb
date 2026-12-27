import { useEffect, useState } from 'react'
import { db, type RegistroPapelera, type Ficha, type Articulo } from './db'
import { campo } from './estilos'

const doi = (v: string) => {
  let valor = v.trim().toLowerCase()
  for (const prefijo of ['https://doi.org/', 'http://doi.org/', 'https://dx.doi.org/', 'http://dx.doi.org/', 'doi:']) {
    if (valor.startsWith(prefijo)) {
      valor = valor.slice(prefijo.length).trim()
      break
    }
  }
  return valor
}


export async function recuperarRegistro(p: RegistroPapelera) {
  await db.transaction('rw', db.fichas, db.articulos, db.papelera, async () => {
    const guardado = await db.papelera.get(p.id)
    if (!guardado) throw new Error('Este elemento ya no está en Papelera.')
    if (p.tipo === 'ficha') {
      const ficha = p.registro as Ficha
      const id = await db.fichas.get(ficha.id) ? crypto.randomUUID() : ficha.id
      await db.fichas.add({ ...ficha, id })
    } else {
      const articulo = p.registro as Articulo
      const actuales = await db.articulos.toArray()
      const doiCopia = doi(articulo.doi)
      const pmidCopia = articulo.pmid.trim()
      const duplicado = actuales.find(a =>
        (doiCopia && doi(a.doi) === doiCopia) ||
        (pmidCopia && a.pmid.trim() === pmidCopia))
      if (duplicado) {
        throw new Error(`No se recuperó: ya existe un artículo con el mismo DOI o PMID («${duplicado.titulo}»). No se modificó nada.`)
      }
      const id = await db.articulos.get(articulo.id) ? crypto.randomUUID() : articulo.id
      await db.articulos.add({ ...articulo, id })
    }
    await db.papelera.delete(p.id)
  })
}
function descripcion(p: RegistroPapelera) {
  const r = p.registro
  return p.tipo === 'ficha' ? (r as Ficha).titulo : (r as Articulo).titulo
}

export default function Papelera({ visible }: { visible: boolean }) {
  const [lista, setLista] = useState<RegistroPapelera[]>([])
  const [aviso, setAviso] = useState('')

  async function cargar() {
    try {
      setLista(await db.papelera.orderBy('fecha').reverse().toArray())
    } catch {
      setAviso('No se pudo leer la Papelera.')
    }
  }

  useEffect(() => { if (visible) cargar() }, [visible])

  async function recuperar(p: RegistroPapelera) {
    try {
      await recuperarRegistro(p)
      setAviso('Elemento recuperado. Si su identificador ya existía, se asignó uno nuevo para no sobrescribir el registro del teléfono.')
      await cargar()
    } catch (e) {
      setAviso(e instanceof Error ? e.message : 'No se pudo recuperar. El elemento sigue en Papelera.')
    }
  }

  return (
    <section>
      <h2>Papelera ({lista.length})</h2>
      <p>Las versiones archivadas se conservan aquí. Recuperar nunca reemplaza una ficha o artículo existente.</p>
      <p role="status">{aviso}</p>
      {lista.length === 0 ? <p>La Papelera está vacía.</p> : lista.map(p => (
        <article key={p.id} style={{ border: '1px solid #888', borderRadius: 8, padding: 12, marginBottom: 12 }}>
          <strong>{descripcion(p) || 'Sin título'}</strong>
          <p>{p.tipo === 'ficha' ? 'Ficha' : 'Artículo'} · Motivo: {p.motivo}</p>
          <p>Archivado: {new Date(p.fecha).toLocaleString('es-CL')}</p>
          <button style={campo} onClick={() => recuperar(p)}>Recuperar</button>
        </article>
      ))}
    </section>
  )
}
