import { useEffect, useMemo, useState } from 'react'
import { db } from './db'
import { normalizarTermino } from './glosario'
import { coincideConsulta } from './busquedaGlobal'
import { filtrarResultadosBusqueda } from './filtrosBusqueda'

type Tipo = 'patologia' | 'articulo' | 'caso' | 'nota' | 'pregunta' | 'pdf' | 'objetivo' | 'bitacora'
type Resultado = { id:string; tipo:Tipo; titulo:string; detalle:string; destino:string; sistemaId?:string; fecha?:string }
const tipos: {id:'todos'|Tipo;label:string}[] = [
  {id:'todos',label:'Todo'},{id:'patologia',label:'Patologías'},{id:'articulo',label:'Artículos'},
  {id:'caso',label:'Casos'},{id:'nota',label:'Notas'},{id:'pregunta',label:'Preguntas'},
  {id:'pdf',label:'PDF'},{id:'objetivo',label:'Objetivos'},{id:'bitacora',label:'Bitácora'},
]


function fragmentoPdf(texto:string,consulta:string) {
  if(!consulta.trim())return 'Texto indexado'
  const indice=texto.toLocaleLowerCase('es').indexOf(consulta.trim().toLocaleLowerCase('es'))
  if(indice<0)return 'Texto indexado'
  return '…'+texto.slice(Math.max(0,indice-55),Math.min(texto.length,indice+consulta.length+110)).trim()+'…'
}

