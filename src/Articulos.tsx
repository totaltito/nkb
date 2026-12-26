import { useEffect, useState } from 'react'
import { db, estados, camposArticulo, type Articulo, type Estado } from './db'
import { campo } from './estilos'

const vacio = {
  ...(Object.fromEntries(camposArticulo.map(([k]) => [k, ''])) as Record<
    (typeof camposArticulo)[number][0], string>),
  id: '',
  estado: 'pendiente' as Estado,
}

const limpiarDoi = (d: string) =>
  d.trim().toLowerCase().replace(/^(https?:\/\/(dx\.)?doi\.org\/|doi:\s*)/, '')

export default function Articulos({ visible }: { visible: boolean }) {
  const [lista, setLista] = useState<Articulo[]>([])
  const [borrador, setBorrador] = useState(vacio)
  const [aviso, setAviso] = useState('')

  async function cargar() {
    try {
      setLista(await db.articulos.orderBy('modificada').reverse().toArray())
    } catch {
      setAviso('No se pudieron leer los artículos.')
    }
  }

  useEffect(() => {
    if (visible) cargar()
  }, [visible])

  async function guardar() {
    if (!borrador.titulo.trim()) {
      setAviso('Escribe un título.')
      return
    }
    const doi = limpiarDoi(borrador.doi)
    const pmid = borrador.pmid.trim()
    const repetido = lista.find((a) => a.id !== borrador.id &&
      ((doi && limpiarDoi(a.doi) === doi) || (pmid && a.pmid === pmid)))
    if (repetido) {
      setAviso(`Ya está registrado: «${repetido.titulo}». No se guardó.`)
      return
    }
    try {
      const ahora = new Date().toISOString()
      const anterior = lista.find((a) => a.id === borrador.id)
      await db.articulos.put({
        ...borrador,
        doi,
        pmid,
        id: borrador.id || crypto.randomUUID(),
        origen: anterior?.origen ?? 'manual',
        creada: anterior?.creada ?? ahora,
        modificada: ahora,
      })
      setBorrador(vacio)
      setAviso('Artículo guardado.')
      await cargar()
    } catch {
      setAviso('No se pudo guardar.')
    }
  }

  return (
    <section>
      <h2>{borrador.id ? 'Editar artículo' : 'Nuevo artículo'}</h2>
      <p>Solo el título es obligatorio. Un campo vacío significa «no disponible».</p>
      {camposArticulo.map(([clave, nombre], i) => (
        <label key={clave}>
          {nombre}
          {i < 8 ? (
            <input style={campo} value={borrador[clave]}
              onChange={(e) => setBorrador({ ...borrador, [clave]: e.target.value })} />
          ) : (
            <textarea style={campo} rows={3} value={borrador[clave]}
              onChange={(e) => setBorrador({ ...borrador, [clave]: e.target.value })} />
          )}
        </label>
      ))}
      <label>
        Estado de revisión
        <select style={campo} value={borrador.estado}
          onChange={(e) => setBorrador({ ...borrador, estado: e.target.value as Estado })}>
          {estados.map((e) => <option key={e}>{e}</option>)}
        </select>
      </label>
      <button style={campo} onClick={guardar}>Guardar artículo</button>
      {borrador.id && <button style={campo} onClick={() => setBorrador(vacio)}>Cancelar</button>}
      <p role="status">{aviso}</p>

      <h2>Mis artículos ({lista.length})</h2>
      {lista.map((a) => (
        <button key={a.id} style={{ ...campo, textAlign: 'left' }}
          onClick={() => { setBorrador(a); setAviso(''); window.scrollTo(0, 0) }}>
          <strong>{a.titulo}</strong>
          <br />
          {[a.autores, a.anio].filter(Boolean).join(' · ') || 'Sin autores ni año'}
        </button>
      ))}
    </section>
  )
}
