import { useEffect, useState } from 'react'
import { db, estados, type Estado, type Ficha } from './db'
import { campo } from './estilos'

const vacia = { id: '', titulo: '', contenido: '', estado: 'pendiente' as Estado }

export default function Fichas({ visible }: { visible: boolean }) {
  const [fichas, setFichas] = useState<Ficha[]>([])
  const [borrador, setBorrador] = useState(vacia)
  const [aviso, setAviso] = useState('')

  async function cargar() {
    try {
      setFichas(await db.fichas.orderBy('modificada').reverse().toArray())
    } catch {
      setAviso('No se pudieron leer las fichas.')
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
    try {
      const ahora = new Date().toISOString()
      const anterior = fichas.find((f) => f.id === borrador.id)
      await db.fichas.put({
        ...borrador,
        id: borrador.id || crypto.randomUUID(),
        origen: anterior?.origen ?? 'manual',
        creada: anterior?.creada ?? ahora,
        modificada: ahora,
      })
      setBorrador(vacia)
      setAviso('Ficha guardada.')
      await cargar()
    } catch {
      setAviso('No se pudo guardar.')
    }
  }

  return (
    <section>
      <h2>{borrador.id ? 'Editar ficha' : 'Nueva ficha'}</h2>
      <input style={campo} placeholder="Título" value={borrador.titulo}
        onChange={(e) => setBorrador({ ...borrador, titulo: e.target.value })} />
      <textarea style={campo} rows={6} placeholder="Contenido" value={borrador.contenido}
        onChange={(e) => setBorrador({ ...borrador, contenido: e.target.value })} />
      <select style={campo} value={borrador.estado}
        onChange={(e) => setBorrador({ ...borrador, estado: e.target.value as Estado })}>
        {estados.map((e) => <option key={e}>{e}</option>)}
      </select>
      <button style={campo} onClick={guardar}>Guardar</button>
      {borrador.id && <button style={campo} onClick={() => setBorrador(vacia)}>Cancelar</button>}
      <p role="status">{aviso}</p>

      <h2>Mis fichas ({fichas.length})</h2>
      {fichas.map((f) => (
        <button key={f.id} style={{ ...campo, textAlign: 'left' }}
          onClick={() => { setBorrador(f); setAviso(''); window.scrollTo(0, 0) }}>
          <strong>{f.titulo}</strong>
          <br />
          {f.estado} · {new Date(f.modificada).toLocaleString('es-CL')}
        </button>
      ))}
    </section>
  )
}
