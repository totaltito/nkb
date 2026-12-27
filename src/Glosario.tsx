import { useEffect, useMemo, useState } from 'react'
import { db, type Articulo, type ConceptoEstudio } from './db'
import { buscarDuplicados } from './glosario'

const vacio = { id: '', nombre: '', explicacionPersonal: '', etiquetasTexto: '', articuloId: '', ubicacion: '' }

export default function Glosario() {
  const [conceptos, setConceptos] = useState<ConceptoEstudio[]>([])
  const [articulos, setArticulos] = useState<Articulo[]>([])
  const [borrador, setBorrador] = useState(vacio)
  const [busqueda, setBusqueda] = useState('')
  const [aviso, setAviso] = useState('')

  async function cargar() {
    const [terminos, fuentes] = await Promise.all([
      db.conceptos.toArray(),
      db.articulos.toArray(),
    ])
    setConceptos(terminos.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')))
    setArticulos(fuentes.sort((a, b) => a.titulo.localeCompare(b.titulo, 'es')))
  }

  useEffect(() => { void cargar() }, [])

  const duplicados = useMemo(
    () => buscarDuplicados(borrador.nombre, conceptos, borrador.id),
    [borrador.nombre, borrador.id, conceptos],
  )
  const filtrados = useMemo(() => conceptos.filter(c =>
    (c.nombre + ' ' + c.explicacionPersonal + ' ' + c.etiquetas.join(' ')).toLocaleLowerCase('es').includes(busqueda.toLocaleLowerCase('es')),
  ), [conceptos, busqueda])

  async function guardar() {
    if (!borrador.nombre.trim()) { setAviso('Escribe el término.'); return }
    if (duplicados.length) { setAviso('Ya existe un término con ese nombre. Abre el existente para ampliarlo.'); return }
    const anterior = conceptos.find(c => c.id === borrador.id)
    const ahora = new Date().toISOString()
    const articuloIds = new Set(anterior?.articuloIds ?? [])
    const ubicaciones = [...(anterior?.ubicaciones ?? [])]
    if (borrador.articuloId) {
      articuloIds.add(borrador.articuloId)
      if (!ubicaciones.some(u => u.articuloId === borrador.articuloId && u.ubicacion === borrador.ubicacion.trim())) {
        ubicaciones.push({ articuloId: borrador.articuloId, ubicacion: borrador.ubicacion.trim() || 'Referencia general' })
      }
    }
    const registro: ConceptoEstudio = {
      id: borrador.id || crypto.randomUUID(),
      nombre: borrador.nombre.trim(),
      explicacionPersonal: borrador.explicacionPersonal.trim(),
      articuloIds: [...articuloIds],
      ubicaciones,
      etiquetas: [...new Set(borrador.etiquetasTexto.split(',').map(x => x.trim()).filter(Boolean))],
      creada: anterior?.creada ?? ahora,
      modificada: ahora,
    }
    await db.conceptos.put(registro)
    setBorrador(vacio)
    setAviso('Término guardado en tu glosario personal.')
    await cargar()
  }

  function editar(c: ConceptoEstudio) {
    const primera = c.ubicaciones[0]
    setBorrador({
      id: c.id, nombre: c.nombre, explicacionPersonal: c.explicacionPersonal,
      etiquetasTexto: c.etiquetas.join(', '), articuloId: primera?.articuloId ?? '',
      ubicacion: primera?.ubicacion ?? '',
    })
    setAviso('')
  }

  return <section className="glossary-page">
    <div className="page-intro">
      <p className="eyebrow">CONOCIMIENTO PERSONAL</p>
      <h2>Glosario científico</h2>
      <p>Reúne términos y tus propias explicaciones. Puedes vincularlos a artículos para conservar el contexto de estudio.</p>
    </div>
    <div className="glossary-editor">
      <h3>{borrador.id ? 'Editar término' : 'Añadir término'}</h3>
      <label>Término<input value={borrador.nombre} onChange={e => setBorrador(v => ({ ...v, nombre: e.target.value }))} placeholder="Ej. Precarga" /></label>
      {duplicados.length > 0 && <p className="glossary-warning">Ya existe: {duplicados.map(x => x.nombre).join(', ')}. Puedes abrirlo desde la lista.</p>}
      <label>Mi explicación<textarea rows={3} value={borrador.explicacionPersonal} onChange={e => setBorrador(v => ({ ...v, explicacionPersonal: e.target.value }))} placeholder="Escribe una explicación con tus palabras. Se identificará como definición personal." /></label>
      <label>Etiquetas personales<input value={borrador.etiquetasTexto} onChange={e => setBorrador(v => ({ ...v, etiquetasTexto: e.target.value }))} placeholder="hemodinámica, cardiovascular" /></label>
      <label>Vincular con un artículo (opcional)
        <select value={borrador.articuloId} onChange={e => setBorrador(v => ({ ...v, articuloId: e.target.value }))}>
          <option value="">Sin artículo vinculado</option>
          {articulos.map(a => <option key={a.id} value={a.id}>{a.titulo}</option>)}
        </select>
      </label>
      {borrador.articuloId && <label>Ubicación dentro del artículo<input value={borrador.ubicacion} onChange={e => setBorrador(v => ({ ...v, ubicacion: e.target.value }))} placeholder="Ej. Introducción, sección 2" /></label>}
      <div className="glossary-actions">
        <button className="button button-primary" onClick={() => void guardar()} disabled={duplicados.length > 0}>Guardar término</button>
        {borrador.id && <button className="button button-secondary" onClick={() => { setBorrador(vacio); setAviso('Edición cancelada.') }}>Cancelar</button>}
      </div>
      <p role="status">{aviso}</p>
    </div>
    <div className="glossary-list">
      <div className="detail-head"><h3>Mis términos ({conceptos.length})</h3><input aria-label="Buscar término" value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Buscar en el glosario" /></div>
      {!filtrados.length && <p className="muted">Todavía no hay términos guardados que coincidan.</p>}
      {filtrados.map(c => <article className="glossary-entry" key={c.id}>
        <div><strong>{c.nombre}</strong><span className="glossary-origin">Definición personal</span></div>
        <p>{c.explicacionPersonal || 'Aún no has escrito una explicación.'}</p>
        {c.etiquetas.length > 0 && <div className="study-tag-list">{c.etiquetas.map(tag => <span className="study-tag" key={tag}>{tag}</span>)}</div>}
        {c.articuloIds.length > 0 && <small>Artículos vinculados: {c.articuloIds.map(id => articulos.find(a => a.id === id)?.titulo ?? 'Artículo no disponible').join(' · ')}</small>}
        <button className="button button-secondary" onClick={() => editar(c)}>Editar término</button>
      </article>)}
    </div>
  </section>
}
