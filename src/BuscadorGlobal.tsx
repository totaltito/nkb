import { useEffect, useMemo, useState } from 'react'
import { db } from './db'
import { normalizarTermino } from './glosario'
import { coincideConsulta } from './busquedaGlobal'

type Tipo = 'patologia' | 'articulo' | 'caso' | 'nota' | 'pregunta' | 'pdf' | 'objetivo'
type Resultado = { id:string; tipo:Tipo; titulo:string; detalle:string; destino:string }
const tipos: {id:'todos'|Tipo;label:string}[] = [
  {id:'todos',label:'Todo'},{id:'patologia',label:'Patologías'},{id:'articulo',label:'Artículos'},
  {id:'caso',label:'Casos'},{id:'nota',label:'Notas'},{id:'pregunta',label:'Preguntas'},
  {id:'pdf',label:'PDF'},{id:'objetivo',label:'Objetivos'},
]

export default function BuscadorGlobal({onNavigate}:{onNavigate:(destino:string)=>void}) {
  const [abierto,setAbierto]=useState(false)
  const [consulta,setConsulta]=useState('')
  const [tipo,setTipo]=useState<'todos'|Tipo>('todos')
  const [resultados,setResultados]=useState<Resultado[]>([])
  const [cargando,setCargando]=useState(false)

  useEffect(()=>{
    if(!abierto || normalizarTermino(consulta).length<2){setResultados([]);setCargando(false);return}
    let vigente=true
    setCargando(true)
    const temporizador=window.setTimeout(async()=>{
      const q=normalizarTermino(consulta)
      const [patologias,articulos,casos,fichas,estudios,conceptos,preguntasCaso,preguntasEstudio,pdfs,objetivos]=await Promise.all([
        db.patologias.toArray(),db.articulos.toArray(),db.casos.toArray(),db.fichas.toArray(),
        db.estudiosArticulos.toArray(),db.conceptos.toArray(),db.preguntas.toArray(),
        db.preguntasEstudio.toArray(),db.documentosPdf.toArray(),db.objetivos.toArray(),
      ])
      const contiene=(...valores:(string|undefined)[])=>coincideConsulta(q,...valores)
      const encontrados:Resultado[]=[
        ...patologias.filter(x=>contiene(x.nombre,x.descripcion)).map(x=>({id:x.id,tipo:'patologia' as const,titulo:x.nombre,detalle:'Patología · '+x.sistemaId,destino:'patologias'})),
        ...articulos.filter(x=>contiene(x.titulo,x.autores,x.resumen??'',x.doi)).map(x=>({id:x.id,tipo:'articulo' as const,titulo:x.titulo,detalle:'Artículo científico · '+(x.anio||'Año no informado'),destino:'biblioteca'})),
        ...casos.filter(x=>contiene(x.titulo,x.contexto,x.objetivo)).map(x=>({id:x.id,tipo:'caso' as const,titulo:x.titulo,detalle:'Caso de estudio',destino:'estudio'})),
        ...fichas.filter(x=>contiene(x.titulo,x.contenido)).map(x=>({id:x.id,tipo:'nota' as const,titulo:x.titulo,detalle:'Ficha personal',destino:'conocimientos'})),
        ...estudios.filter(x=>contiene(x.sintesis,x.apuntes,x.etiquetas.join(' '))).map(x=>({id:x.id,tipo:'nota' as const,titulo:articulos.find(a=>a.id===x.articuloId)?.titulo??'Apuntes de artículo',detalle:'Síntesis o apuntes personales',destino:'conocimientos'})),
        ...conceptos.filter(x=>contiene(x.nombre,x.explicacionPersonal,x.etiquetas.join(' '))).map(x=>({id:x.id,tipo:'nota' as const,titulo:x.nombre,detalle:'Concepto del glosario',destino:'conocimientos'})),
        ...preguntasCaso.filter(x=>contiene(x.texto)).map(x=>({id:x.id,tipo:'pregunta' as const,titulo:x.texto,detalle:'Pregunta de caso',destino:'estudio'})),
        ...preguntasEstudio.filter(x=>contiene(x.texto)).map(x=>({id:x.id,tipo:'pregunta' as const,titulo:x.texto,detalle:'Pregunta de estudio',destino:'conocimientos'})),
        ...pdfs.filter(x=>contiene(x.titulo,x.nombreArchivo)).map(x=>({id:x.id,tipo:'pdf' as const,titulo:x.titulo,detalle:'Documento PDF local · búsqueda por nombre',destino:'biblioteca'})),
        ...objetivos.filter(x=>contiene(x.titulo,x.descripcion)).map(x=>({id:x.id,tipo:'objetivo' as const,titulo:x.titulo,detalle:'Objetivo de aprendizaje',destino:'progreso'})),
      ]
      if(vigente){setResultados(encontrados.slice(0,60));setCargando(false)}
    },180)
    return ()=>{vigente=false;window.clearTimeout(temporizador)}
  },[abierto,consulta])

  const filtrados=useMemo(()=>tipo==='todos'?resultados:resultados.filter(x=>x.tipo===tipo),[resultados,tipo])

  function abrirResultado(r:Resultado){setAbierto(false);setConsulta('');setTipo('todos');onNavigate(r.destino)}

  return <div className="global-search">
    <button className="global-search-toggle" aria-label={abierto?'Cerrar búsqueda':'Buscar en NKB'} aria-expanded={abierto} onClick={()=>setAbierto(v=>!v)}>⌕</button>
    {abierto&&<div className="global-search-panel">
      <div className="global-search-top"><strong>Buscar en NKB</strong><button onClick={()=>setAbierto(false)} aria-label="Cerrar">×</button></div>
      <input autoFocus value={consulta} onChange={e=>setConsulta(e.target.value)} placeholder="Patología, artículo, apunte, pregunta…" aria-label="Buscar en todos tus contenidos" />
      <div className="global-search-filters">{tipos.map(x=><button key={x.id} className={tipo===x.id?'selected':''} onClick={()=>setTipo(x.id)}>{x.label}</button>)}</div>
      <div className="global-search-results" aria-live="polite">
        {normalizarTermino(consulta).length<2?<p>Escribe al menos dos caracteres para buscar en tus datos locales.</p>
          :cargando?<p>Buscando…</p>
          :filtrados.length===0?<p>No hay coincidencias en esta categoría.</p>
          :filtrados.map(r=><button key={r.tipo+'-'+r.id} onClick={()=>abrirResultado(r)}><strong>{r.titulo}</strong><small>{r.detalle}</small></button>)}
      </div>
      <small className="global-search-note">La búsqueda se realiza en este dispositivo. En PDF busca por título y nombre de archivo, no por el texto interno.</small>
    </div>}
  </div>
}
