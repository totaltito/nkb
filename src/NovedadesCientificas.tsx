import { useEffect, useState } from 'react'
import { db, type Articulo, type CambioCientificoArticulo, type CampoCambioCientifico, type ClasificacionCambioCientifico, type Patologia } from './db'
import { cambiarEstadoCambioArticulo, clasificarCambioArticulo, coincideArticuloPorIdentidad, detectarCambiosArticulo, etiquetasCamposCambio } from './actualizacionCientifica'
import { buscarLiteraturaMultifuente, type ResultadoLiteratura } from './literatura'

type Novedad = ResultadoLiteratura & { patologiaId:string; patologiaNombre:string }
type CacheNovedades = { fecha:number; resultados:Novedad[]; fuentes:{nombre:string;estado:string;detalle:string;url?:string}[] }
type CambioVisible = CambioCientificoArticulo & { articuloId:string; tituloArticulo:string }
const claveCache='nkb-novedades-cientificas-v1'
const intervalo=24*60*60*1000

export default function NovedadesCientificas() {
  const [resultados,setResultados]=useState<Novedad[]>([])
  const [fuentes,setFuentes]=useState<CacheNovedades['fuentes']>([])
  const [fecha,setFecha]=useState(0)
  const [cargando,setCargando]=useState(false)
  const [aviso,setAviso]=useState('')
  const [guardados,setGuardados]=useState<string[]>([])
  const [cambios,setCambios]=useState<CambioVisible[]>([])

  async function cargarCambios() {
    const articulos=await db.articulos.toArray()
    setCambios(articulos.flatMap(a=>(a.historialCientifico??[]).map(c=>({...c,articuloId:a.id,tituloArticulo:a.titulo}))).sort((a,b)=>b.fecha.localeCompare(a.fecha)))
  }

  async function registrarCambios(lista:Novedad[]) {
    const articulos=await db.articulos.toArray()
    const ahora=new Date().toISOString()
    for(const novedad of lista){
      const articulo=articulos.find(a=>coincideArticuloPorIdentidad(a,novedad))
      if(!articulo)continue
      const nuevos:Partial<Record<CampoCambioCientifico,string>>={
        titulo:novedad.titulo,autores:novedad.autores,anio:novedad.anio,revista:novedad.revista,
        doi:novedad.doi,pmid:novedad.pmid,url:novedad.url,resumen:novedad.resumen,
      }
      const detectados=detectarCambiosArticulo(articulo,nuevos,novedad.fuente,ahora,novedad.url)
      if(!detectados.length)continue
      const actualizado:Articulo={...articulo,historialCientifico:[...(articulo.historialCientifico??[]),...detectados],modificada:ahora}
      await db.articulos.put(actualizado)
      const indice=articulos.findIndex(a=>a.id===articulo.id)
      if(indice>=0)articulos[indice]=actualizado
    }
  }


  async function clasificarCambio(cambio:CambioVisible,clasificacion:ClasificacionCambioCientifico) {
    const articulo=await db.articulos.get(cambio.articuloId)
    if(!articulo)return
    const actualizado=clasificarCambioArticulo(articulo,cambio.id,clasificacion)
    if(actualizado===articulo)return
    await db.articulos.put({...actualizado,modificada:new Date().toISOString()})
    await cargarCambios()
  }

  async function resolverCambio(cambio:CambioVisible,estado:'aplicado'|'descartado') {
    const articulo=await db.articulos.get(cambio.articuloId)
    if(!articulo)return
    const actualizado=cambiarEstadoCambioArticulo(articulo,cambio.id,estado)
    if(actualizado===articulo)return
    await db.articulos.put({...actualizado,modificada:new Date().toISOString()})
    await cargarCambios()
    setAviso(estado==='aplicado'?'Cambio aplicado al dato bibliográfico. Las síntesis y los apuntes no se modificaron.':'Cambio descartado; se conserva en el historial.')
  }

  async function actualizar() {
    if(!navigator.onLine){setAviso('Sin conexión. Se muestran las últimas novedades guardadas en caché.');return}
    if(cargando)return
    setCargando(true);setAviso('')
    try{
      const patologias=await db.patologias.orderBy('modificada').reverse().toArray()
      const seleccion=patologias.filter(p=>p.nivelDesarrollo!=='basico').slice(0,3)
      const objetivos=(seleccion.length?seleccion:patologias.slice(0,3))
      if(!objetivos.length){setResultados([]);setFuentes([]);setAviso('Añade patologías a tu biblioteca para buscar publicaciones relacionadas.');setCargando(false);return}
      const respuestas=await Promise.all(objetivos.map(async(p:Patologia)=>{
        const r=await buscarLiteraturaMultifuente(p.nombre,5,'','general',false)
        return {patologia:p,resultado:r}
      }))
      const unicos=new Map<string,Novedad>()
      for(const grupo of respuestas){
        for(const r of grupo.resultado.resultados){
          const anio=Number(r.anio)
          if(!anio||anio<new Date().getFullYear()-3)continue
          const clave=r.doi?'doi:'+r.doi.toLowerCase():r.pmid?'pmid:'+r.pmid:'titulo:'+r.titulo.toLowerCase().replace(/[^a-z0-9]/g,'')
          if(!unicos.has(clave))unicos.set(clave,{...r,patologiaId:grupo.patologia.id,patologiaNombre:grupo.patologia.nombre})
        }
      }
      const lista=[...unicos.values()].sort((a,b)=>Number(b.anio)-Number(a.anio)).slice(0,15)
      await registrarCambios(lista)
      await cargarCambios()
      const estados= respuestas.flatMap(x=>x.resultado.fuentes)
      const nuevoCache:CacheNovedades={fecha:Date.now(),resultados:lista,fuentes:estados}
      localStorage.setItem(claveCache,JSON.stringify(nuevoCache))
      setResultados(lista);setFuentes(estados);setFecha(nuevoCache.fecha)
      setAviso(lista.length?'Búsqueda completada. Las publicaciones nuevas quedan pendientes de tu revisión.':'Búsqueda completada; no se encontraron publicaciones recientes en las fuentes consultadas.')
    }catch{
      setAviso('No fue posible actualizar las novedades. Puedes intentarlo de nuevo cuando tengas conexión.')
    }finally{setCargando(false)}
  }

  useEffect(()=>{
    void cargarCambios()
    try{
      const cache=localStorage.getItem(claveCache)
      if(cache){
        const datos=JSON.parse(cache) as CacheNovedades
        if(Array.isArray(datos.resultados)){setResultados(datos.resultados);setFuentes(datos.fuentes??[]);setFecha(datos.fecha??0)}
      }
    }catch{localStorage.removeItem(claveCache)}
    let cacheFecha=0
    try{cacheFecha=Number((JSON.parse(localStorage.getItem(claveCache)??'{}') as CacheNovedades).fecha??0)}catch{}
    if(navigator.onLine&&Date.now()-cacheFecha>intervalo)void actualizar()
    const alConectar=()=>{if(Date.now()-cacheFecha>intervalo)void actualizar()}
    window.addEventListener('online',alConectar)
    return()=>window.removeEventListener('online',alConectar)
  },[])

  async function guardar(n:Novedad) {
    const existentes=await db.articulos.toArray()
    const duplicado=existentes.find(a=>coincideArticuloPorIdentidad(a,n))
    const ahora=new Date().toISOString()
    let articulo=duplicado
    if(!articulo){
      articulo={
        id:crypto.randomUUID(),origen:'articulo',estado:'pendiente',creada:ahora,modificada:ahora,
        titulo:n.titulo,autores:n.autores,anio:n.anio,revista:n.revista,doi:n.doi,pmid:n.pmid,
        url:n.url,tipoEstudio:n.tipoEstudio,objetivo:'',poblacion:'',metodologia:'',resultados:'',
        limitaciones:'',sesgo:'',conclusiones:'',relevancia:'',resumen:n.resumen,
        gruposBiblioteca:['reciente'],areas:[],intenciones:['reciente'],
      }
      await db.articulos.add(articulo)
    }
    const patologia=await db.patologias.get(n.patologiaId)
    if(patologia&&!patologia.relaciones.some(r=>r.tipo==='articulo'&&r.destinoId===articulo!.id)){
      await db.patologias.put({...patologia,relaciones:[...patologia.relaciones,{id:crypto.randomUUID(),tipo:'articulo',destinoId:articulo.id,etiqueta:articulo.titulo,origen:'sugerida',verificacion:'pendiente'}],modificada:ahora})
    }
    setGuardados(v=>[...v,n.id])
    setAviso(duplicado?'El artículo ya estaba guardado; se vinculó también a esta patología.':'Artículo guardado y vinculado a la patología. Revisa sus metadatos y contenido.')
  }

  const ultima=fecha?new Date(fecha).toLocaleString('es-CL'):'Sin revisión previa'
  return <section className="hub-updates">
    <div className="hub-section-heading"><div><p className="eyebrow">ACTUALIZACIÓN CIENTÍFICA</p><h2>Novedades de tus patologías</h2></div><button className="progress-shortcut" disabled={cargando||!navigator.onLine} onClick={()=>void actualizar()}>{cargando?'Buscando…':'Actualizar'}</button></div>
    <p className="updates-caption">Al abrir NKB con conexión se revisan como máximo tres patologías y cinco resultados por patología, priorizando publicaciones de los últimos tres años. Se comparan solo los resultados recuperados; no es una revisión exhaustiva. No se modifican tus síntesis ni apuntes.</p>
    {aviso&&<p className="updates-status" role="status">{aviso}</p>}
    {cambios.some(c=>c.estado==='pendiente')&&<section className="updates-history">
      <div className="hub-section-heading"><div><p className="eyebrow">COMPARACIÓN DE EVIDENCIA</p><h3>Cambios en artículos guardados</h3></div><strong>{cambios.filter(c=>c.estado==='pendiente').length} pendientes</strong></div>
      <p className="updates-caption">NKB compara los metadatos y resúmenes recuperados con los artículos guardados. La comparación se limita a los resultados de esta búsqueda; no es una revisión exhaustiva. Ningún cambio se aplica automáticamente.</p>
      {cambios.filter(c=>c.estado==='pendiente').map(c=><article className="update-entry" key={c.articuloId+'-'+c.id}>
        <small>{c.fecha.slice(0,10)} · {c.fuente} · {etiquetasCamposCambio[c.campo]}</small>
        {c.urlFuente&&<a href={c.urlFuente} target="_blank" rel="noreferrer">Abrir registro de la fuente</a>}
        <strong>{c.tituloArticulo}</strong>
        <label>Tipo de cambio tras revisar la fuente<select value={c.clasificacion??(c.campo==='resumen'?'sin-clasificar':'metadatos')} onChange={e=>void clasificarCambio(c,e.target.value as ClasificacionCambioCientifico)}><option value="sin-clasificar">Pendiente de valorar</option><option value="metadatos">Solo metadatos</option><option value="ampliacion">Amplía el conocimiento</option><option value="cambio">Modifica el conocimiento</option><option value="contradiccion">Posible contradicción</option></select></label>
        <details><summary>Comparar dato anterior y nuevo</summary>
          <div className="change-comparison"><small>Guardado en NKB</small><p>{c.anterior||'Sin dato'}</p><small>Encontrado en la fuente</small><p>{c.nuevo}</p></div>
        </details>
        <div className="update-actions"><button className="button button-primary" onClick={()=>void resolverCambio(c,'aplicado')}>Aplicar este dato</button><button className="button button-secondary" onClick={()=>void resolverCambio(c,'descartado')}>Descartar cambio</button></div>
      </article>)}
    </section>}
    {cambios.some(c=>c.estado!=='pendiente')&&<details className="updates-history-archive">
      <summary>Historial de cambios revisados ({cambios.filter(c=>c.estado!=='pendiente').length})</summary>
      {cambios.filter(c=>c.estado!=='pendiente').map(c=><article className="update-entry" key={c.articuloId+'-'+c.id}>
        <small>{c.fecha.slice(0,10)} · {c.fuente} · {etiquetasCamposCambio[c.campo]} · {c.estado==='aplicado'?'Aplicado':'Descartado'} · {c.clasificacion??'Sin clasificar'}</small>
        {c.urlFuente&&<a href={c.urlFuente} target="_blank" rel="noreferrer">Abrir registro de la fuente</a>}
        <strong>{c.tituloArticulo}</strong><p>{c.anterior||'Sin dato'} → {c.nuevo}</p>
      </article>)}
    </details>}
    {resultados.length>0&&<div className="updates-results">
      {resultados.map(n=><article className="update-entry" key={n.id+'-'+n.patologiaId}>
        <small>{n.anio} · {n.fuente} · Para: {n.patologiaNombre}</small>
        <strong>{n.titulo}</strong>
        <span>{n.autores||'Autores no informados'}{n.revista?' · '+n.revista:''}</span>
        <p>{n.resumen?n.resumen.slice(0,260)+(n.resumen.length>260?'…':''):'Resumen no disponible en la fuente consultada.'}</p>
        <div className="update-actions"><a href={n.url} target="_blank" rel="noreferrer">Consultar fuente</a><button className="button button-secondary" disabled={guardados.includes(n.id)} onClick={()=>void guardar(n)}>{guardados.includes(n.id)?'Guardado':'Guardar artículo'}</button></div>
      </article>)}
    </div>}
    {fuentes.length>0&&<details className="updates-sources"><summary>Fuentes consultadas y estado</summary>{fuentes.map((f,i)=><p key={f.nombre+'-'+i}><strong>{f.nombre}:</strong> {f.estado} — {f.detalle} {f.url&&<a href={f.url} target="_blank" rel="noreferrer">Abrir búsqueda en SciELO</a>}</p>)}</details>}
    <small className="updates-last">Última revisión: {ultima}. Las publicaciones encontradas no implican por sí solas un cambio de práctica o de conocimiento.</small>
  </section>
}
