import { useEffect, useMemo, useState } from 'react'
import { db, type IntentoPreguntaEstudio, type PreguntaEstudio, type TipoPreguntaEstudio } from './db'
import { encontrarPalabrasClave, opcionEsCorrecta } from './evaluacion'
import { calcularProximaRevision, repasoDisponible } from './repeticion'

const tipos: {id:TipoPreguntaEstudio;label:string}[] = [
  {id:'seleccion-multiple',label:'Selección múltiple'},
  {id:'respuesta-breve',label:'Respuesta breve'},
  {id:'razonamiento-clinico',label:'Razonamiento clínico'},
  {id:'fisiologia',label:'Fisiología y fisiopatología'},
  {id:'aplicacion-enfermeria',label:'Aplicación en enfermería'},
  {id:'caso-integrador',label:'Caso integrador'},
]
const vacio = {id:'',texto:'',tipo:'seleccion-multiple' as TipoPreguntaEstudio,opcionesTexto:'',correcta:'0',respuestaEsperada:'',palabrasClave:'',explicacion:'',articuloId:'',casoId:'',patologiaId:''}

export default function Autoevaluacion() {
  const [preguntas,setPreguntas]=useState<PreguntaEstudio[]>([])
  const [articulos,setArticulos]=useState<{id:string;titulo:string}[]>([])
  const [casos,setCasos]=useState<{id:string;titulo:string}[]>([])
  const [patologias,setPatologias]=useState<{id:string;nombre:string}[]>([])
  const [borrador,setBorrador]=useState(vacio)
  const [filtro,setFiltro]=useState<'todas'|'repaso'|TipoPreguntaEstudio>('todas')
  const [practicandoId,setPracticandoId]=useState('')
  const [respuesta,setRespuesta]=useState('')
  const [seleccion,setSeleccion]=useState('')
  const [feedback,setFeedback]=useState(false)
  const [coincidencias,setCoincidencias]=useState<string[]>([])
  const [resultado,setResultado]=useState<'correcta'|'requiere-revision'|'auto-revisada'|''>('')
  const [aviso,setAviso]=useState('')

  async function cargar() {
    const [ps,as,cs,pat] = await Promise.all([
      db.preguntasEstudio.orderBy('modificada').reverse().toArray(),
      db.articulos.toArray(),db.casos.toArray(),db.patologias.toArray(),
    ])
    setPreguntas(ps)
    setArticulos(as.map(x=>({id:x.id,titulo:x.titulo})))
    setCasos(cs.map(x=>({id:x.id,titulo:x.titulo})))
    setPatologias(pat.map(x=>({id:x.id,nombre:x.nombre})))
  }
  useEffect(()=>{void cargar()},[])

  const lista=useMemo(()=>preguntas.filter(p=>filtro==='repaso'?(p.estado!=='descartada'&&repasoDisponible(p.proximaRevision)):filtro==='todas'||(p.tipo??'respuesta-breve')===filtro),[preguntas,filtro])
  const actual=preguntas.find(p=>p.id===practicandoId)
  const opcionesBorrador=borrador.opcionesTexto.split('\n').map(x=>x.trim()).filter(Boolean)

  function editar(p:PreguntaEstudio) {
    setBorrador({
      id:p.id,texto:p.texto,tipo:p.tipo??'respuesta-breve',
      opcionesTexto:(p.opciones??[]).map(x=>x.texto).join('\n'),
      correcta:String(Math.max(0,(p.opciones??[]).findIndex(x=>x.id===p.respuestaCorrecta))),
      respuestaEsperada:p.respuestaEsperada??'',palabrasClave:(p.palabrasClave??[]).join(', '),
      explicacion:p.explicacion??'',articuloId:p.articuloId??'',casoId:p.casoId??'',patologiaId:p.patologiaId??'',
    })
    setAviso('Edición cargada.')
  }

  async function guardar() {
    if(!borrador.texto.trim()){setAviso('Escribe el enunciado de la pregunta.');return}
    const opcionesTexto=borrador.opcionesTexto.split('\n').map(x=>x.trim()).filter(Boolean)
    if(borrador.tipo==='seleccion-multiple'&&(opcionesTexto.length<2||!opcionesTexto[Number(borrador.correcta)])){
      setAviso('La selección múltiple necesita al menos dos opciones y una respuesta correcta.');return
    }
    const anterior=preguntas.find(x=>x.id===borrador.id)
    const opciones=opcionesTexto.map((texto,i)=>({id:'opcion-'+(i+1),texto}))
    const ahora=new Date().toISOString()
    const pregunta:PreguntaEstudio={
      id:borrador.id||crypto.randomUUID(),texto:borrador.texto.trim(),estado:anterior?.estado??'pendiente',
      tipo:borrador.tipo,opciones: borrador.tipo==='seleccion-multiple'?opciones:undefined,
      respuestaCorrecta:borrador.tipo==='seleccion-multiple'?opciones[Number(borrador.correcta)]?.id:undefined,
      respuestaEsperada:borrador.respuestaEsperada.trim()||undefined,
      palabrasClave:borrador.palabrasClave.split(',').map(x=>x.trim()).filter(Boolean),
      explicacion:borrador.explicacion.trim()||undefined,
      articuloId:borrador.articuloId||undefined,casoId:borrador.casoId||undefined,patologiaId:borrador.patologiaId||undefined,
      historial:anterior?.historial??[],creada:anterior?.creada??ahora,modificada:ahora,
    }
    await db.preguntasEstudio.put(pregunta)
    setBorrador(vacio);setAviso('Pregunta guardada. Ya está disponible para practicar.')
    await cargar()
  }

  function practicar(p:PreguntaEstudio) {
    setPracticandoId(p.id);setRespuesta('');setSeleccion('');setFeedback(false);setResultado('');setCoincidencias([])
  }

  async function enviarRespuesta() {
    if(!actual)return
    const esMultiple=(actual.tipo??'respuesta-breve')==='seleccion-multiple'
    if(esMultiple&&!seleccion){setAviso('Selecciona una opción antes de comprobar.');return}
    if(!esMultiple&&!respuesta.trim()){setAviso('Escribe tu respuesta antes de continuar.');return}
    const correcta=esMultiple?opcionEsCorrecta(seleccion,actual.respuestaCorrecta??''):false
    const claves=!esMultiple?encontrarPalabrasClave(respuesta,actual.palabrasClave??[]):[]
    const estado:IntentoPreguntaEstudio['resultado']=esMultiple?(correcta?'correcta':'requiere-revision'):'auto-revisada'
    const textoRespuesta=esMultiple?actual.opciones?.find(x=>x.id===seleccion)?.texto??'':respuesta.trim()
    const intento={id:crypto.randomUUID(),respuesta:textoRespuesta,resultado:estado,coincidencias:claves,fecha:new Date().toISOString()}
    const revision=esMultiple?calcularProximaRevision(actual.intervaloDias,estado):{}
    const actualizado:PreguntaEstudio={...actual,historial:[...(actual.historial??[]),intento],estado:esMultiple?(correcta?'resuelta':'en-revision'):'en-revision',...revision,modificada:new Date().toISOString()}
    await db.preguntasEstudio.put(actualizado)
    setResultado(estado);setCoincidencias(claves);setFeedback(true);setPreguntas(ps=>ps.map(p=>p.id===actual.id?actualizado:p))
  }

  async function autoEvaluar(estado:'resuelta'|'en-revision') {
    if(!actual)return
    const revision=calcularProximaRevision(actual.intervaloDias,estado==='resuelta'?'auto-revisada':'requiere-revision')
    const actualizado={...actual,estado,...revision,modificada:new Date().toISOString()}
    await db.preguntasEstudio.put(actualizado)
    setPreguntas(ps=>ps.map(p=>p.id===actual.id?actualizado:p))
    setPracticandoId('');setFeedback(false);setAviso(estado==='resuelta'?'Marcada como comprendida.':'Quedó pendiente para reforzar.')
  }

  async function eliminar(p:PreguntaEstudio) {
    if(!window.confirm('¿Eliminar esta pregunta y su historial de práctica?'))return
    await db.preguntasEstudio.delete(p.id)
    if(practicandoId===p.id)setPracticandoId('')
    await cargar()
  }

  const tipoLabel=(p:PreguntaEstudio)=>tipos.find(x=>x.id===p.tipo)?.label??'Respuesta breve'
  const estadoLabel=(p:PreguntaEstudio)=>p.estado==='resuelta'?'Comprendida':p.estado==='en-revision'?'Reforzar':p.estado==='descartada'?'Descartada':'Pendiente'

  return <section className="self-assessment">
    <div className="page-intro"><p className="eyebrow">PRÁCTICA ACTIVA</p><h2>Autoevaluación y repaso</h2><p>Crea preguntas desde tus lecturas o casos y practica a tu ritmo. No hay notas ni calificaciones obligatorias.</p></div>
    <details className="assessment-builder">
      <summary>{borrador.id?'Editar pregunta':'Crear pregunta de estudio'}</summary>
      <label>Tipo de pregunta<select value={borrador.tipo} onChange={e=>setBorrador(v=>({...v,tipo:e.target.value as TipoPreguntaEstudio}))}>{tipos.map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</select></label>
      <label>Enunciado<textarea rows={3} value={borrador.texto} onChange={e=>setBorrador(v=>({...v,texto:e.target.value}))} placeholder="Escribe la pregunta o el problema clínico que quieres practicar." /></label>
      {borrador.tipo==='seleccion-multiple'&&<>
        <label>Opciones (una por línea)<textarea rows={4} value={borrador.opcionesTexto} onChange={e=>setBorrador(v=>({...v,opcionesTexto:e.target.value}))} placeholder={'Opción A\nOpción B\nOpción C'} /></label>
        <label>Índice de la opción correcta<select value={borrador.correcta} onChange={e=>setBorrador(v=>({...v,correcta:e.target.value}))}>{opcionesBorrador.map((x,i)=><option key={i} value={i}>{i+1}. {x}</option>)}</select></label>
      </>}
      <label>Respuesta guía o puntos esperados<textarea rows={3} value={borrador.respuestaEsperada} onChange={e=>setBorrador(v=>({...v,respuestaEsperada:e.target.value}))} placeholder="Fundamentos, mecanismos o elementos que deberían aparecer en una buena respuesta." /></label>
      <label>Palabras clave (separadas por coma)<input value={borrador.palabrasClave} onChange={e=>setBorrador(v=>({...v,palabrasClave:e.target.value}))} placeholder="precarga, gasto cardíaco, retorno venoso" /></label>
      <label>Explicación y retroalimentación<textarea rows={3} value={borrador.explicacion} onChange={e=>setBorrador(v=>({...v,explicacion:e.target.value}))} placeholder="Explica por qué, añade fundamentos y referencias en el texto si corresponde." /></label>
      <div className="assessment-links">
        <label>Artículo<select value={borrador.articuloId} onChange={e=>setBorrador(v=>({...v,articuloId:e.target.value}))}><option value="">Sin artículo</option>{articulos.map(a=><option key={a.id} value={a.id}>{a.titulo}</option>)}</select></label>
        <label>Caso<select value={borrador.casoId} onChange={e=>setBorrador(v=>({...v,casoId:e.target.value}))}><option value="">Sin caso</option>{casos.map(c=><option key={c.id} value={c.id}>{c.titulo}</option>)}</select></label>
        <label>Patología<select value={borrador.patologiaId} onChange={e=>setBorrador(v=>({...v,patologiaId:e.target.value}))}><option value="">Sin patología</option>{patologias.map(p=><option key={p.id} value={p.id}>{p.nombre}</option>)}</select></label>
      </div>
      <div className="glossary-actions"><button className="button button-primary" onClick={()=>void guardar()}>Guardar pregunta</button>{borrador.id&&<button className="button button-secondary" onClick={()=>setBorrador(vacio)}>Cancelar edición</button>}</div>
      <p role="status">{aviso}</p>
    </details>

    <section className="assessment-list">
      <div className="detail-head"><h3>Mis preguntas ({preguntas.length})</h3><select value={filtro} onChange={e=>setFiltro(e.target.value as typeof filtro)}><option value="todas">Todos los tipos</option><option value="repaso">Repaso disponible</option>{tipos.map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</select></div>
      {lista.length===0&&<p className="muted">Todavía no hay preguntas de este tipo. Puedes crear una o vincular preguntas desde tus artículos.</p>}
      {lista.map(p=><article className="assessment-question-card" key={p.id}>
        <div><strong>{p.texto}</strong><span className={'assessment-state '+p.estado}>{estadoLabel(p)}</span></div>
        <small>{tipoLabel(p)} · {(p.historial??[]).length} prácticas · {p.proximaRevision?'Repaso: '+new Date(p.proximaRevision).toLocaleDateString('es-CL'):'Repaso disponible'}</small>
        <small>{[articulos.find(a=>a.id===p.articuloId)?.titulo,casos.find(c=>c.id===p.casoId)?.titulo,patologias.find(x=>x.id===p.patologiaId)?.nombre].filter(Boolean).join(' · ')}</small>
        <div className="assessment-actions"><button className="button button-primary" onClick={()=>practicar(p)}>Practicar</button><button className="button button-secondary" onClick={()=>editar(p)}>Editar</button><button className="button button-secondary" onClick={()=>void eliminar(p)}>Eliminar</button></div>
      </article>)}
    </section>

    {actual&&<section className="assessment-practice">
      <div className="detail-head"><div><p className="eyebrow">PRACTICAR</p><h3>{tipoLabel(actual)}</h3></div><button className="button button-secondary" onClick={()=>setPracticandoId('')}>Cerrar</button></div>
      <p className="assessment-prompt">{actual.texto}</p>
      {(actual.tipo??'respuesta-breve')==='seleccion-multiple'
        ? <div className="assessment-options">{(actual.opciones??[]).map(o=><label key={o.id}><input type="radio" name="respuesta-pregunta" checked={seleccion===o.id} onChange={()=>setSeleccion(o.id)} disabled={feedback} />{o.texto}</label>)}</div>
        : <label>Tu respuesta<textarea rows={4} value={respuesta} onChange={e=>setRespuesta(e.target.value)} disabled={feedback} placeholder="Explica tu razonamiento con tus palabras." /></label>}
      {!feedback&&<button className="button button-primary" onClick={()=>void enviarRespuesta()}>Comprobar / revisar mi respuesta</button>}
      {feedback&&<div className="assessment-feedback" aria-live="polite">
        {(actual.tipo??'respuesta-breve')==='seleccion-multiple'
          ? <strong>{resultado==='correcta'?'Respuesta correcta.':'Respuesta distinta a la opción correcta.'}</strong>
          : <strong>Revisa tu respuesta con los elementos guía. No se califica automáticamente.</strong>}
        {(actual.tipo??'respuesta-breve')!=='seleccion-multiple'&&Boolean(actual.palabrasClave?.length)&&<p>Palabras clave encontradas: {coincidencias.length?coincidencias.join(', '):'no se detectaron coincidencias textuales'}. Esto no determina por sí solo la calidad de tu razonamiento.</p>}
        {actual.respuestaEsperada&&<p><b>Respuesta guía:</b> {actual.respuestaEsperada}</p>}
        {actual.explicacion&&<p><b>Explicación:</b> {actual.explicacion}</p>}
        {(actual.tipo??'respuesta-breve')==='seleccion-multiple'
          ? <button className="button button-secondary" onClick={()=>{setPracticandoId('');setFeedback(false)}}>Volver a preguntas</button>
          : <div className="assessment-actions"><button className="button button-primary" onClick={()=>void autoEvaluar('resuelta')}>Lo comprendí</button><button className="button button-secondary" onClick={()=>void autoEvaluar('en-revision')}>Necesito reforzarlo</button></div>}
      </div>}
    </section>}
  </section>
}
