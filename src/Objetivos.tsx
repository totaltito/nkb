import { useEffect, useState } from 'react'
import { db, type ObjetivoAprendizaje } from './db'

type TipoRelacion = 'patologia' | 'caso' | 'articulo'
const vacio = { id:'', titulo:'', descripcion:'', tipoRelacion:'patologia' as TipoRelacion, destinoId:'' }

export default function Objetivos() {
  const [objetivos, setObjetivos] = useState<ObjetivoAprendizaje[]>([])
  const [patologias, setPatologias] = useState<{id:string;nombre:string}[]>([])
  const [casos, setCasos] = useState<{id:string;titulo:string}[]>([])
  const [articulos, setArticulos] = useState<{id:string;titulo:string}[]>([])
  const [borrador, setBorrador] = useState(vacio)
  const [aviso, setAviso] = useState('')

  async function cargar() {
    const [o,p,c,a] = await Promise.all([
      db.objetivos.orderBy('modificada').reverse().toArray(),
      db.patologias.toArray(), db.casos.toArray(), db.articulos.toArray(),
    ])
    setObjetivos(o)
    setPatologias(p.map(x => ({id:x.id,nombre:x.nombre})))
    setCasos(c.map(x => ({id:x.id,titulo:x.titulo})))
    setArticulos(a.map(x => ({id:x.id,titulo:x.titulo})))
  }

  useEffect(() => { void cargar() }, [])

  const destinos = borrador.tipoRelacion === 'patologia' ? patologias
    : borrador.tipoRelacion === 'caso' ? casos.map(x => ({id:x.id,nombre:x.titulo}))
    : articulos.map(x => ({id:x.id,nombre:x.titulo}))

  function editar(o: ObjetivoAprendizaje) {
    const relacion = o.relaciones[0]
    setBorrador({
      id:o.id, titulo:o.titulo, descripcion:o.descripcion,
      tipoRelacion:relacion?.tipo === 'caso' || relacion?.tipo === 'articulo' ? relacion.tipo : 'patologia',
      destinoId:relacion?.destinoId ?? '',
    })
    setAviso('')
  }

  async function guardar() {
    if (!borrador.titulo.trim()) { setAviso('Escribe un objetivo.'); return }
    const anterior = objetivos.find(x => x.id === borrador.id)
    const ahora = new Date().toISOString()
    const destino = destinos.find(x => x.id === borrador.destinoId)
    const relaciones = [...(anterior?.relaciones ?? [])]
    if (destino && !relaciones.some(x => x.destinoId === destino.id && x.tipo === borrador.tipoRelacion)) {
      relaciones.push({tipo:borrador.tipoRelacion,destinoId:destino.id,etiqueta:destino.nombre})
    }
    const registro: ObjetivoAprendizaje = {
      id:borrador.id || crypto.randomUUID(), titulo:borrador.titulo.trim(),
      descripcion:borrador.descripcion.trim(), estado:anterior?.estado ?? 'activo',
      relaciones, creada:anterior?.creada ?? ahora, modificada:ahora,
    }
    await db.objetivos.put(registro)
    setBorrador(vacio)
    setAviso('Objetivo guardado.')
    await cargar()
  }

  async function cambiarEstado(o: ObjetivoAprendizaje, estado: ObjetivoAprendizaje['estado']) {
    await db.objetivos.put({...o,estado,modificada:new Date().toISOString()})
    await cargar()
  }

  async function eliminar(o: ObjetivoAprendizaje) {
    if (!window.confirm('¿Eliminar este objetivo de aprendizaje?')) return
    await db.objetivos.delete(o.id)
    if (borrador.id === o.id) setBorrador(vacio)
    setAviso('Objetivo eliminado.')
    await cargar()
  }

  return <section className="objectives-section">
    <div className="detail-head"><div><p className="eyebrow">SIN FECHAS LÍMITE</p><h3>Mis objetivos de aprendizaje</h3></div><span className="model-tag">{objetivos.filter(x=>x.estado==='activo').length} activos</span></div>
    <p className="muted">Anota temas que quieres comprender y relaciónalos con una patología, caso o artículo. Puedes pausarlos o retomarlos cuando quieras.</p>
    <div className="objective-editor">
      <h4>{borrador.id ? 'Editar objetivo' : 'Nuevo objetivo'}</h4>
      <label>Objetivo<input value={borrador.titulo} onChange={e=>setBorrador(v=>({...v,titulo:e.target.value}))} placeholder="Ej. Comprender la regulación de la presión arterial" /></label>
      <label>Descripción (opcional)<textarea rows={2} value={borrador.descripcion} onChange={e=>setBorrador(v=>({...v,descripcion:e.target.value}))} placeholder="Qué te gustaría aprender o aclarar" /></label>
      <div className="objective-link-fields">
        <label>Vincular con<select value={borrador.tipoRelacion} onChange={e=>setBorrador(v=>({...v,tipoRelacion:e.target.value as TipoRelacion,destinoId:''}))}>
          <option value="patologia">Patología</option><option value="caso">Caso</option><option value="articulo">Artículo</option>
        </select></label>
        <label>Elemento (opcional)<select value={borrador.destinoId} onChange={e=>setBorrador(v=>({...v,destinoId:e.target.value}))}>
          <option value="">Sin vincular</option>{destinos.map(x=><option key={x.id} value={x.id}>{x.nombre}</option>)}
        </select></label>
      </div>
      <div className="glossary-actions"><button className="button button-primary" onClick={()=>void guardar()}>Guardar objetivo</button>{borrador.id && <button className="button button-secondary" onClick={()=>setBorrador(vacio)}>Cancelar</button>}</div>
      <p role="status">{aviso}</p>
    </div>
    <div className="objective-list">
      {objetivos.length===0 && <p className="muted">Todavía no has creado objetivos. Puedes añadir uno cuando quieras.</p>}
      {objetivos.map(o=><article className="objective-entry" key={o.id}>
        <div><strong>{o.titulo}</strong><span className={'objective-state '+o.estado}>{o.estado==='activo'?'Activo':o.estado==='pausado'?'Pausado':'Completado'}</span></div>
        {o.descripcion && <p>{o.descripcion}</p>}
        {o.relaciones.length>0 && <small>Relacionado con: {o.relaciones.map(r=>r.etiqueta).join(' · ')}</small>}
        <div className="objective-actions">
          <button className="button button-secondary" onClick={()=>editar(o)}>Editar</button>
          {o.estado!=='completado' && <button className="button button-secondary" onClick={()=>void cambiarEstado(o,o.estado==='activo'?'pausado':'activo')}>{o.estado==='activo'?'Pausar':'Retomar'}</button>}
          {o.estado!=='completado' && <button className="button button-secondary" onClick={()=>void cambiarEstado(o,'completado')}>Completar</button>}
          <button className="button button-secondary" onClick={()=>void eliminar(o)}>Eliminar</button>
        </div>
      </article>)}
    </div>
  </section>
}
