import { useState } from 'react'
import Casos from './Casos'
import Autoevaluacion from './Autoevaluacion'

export default function Estudio() {
  const [vista,setVista]=useState<'casos'|'repaso'>('casos')
  return <section className="study-workspace">
    <div className="knowledge-tabs" role="tablist" aria-label="Herramientas de estudio">
      <button role="tab" aria-selected={vista==='casos'} className={vista==='casos'?'selected':''} onClick={()=>setVista('casos')}>Casos de estudio</button>
      <button role="tab" aria-selected={vista==='repaso'} className={vista==='repaso'?'selected':''} onClick={()=>setVista('repaso')}>Autoevaluación y repaso</button>
    </div>
    {vista==='casos'?<Casos/>:<Autoevaluacion/>}
  </section>
}
