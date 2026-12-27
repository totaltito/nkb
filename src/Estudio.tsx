import { useEffect, useState } from 'react'
import Casos from './Casos'
import Autoevaluacion from './Autoevaluacion'
import Bitacora from './Bitacora'

export default function Estudio() {
  const [vista,setVista]=useState<'casos'|'repaso'|'bitacora'>(()=>{try{const destino=sessionStorage.getItem('nkb-estudio-vista');sessionStorage.removeItem('nkb-estudio-vista');return destino==='bitacora'?'bitacora':'casos'}catch{return 'casos'}})
  useEffect(()=>{const abrir=()=>{setVista('bitacora');try{sessionStorage.removeItem('nkb-estudio-vista')}catch{}};window.addEventListener('nkb:abrir-bitacora',abrir);return()=>window.removeEventListener('nkb:abrir-bitacora',abrir)},[])
  return <section className="study-workspace">
    <div className="knowledge-tabs" role="tablist" aria-label="Herramientas de estudio">
      <button role="tab" aria-selected={vista==='casos'} className={vista==='casos'?'selected':''} onClick={()=>setVista('casos')}>Casos de estudio</button>
      <button role="tab" aria-selected={vista==='repaso'} className={vista==='repaso'?'selected':''} onClick={()=>setVista('repaso')}>Autoevaluación y repaso</button>
      <button role="tab" aria-selected={vista==='bitacora'} className={vista==='bitacora'?'selected':''} onClick={()=>setVista('bitacora')}>Bitácora</button>
    </div>
    {vista==='casos'?<Casos/>:vista==='repaso'?<Autoevaluacion/>:<Bitacora/>}
  </section>
}
