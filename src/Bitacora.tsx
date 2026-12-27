import { useEffect, useMemo, useState } from 'react'
import { db, type EntradaBitacora } from './db'

export default function Bitacora() {
  const [entradas, setEntradas] = useState<EntradaBitacora[]>([])
  const [articulos, setArticulos] = useState<{id:string;titulo:string}[]>([])
  const [casos, setCasos] = useState<{id:string;titulo:string}[]>([])
  const [contenido, setContenido] = useState('')
  const [duracion, setDuracion] = useState('')
  const [articuloId, setArticuloId] = useState('')
  const [casoId, setCasoId] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [editando, setEditando] = useState<string | null>(null)
  const [aviso, setAviso] = useState('')

  async function cargar() {
    const [registros, arts, casosActuales] = await Promise.all([
      db.bitacora.toArray().then(registros=>registros.sort((a,b)=>b.fecha.localeCompare(a.fecha))),
      db.articulos.toArray(),
      db.casos.toArray(),
    ])
    setEntradas(registros)
    setArticulos(arts.map(a=>({id:a.id,titulo:a.titulo})).sort((a,b)=>a.titulo.localeCompare(b.titulo,'es')))
    setCasos(casosActuales.map(c=>({id:c.id,titulo:c.titulo})).sort((a,b)=>a.titulo.localeCompare(b.titulo,'es')))
  }

  useEffect(()=>{void cargar()},[])

  const visibles = useMemo(()=>{
    const q=busqueda.trim().toLocaleLowerCase('es')
    return q ? entradas.filter(e=>e.contenido.toLocaleLowerCase('es').includes(q)
      || articulos.find(a=>a.id===e.articuloId)?.titulo.toLocaleLowerCase('es').includes(q)
      || casos.find(c=>c.id===e.casoId)?.titulo.toLocaleLowerCase('es').includes(q)) : entradas
  },[entradas,articulos,casos,busqueda])

  function limpiarFormulario() {
    setContenido('');setDuracion('');setArticuloId('');setCasoId('');setEditando(null)
  }

  async function guardar() {
    const texto=contenido.trim()
    if(!texto){setAviso('Escribe una idea, aprendizaje o duda de esta sesión.');return}
    const minutos=duracion.trim()?Number(duracion):undefined
    if(minutos!==undefined&&(!Number.isInteger(minutos)||minutos<1||minutos>600)){
      setAviso('La duración debe ser un número entero entre 1 y 600 minutos.');return
    }
    const ahora=new Date().toISOString()
    if(editando){
      const anterior=await db.bitacora.get(editando)
      if(!anterior)return
      await db.bitacora.put({...anterior,contenido:texto,duracionMin:minutos,articuloId:articuloId||undefined,casoId:casoId||undefined,modificada:ahora})
      setAviso('Registro actualizado.')
    }else{
      await db.bitacora.add({id:crypto.randomUUID(),fecha:ahora,contenido:texto,duracionMin:minutos,articuloId:articuloId||undefined,casoId:casoId||undefined,creada:ahora,modificada:ahora})
      setAviso('Sesión registrada en tu bitácora local.')
    }
    limpiarFormulario()
    await cargar()
  }

  function editar(entrada:EntradaBitacora) {
    setEditando(entrada.id);setContenido(entrada.contenido)
    setDuracion(entrada.duracionMin?String(entrada.duracionMin):'')
    setArticuloId(entrada.articuloId??'');setCasoId(entrada.casoId??'')
    setAviso('Editando registro.')
  }

  async function eliminar(entrada:EntradaBitacora) {
    if(!window.confirm('¿Eliminar este registro de la bitácora?'))return
    await db.bitacora.delete(entrada.id)
    if(editando===entrada.id)limpiarFormulario()
    await cargar()
    setAviso('Registro eliminado.')
  }

  return <section className="study-journal">
    <div className="page-intro">
      <p className="eyebrow">REGISTRO PERSONAL Y VOLUNTARIO</p>
      <h2>Bitácora de estudio</h2>
      <p>Anota una idea que te llevas, una duda o el siguiente paso. No es obligatoria y no califica tu aprendizaje.</p>
    </div>
    <section className="journal-editor">
      <h3>{editando?'Editar registro':'Registro rápido de sesión'}</h3>
      <label>¿Qué te llevas de esta sesión?
        <textarea rows={4} value={contenido} onChange={e=>setContenido(e.target.value)} placeholder="Una idea importante, algo que comprendiste, una duda que surgió o qué quieres revisar después…" />
      </label>
      <div className="journal-fields">
        <label>Duración en minutos (opcional)
          <input type="number" min="1" max="600" value={duracion} onChange={e=>setDuracion(e.target.value)} placeholder="Ej. 20" />
        </label>
        <label>Artículo relacionado (opcional)
          <select value={articuloId} onChange={e=>setArticuloId(e.target.value)}>
            <option value="">Sin artículo</option>{articulos.map(a=><option key={a.id} value={a.id}>{a.titulo}</option>)}
          </select>
        </label>
        <label>Caso relacionado (opcional)
          <select value={casoId} onChange={e=>setCasoId(e.target.value)}>
            <option value="">Sin caso</option>{casos.map(c=><option key={c.id} value={c.id}>{c.titulo}</option>)}
          </select>
        </label>
      </div>
      <div className="journal-actions">
        <button className="button button-primary" onClick={()=>void guardar()}>{editando?'Guardar cambios':'Registrar sesión'}</button>
        {editando&&<button className="button button-secondary" onClick={limpiarFormulario}>Cancelar edición</button>}
      </div>
      <p role="status">{aviso}</p>
    </section>
    <section className="journal-history">
      <div className="journal-history-head"><h3>Mis registros ({entradas.length})</h3><input value={busqueda} onChange={e=>setBusqueda(e.target.value)} placeholder="Buscar en la bitácora…" aria-label="Buscar en la bitácora" /></div>
      {visibles.length===0?<p className="muted">{entradas.length?'No hay registros que coincidan.':'Todavía no hay registros. Puedes añadir una nota breve cuando te resulte útil.'}</p>:visibles.map(e=><article className="journal-entry" key={e.id}>
        <div className="journal-entry-head"><strong>{new Date(e.fecha).toLocaleString('es-CL',{dateStyle:'medium',timeStyle:'short'})}</strong><span>{e.duracionMin?e.duracionMin+' min':''}{e.versionRestaurada?' · Restaurado':''}</span></div>
        <p>{e.contenido}</p>
        {(e.articuloId||e.casoId)&&<small>{[articulos.find(a=>a.id===e.articuloId)?.titulo,casos.find(c=>c.id===e.casoId)?.titulo].filter(Boolean).join(' · ')}</small>}
        <div className="journal-actions"><button className="button button-secondary" onClick={()=>editar(e)}>Editar</button><button className="button button-secondary" onClick={()=>void eliminar(e)}>Eliminar</button></div>
      </article>)}
    </section>
  </section>
}