export default function BuscadorGlobal({onNavigate}:{onNavigate:(destino:string,resultado?:{tipo:Tipo;id:string})=>void}) {
  const [abierto,setAbierto]=useState(false)
  const [consulta,setConsulta]=useState('')
  const [tipo,setTipo]=useState<'todos'|Tipo>('todos')
  const [resultados,setResultados]=useState<Resultado[]>([])
  const [sistemas,setSistemas]=useState<{id:string;nombre:string}[]>([])
  const [sistemaFiltro,setSistemaFiltro]=useState('todos')
  const [fechaFiltro,setFechaFiltro]=useState<'todos'|'30dias'|'12meses'>('todos')
  const [cargando,setCargando]=useState(false)

  useEffect(()=>{
    if(!abierto || normalizarTermino(consulta).length<2){setResultados([]);setCargando(false);return}
    let vigente=true
    setCargando(true)
    const temporizador=window.setTimeout(async()=>{
      const q=normalizarTermino(consulta)
      const [patologias,articulos,casos,fichas,estudios,conceptos,preguntasCaso,preguntasEstudio,pdfs,objetivos,sistemasPatologias,bitacora]=await Promise.all([
        db.patologias.toArray(),db.articulos.toArray(),db.casos.toArray(),db.fichas.toArray(),
        db.estudiosArticulos.toArray(),db.conceptos.toArray(),db.preguntas.toArray(),
        db.preguntasEstudio.toArray(),db.documentosPdf.toArray(),db.objetivos.toArray(),db.sistemasPatologias.toArray(),db.bitacora.toArray(),
      ])
      setSistemas(sistemasPatologias.map(x=>({id:x.id,nombre:x.nombre})))
      const sistemaDe=(tipo:'articulo'|'caso',id:string)=>patologias.find(p=>p.relaciones.some(r=>r.tipo===tipo&&r.destinoId===id))?.sistemaId
      const sistemaDeArticulo=(id?:string)=>id?sistemaDe('articulo',id):undefined
      const sistemaDeCaso=(id?:string)=>id?sistemaDe('caso',id):undefined
      const contiene=(...valores:(string|undefined)[])=>coincideConsulta(q,...valores)
      const encontrados:Resultado[]=[
        ...patologias.filter(x=>contiene(x.nombre,x.descripcion)).map(x=>({id:x.id,tipo:'patologia' as const,titulo:x.nombre,detalle:'Patología · '+x.sistemaId,destino:'patologias',sistemaId:x.sistemaId,fecha:x.modificada})),
        ...articulos.filter(x=>contiene(x.titulo,x.autores,x.resumen??'',x.doi)).map(x=>({id:x.id,tipo:'articulo' as const,titulo:x.titulo,detalle:'Artículo científico · '+(x.anio||'Año no informado'),destino:'biblioteca',sistemaId:sistemaDeArticulo(x.id),fecha:x.modificada})),
        ...casos.filter(x=>contiene(x.titulo,x.contexto,x.objetivo)).map(x=>({id:x.id,tipo:'caso' as const,titulo:x.titulo,detalle:'Caso de estudio',destino:'estudio',sistemaId:sistemaDeCaso(x.id),fecha:x.modificada})),
        ...fichas.filter(x=>contiene(x.titulo,x.contenido)).map(x=>({id:x.id,tipo:'nota' as const,titulo:x.titulo,detalle:'Ficha personal',destino:'conocimientos',fecha:x.modificada})),
        ...estudios.filter(x=>contiene(x.sintesis,x.apuntes,x.etiquetas.join(' '))).map(x=>({id:x.id,tipo:'nota' as const,titulo:articulos.find(a=>a.id===x.articuloId)?.titulo??'Apuntes de artículo',detalle:'Síntesis o apuntes personales',destino:'conocimientos',sistemaId:sistemaDeArticulo(x.articuloId),fecha:x.modificada})),
        ...conceptos.filter(x=>contiene(x.nombre,x.explicacionPersonal,x.etiquetas.join(' '))).map(x=>({id:x.id,tipo:'nota' as const,titulo:x.nombre,detalle:'Concepto del glosario',destino:'conocimientos',sistemaId:sistemaDeArticulo(x.articuloIds[0]),fecha:x.modificada})),
        ...preguntasCaso.filter(x=>contiene(x.texto)).map(x=>({id:x.id,tipo:'pregunta' as const,titulo:x.texto,detalle:'Pregunta de caso',destino:'estudio',sistemaId:sistemaDeCaso(x.casoId),fecha:x.modificada})),
        ...preguntasEstudio.filter(x=>contiene(x.texto)).map(x=>({id:x.id,tipo:'pregunta' as const,titulo:x.texto,detalle:'Pregunta de estudio',destino:'conocimientos',sistemaId:sistemaDeArticulo(x.articuloId),fecha:x.modificada})),
        ...pdfs.filter(x=>contiene(x.titulo,x.nombreArchivo,x.textoExtraido)).map(x=>({id:x.id,tipo:'pdf' as const,titulo:x.titulo,detalle:x.textoExtraido?'PDF · '+fragmentoPdf(x.textoExtraido,consulta):'PDF local · '+x.nombreArchivo,destino:'biblioteca',sistemaId:sistemaDeArticulo(x.articuloId),fecha:x.modificada})),
        ...objetivos.filter(x=>contiene(x.titulo,x.descripcion)).map(x=>({id:x.id,tipo:'objetivo' as const,titulo:x.titulo,detalle:'Objetivo de aprendizaje',destino:'progreso',sistemaId:x.relaciones.find(r=>r.tipo==='patologia')?.destinoId?patologias.find(p=>p.id===x.relaciones.find(r=>r.tipo==='patologia')?.destinoId)?.sistemaId:x.relaciones.find(r=>r.tipo==='articulo')?sistemaDeArticulo(x.relaciones.find(r=>r.tipo==='articulo')?.destinoId):undefined,fecha:x.modificada})),
        ...bitacora.filter(x=>contiene(x.contenido)).map(x=>({id:x.id,tipo:'bitacora' as const,titulo:x.contenido.slice(0,90),detalle:'Bitácora de estudio'+(x.duracionMin?' · '+x.duracionMin+' min':''),destino:'estudio',sistemaId:x.articuloId?sistemaDeArticulo(x.articuloId):x.casoId?sistemaDeCaso(x.casoId):undefined,fecha:x.fecha})),
      ]
      if(vigente){setResultados(encontrados);setCargando(false)}
    },180)
    return ()=>{vigente=false;window.clearTimeout(temporizador)}
  },[abierto,consulta])

  const filtrados=useMemo(()=>filtrarResultadosBusqueda(resultados,tipo,sistemaFiltro,fechaFiltro),[resultados,tipo,sistemaFiltro,fechaFiltro])
  const visibles=filtrados.slice(0,60)

  function abrirResultado(r:Resultado){if(r.tipo==='bitacora'){try{sessionStorage.setItem('nkb-estudio-vista','bitacora');window.dispatchEvent(new Event('nkb:abrir-bitacora'))}catch{}}setAbierto(false);setConsulta('');setTipo('todos');setSistemaFiltro('todos');setFechaFiltro('todos');onNavigate(r.destino,{tipo:r.tipo,id:r.id})}

  return <div className="global-search">
    <button className="global-search-toggle" aria-label={abierto?'Cerrar búsqueda':'Buscar en NKB'} aria-expanded={abierto} onClick={()=>setAbierto(v=>!v)}>⌕</button>
    {abierto&&<div className="global-search-panel">
      <div className="global-search-top"><strong>Buscar en NKB</strong><button onClick={()=>setAbierto(false)} aria-label="Cerrar">×</button></div>
      <input autoFocus value={consulta} onChange={e=>setConsulta(e.target.value)} placeholder="Patología, artículo, apunte, pregunta, bitácora…" aria-label="Buscar en todos tus contenidos" />
      <div className="global-search-filters">{tipos.map(x=><button key={x.id} className={tipo===x.id?'selected':''} onClick={()=>setTipo(x.id)}>{x.label}</button>)}</div>
      <div className="global-search-extra-filters">
        <select aria-label="Filtrar por sistema" value={sistemaFiltro} onChange={e=>setSistemaFiltro(e.target.value)}><option value="todos">Todos los sistemas</option>{sistemas.map(x=><option key={x.id} value={x.id}>{x.nombre}</option>)}</select>
        <select aria-label="Filtrar por fecha" value={fechaFiltro} onChange={e=>setFechaFiltro(e.target.value as typeof fechaFiltro)}><option value="todos">Cualquier fecha</option><option value="30dias">Últimos 30 días</option><option value="12meses">Últimos 12 meses</option></select>
      </div>
      <div className="global-search-results" aria-live="polite">
        {normalizarTermino(consulta).length<2?<p>Escribe al menos dos caracteres para buscar en tus datos locales.</p>
          :cargando?<p>Buscando…</p>
          :filtrados.length===0?<p>No hay coincidencias en esta categoría.</p>
          :visibles.map(r=><button key={r.tipo+'-'+r.id} onClick={()=>abrirResultado(r)}><strong>{r.titulo}</strong><small>{r.detalle}</small></button>)}
        {filtrados.length>60&&<p>Se muestran los primeros 60 de {filtrados.length} resultados. Afina la búsqueda para encontrar uno concreto.</p>}
      </div>
      <small className="global-search-note">La búsqueda se realiza en este dispositivo. En PDF busca también el texto interno de los documentos que hayas indexado desde el lector.</small>
    </div>}
  </div>
}
