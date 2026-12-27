import { useState } from 'react'
import type { ModeloEducativo } from './modelos'

export default function ModeloSecuencial({modelo}:{modelo:ModeloEducativo}) {
  const pasos=modelo.pasos??[]
  const [indice,setIndice]=useState(0)
  if(!pasos.length)return <p className="muted">Este modelo todavía no tiene pasos desarrollados.</p>
  const paso=pasos[indice]
  return <section className="sequence-model">
    <div className="sequence-heading"><div><p className="eyebrow">MODELO FISIOLÓGICO</p><h4>{modelo.titulo}</h4></div><span className="model-tag">{indice+1} / {pasos.length}</span></div>
    <p className="sequence-intro">{modelo.descripcion}</p>
    <div className="sequence-steps" aria-label="Secciones del modelo">
      {pasos.map((p,i)=><button key={p.titulo} className={indice===i?'selected':''} onClick={()=>setIndice(i)} aria-pressed={indice===i}>
        <span>{i+1}</span><strong>{p.titulo}</strong>
      </button>)}
    </div>
    <article className="sequence-detail" aria-live="polite">
      <p className="eyebrow">PASO {indice+1}</p><h5>{paso.titulo}</h5><strong>{paso.resumen}</strong><p>{paso.explicacion}</p>
      <ul>{paso.puntos.map(p=><li key={p}>{p}</li>)}</ul>
    </article>
    <div className="sequence-controls">
      <button className="button button-secondary" disabled={indice===0} onClick={()=>setIndice(i=>Math.max(0,i-1))}>← Anterior</button>
      <button className="button button-primary" disabled={indice===pasos.length-1} onClick={()=>setIndice(i=>Math.min(pasos.length-1,i+1))}>Siguiente →</button>
    </div>
    {modelo.fuentes.length>0&&<details className="model-references">
      <summary>Fuentes de referencia</summary>
      <ul>{modelo.fuentes.map(f=><li key={f.url}><a href={f.url} target="_blank" rel="noreferrer">{f.titulo}</a></li>)}</ul>
    </details>}
    <p className="model-disclaimer">Modelo introductorio. Estado de revisión: pendiente de verificación independiente. No sustituye la lectura crítica de las fuentes originales ni protocolos clínicos.</p>
  </section>
}
