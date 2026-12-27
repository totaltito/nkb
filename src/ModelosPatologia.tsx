import { useEffect, useState } from 'react'
import { db, type Patologia, type RelacionPatologia } from './db'
import { MODELOS_EDUCATIVOS, modelosVinculados } from './modelos'
import ModeloCardiovascular from './ModeloCardiovascular'
import ModeloSecuencial from './ModeloSecuencial'

export default function ModelosPatologia({ patologia }: { patologia: Patologia }) {
  const [relaciones, setRelaciones] = useState<RelacionPatologia[]>([])
  const [cargando, setCargando] = useState(true)
  const [seleccionado, setSeleccionado] = useState('')

  async function cargar() {
    const actual = await db.patologias.get(patologia.id)
    setRelaciones((actual?.relaciones ?? []).filter(r => r.tipo === 'modelo'))
    setCargando(false)
  }

  useEffect(() => {
    let activa = true
    void (async () => {
      const actual = await db.patologias.get(patologia.id)
      let existentes = (actual?.relaciones ?? []).filter(r => r.tipo === 'modelo')
      // Conserva el modelo inicial de estenosis mitral al migrar usuarios existentes.
      if (!existentes.length && patologia.nombre.toLocaleLowerCase('es') === 'estenosis mitral') {
        const vinculo: RelacionPatologia = {
          id: 'vinculo-modelo-ciclo-cardiaco-estenosis-mitral',
          tipo: 'modelo',
          destinoId: 'ciclo-cardiaco',
          etiqueta: 'Ciclo cardíaco y válvula mitral',
          origen: 'manual',
          verificacion: 'pendiente',
        }
        const registro = await db.patologias.get(patologia.id)
        if (registro) {
          await db.patologias.put({ ...registro, relaciones: [...registro.relaciones, vinculo], modificada: new Date().toISOString() })
          existentes = [vinculo]
        }
      }
      if (activa) {
        setRelaciones(existentes)
        setCargando(false)
      }
    })()
    return () => { activa = false }
  }, [patologia.id, patologia.nombre])

  async function vincular() {
    if (!seleccionado) return
    const modelo = MODELOS_EDUCATIVOS.find(x => x.id === seleccionado)
    const actual = await db.patologias.get(patologia.id)
    if (!modelo || !actual || actual.relaciones.some(r => r.tipo === 'modelo' && r.destinoId === modelo.id)) return
    const vinculo: RelacionPatologia = {
      id: crypto.randomUUID(), tipo: 'modelo', destinoId: modelo.id,
      etiqueta: modelo.titulo, origen: 'manual', verificacion: 'pendiente',
    }
    await db.patologias.put({ ...actual, relaciones: [...actual.relaciones, vinculo], modificada: new Date().toISOString() })
    setSeleccionado('')
    await cargar()
  }

  async function desvincular(id: string) {
    const actual = await db.patologias.get(patologia.id)
    if (!actual) return
    await db.patologias.put({
      ...actual,
      relaciones: actual.relaciones.filter(r => !(r.tipo === 'modelo' && r.destinoId === id)),
      modificada: new Date().toISOString(),
    })
    await cargar()
  }

  const ids = relaciones.map(r => r.destinoId)
  const disponibles = MODELOS_EDUCATIVOS.filter(m => m.sistemaId === patologia.sistemaId && !ids.includes(m.id))
  const vinculados = modelosVinculados(patologia, ids)

  return <section className="panel model-library-section">
    <div className="detail-head">
      <div><p className="eyebrow">CATÁLOGO REUTILIZABLE</p><h4>Modelos interactivos</h4></div>
      <span className="model-tag">{vinculados.length} vinculados</span>
    </div>
    {cargando ? <p className="muted">Cargando modelos…</p> : <>
      {!vinculados.length && <p className="muted">Todavía no hay modelos vinculados a esta patología.</p>}
      {vinculados.map(modelo => <article className="model-catalog-entry" key={modelo.id}>
        <div className="model-catalog-meta">
          <strong>{modelo.titulo}</strong>
          <small>{modelo.descripcion}</small>
          <small>Contenido introductorio · Pendiente de verificación científica</small>
          <button className="button button-secondary" onClick={() => void desvincular(modelo.id)}>Desvincular de esta patología</button>
        </div>
        {modelo.componente === 'ciclo-cardiaco' ? <ModeloCardiovascular /> : <ModeloSecuencial modelo={modelo} />}
      </article>)}
      {disponibles.length > 0 && <div className="relation-editor">
        <label>Vincular un modelo existente
          <select value={seleccionado} onChange={e => setSeleccionado(e.target.value)}>
            <option value="">Selecciona un modelo</option>
            {disponibles.map(modelo => <option key={modelo.id} value={modelo.id}>{modelo.titulo}</option>)}
          </select>
        </label>
        <button className="button button-secondary" disabled={!seleccionado} onClick={() => void vincular()}>Vincular modelo</button>
      </div>}
    </>}
  </section>
}
