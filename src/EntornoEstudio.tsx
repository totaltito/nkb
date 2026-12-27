import { useEffect, useMemo, useState } from 'react'
import { db, type Articulo, type ConceptoEstudio, type EstudioArticulo, type PreguntaEstudio, type BorradorIA, type FuncionAsistenteIA, type TraduccionResumen } from './db'

type Seccion = { id: string; nombre: string; contenido: string }
const estadoPregunta: PreguntaEstudio['estado'][] = ['pendiente', 'en-revision', 'resuelta', 'descartada']
const nombreEstado: Record<PreguntaEstudio['estado'], string> = {
  pendiente: 'Pendiente', 'en-revision': 'En revisión', resuelta: 'Resuelta', descartada: 'Descartada',
}

export default function EntornoEstudio({ articulo, cerrar }: { articulo: Articulo; cerrar: () => void }) {
  const secciones = useMemo<Seccion[]>(() => [
    { id: 'resumen', nombre: 'Resumen', contenido: articulo.resumen || 'No hay resumen guardado.' },
    { id: 'objetivo', nombre: 'Objetivo', contenido: articulo.objetivo || 'No informado.' },
    { id: 'poblacion', nombre: 'Población', contenido: articulo.poblacion || 'No informada.' },
    { id: 'metodologia', nombre: 'Metodología', contenido: articulo.metodologia || 'No informada.' },
    { id: 'resultados', nombre: 'Resultados', contenido: articulo.resultados || 'No informados.' },
    { id: 'limitaciones', nombre: 'Limitaciones', contenido: articulo.limitaciones || 'No informadas.' },
    { id: 'conclusiones', nombre: 'Conclusiones', contenido: articulo.conclusiones || 'No informadas.' },
    { id: 'relevancia', nombre: 'Relevancia para enfermería', contenido: articulo.relevancia || 'No informada.' },
  ], [articulo])
  const [seccion, setSeccion] = useState('resumen')
  const [posicion, setPosicion] = useState(0)
  const [sintesis, setSintesis] = useState('')
  const [apuntes, setApuntes] = useState('')
  const [etiquetas, setEtiquetas] = useState<string[]>([])
  const [nuevaEtiqueta, setNuevaEtiqueta] = useState('')
  const [conceptos, setConceptos] = useState<ConceptoEstudio[]>([])
  const [nombreConcepto, setNombreConcepto] = useState('')
  const [explicacionConcepto, setExplicacionConcepto] = useState('')
  const [ubicacionConcepto, setUbicacionConcepto] = useState('Resumen')
  const [preguntas, setPreguntas] = useState<PreguntaEstudio[]>([])
  const [nuevaPregunta, setNuevaPregunta] = useState('')
  const [pestana, setPestana] = useState<'fuente' | 'sintesis' | 'apuntes' | 'asistente' | 'traduccion'>('fuente')
  const [borradoresIA,setBorradoresIA]=useState<BorradorIA[]>([])
  const [funcionIA,setFuncionIA]=useState<FuncionAsistenteIA>('explicar')
  const [articuloCompararId,setArticuloCompararId]=useState('')
  const [articulosDisponibles,setArticulosDisponibles]=useState<Articulo[]>([])
  const [promptIA,setPromptIA]=useState('')
  const [respuestaIA,setRespuestaIA]=useState('')
  const [estadoIA,setEstadoIA]=useState('')
  const [textoTraduccion,setTextoTraduccion]=useState('')
  const [servicioTraduccion,setServicioTraduccion]=useState<TraduccionResumen['servicio']>('deepl')
  const [traduccion,setTraduccion]=useState<TraduccionResumen|undefined>(undefined)
  const [estadoTraduccion,setEstadoTraduccion]=useState('')
  const [cargado, setCargado] = useState(false)
  const [guardado, setGuardado] = useState('')
  const [mostrarCierre, setMostrarCierre] = useState(false)

  useEffect(() => {
    let activo = true
    setCargado(false)
    Promise.all([
      db.estudiosArticulos.get(articulo.id),
      db.conceptos.toArray(),
      db.preguntasEstudio.where('articuloId').equals(articulo.id).toArray(),
      db.articulos.toArray(),
    ]).then(([estudio, todosConceptos, preguntasGuardadas, todosArticulos]) => {
      if (!activo) return
      setSeccion(estudio?.seccionActual || 'resumen')
      setPosicion(estudio?.posicion ?? 0)
      setSintesis(estudio?.sintesis ?? '')
      setApuntes(estudio?.apuntes ?? '')
      setEtiquetas(estudio?.etiquetas ?? [])
      setBorradoresIA(estudio?.borradoresIA ?? [])
      setTraduccion(estudio?.traduccion)
      setTextoTraduccion(estudio?.traduccion?.texto ?? '')
      setServicioTraduccion(estudio?.traduccion?.servicio ?? 'deepl')
      setArticulosDisponibles(todosArticulos.filter(a=>a.id!==articulo.id))
      setConceptos(todosConceptos.filter(c => c.articuloIds.includes(articulo.id)))
      setPreguntas(preguntasGuardadas.sort((a,b)=>a.creada.localeCompare(b.creada)))
      setCargado(true)
    }).catch(() => { if (activo) setGuardado('No se pudieron cargar los datos de estudio.') })
    return () => { activo = false }
  }, [articulo.id])

  useEffect(() => {
    if (!cargado) return
    const temporizador = window.setTimeout(async () => {
      const registro: EstudioArticulo = {
        id: articulo.id, articuloId: articulo.id, seccionActual: seccion, posicion,
        sintesis, apuntes, etiquetas, borradoresIA, traduccion, modificada: new Date().toISOString(),
      }
      try {
        await db.estudiosArticulos.put(registro)
        setGuardado('Guardado automáticamente')
      } catch { setGuardado('No se pudo guardar. Comprueba el espacio disponible.') }
    }, 550)
    return () => window.clearTimeout(temporizador)
  }, [articulo.id, cargado, seccion, posicion, sintesis, apuntes, etiquetas, borradoresIA, traduccion])

  async function agregarEtiqueta() {
    const valor = nuevaEtiqueta.trim().replace(/^#/, '')
    if (!valor || etiquetas.some(x => x.toLocaleLowerCase() === valor.toLocaleLowerCase())) return
    setEtiquetas(v => [...v, valor])
    setNuevaEtiqueta('')
  }
  async function agregarConcepto() {
    const nombre = nombreConcepto.trim()
    if (!nombre) return
    const existente = conceptos.find(c => c.nombre.toLocaleLowerCase() === nombre.toLocaleLowerCase())
    const ahora = new Date().toISOString()
    if (existente) {
      const actualizado = { ...existente, articuloIds: [...new Set([...existente.articuloIds, articulo.id])], ubicaciones: [...existente.ubicaciones.filter(x=>x.articuloId!==articulo.id), { articuloId: articulo.id, ubicacion: ubicacionConcepto }], explicacionPersonal: explicacionConcepto || existente.explicacionPersonal, modificada: ahora }
      await db.conceptos.put(actualizado)
      setConceptos(v => v.map(x=>x.id===existente.id?actualizado:x))
    } else {
      const nuevo: ConceptoEstudio = { id: crypto.randomUUID(), nombre, explicacionPersonal: explicacionConcepto, articuloIds: [articulo.id], ubicaciones: [{ articuloId: articulo.id, ubicacion: ubicacionConcepto }], etiquetas: [], creada: ahora, modificada: ahora }
      await db.conceptos.add(nuevo)
      setConceptos(v => [...v,nuevo])
    }
    setNombreConcepto(''); setExplicacionConcepto('')
  }
  async function agregarPregunta() {
    const texto = nuevaPregunta.trim()
    if (!texto) return
    const ahora = new Date().toISOString()
    const nueva: PreguntaEstudio = { id: crypto.randomUUID(), articuloId: articulo.id, texto, estado: 'pendiente', creada: ahora, modificada: ahora }
    await db.preguntasEstudio.add(nueva)
    setPreguntas(v=>[...v,nueva]); setNuevaPregunta('')
  }
  async function cambiarEstadoPregunta(p: PreguntaEstudio, estado: PreguntaEstudio['estado']) {
    const actualizada = { ...p, estado, modificada: new Date().toISOString() }
    await db.preguntasEstudio.put(actualizada)
    setPreguntas(v=>v.map(x=>x.id===p.id?actualizada:x))
  }


  const funcionesIA:Record<FuncionAsistenteIA,string>={
    explicar:'Explicar progresivamente',profundizar:'Profundizar en el mecanismo',
    comparar:'Comparar artículos',relacionar:'Relacionar con otras patologías y enfermería',
    analizar:'Análisis crítico','crear-apuntes':'Proponer apuntes estructurados',
  }

  async function copiarResumenOriginal(){
    if(!articulo.resumen){setEstadoTraduccion('No hay resumen original disponible para copiar.');return}
    try{await navigator.clipboard.writeText(articulo.resumen);setEstadoTraduccion('Resumen original copiado. Pégalo en el servicio de traducción que prefieras.')}
    catch{setEstadoTraduccion('No se pudo copiar automáticamente. Selecciona y copia el resumen original desde la pestaña Fuente publicada.')}
  }
  function guardarTraduccion(){
    if(!textoTraduccion.trim()){setEstadoTraduccion('Pega primero el texto traducido.');return}
    const nueva:TraduccionResumen={texto:textoTraduccion.trim(),servicio:servicioTraduccion,fecha:new Date().toISOString()}
    setTraduccion(nueva);setEstadoTraduccion('Traducción guardada por separado. El resumen original permanece intacto.')
  }

  async function generarPromptIA(){
    const segundo=funcionIA==='comparar'&&articuloCompararId?await db.articulos.get(articuloCompararId):undefined
    const instrucciones:Record<FuncionAsistenteIA,string>={
      explicar:'Explica el tema progresivamente en cuatro niveles: fundamentos normales, mecanismo fisiopatológico, integración clínica y aplicación en enfermería.',
      profundizar:'Profundiza en el mecanismo causal paso a paso. Explica relaciones entre estructura, función, variables fisiológicas y consecuencias.',
      comparar:'Compara ambas fuentes en pregunta, población, método, resultados, limitaciones y conclusiones. Distingue coincidencias, diferencias y datos no comparables.',
      relacionar:'Relaciona los hallazgos con conceptos y patologías relacionadas y con la práctica de enfermería. Marca claramente las extrapolaciones y las hipótesis.',
      analizar:'Realiza una lectura crítica separando pertinencia, aporte educativo, calidad metodológica, actualidad y aplicabilidad clínica. No infieras calidad solo por el diseño.',
      'crear-apuntes':'Propón apuntes estructurados y progresivos, con conceptos clave, mecanismos, conexiones clínicas y puntos para enfermería.',
    }
    const fuente=[
      articulo.titulo,
      'Autores: '+(articulo.autores||'No informados'),
      'Año: '+(articulo.anio||'No informado'),
      'DOI: '+(articulo.doi||'No informado'),
      'Resumen: '+(articulo.resumen||'No disponible'),
      'Objetivo: '+(articulo.objetivo||'No informado'),
      'Población: '+(articulo.poblacion||'No informada'),
      'Metodología: '+(articulo.metodologia||'No informada'),
      'Resultados: '+(articulo.resultados||'No informados'),
      'Limitaciones: '+(articulo.limitaciones||'No informadas'),
      'Conclusiones: '+(articulo.conclusiones||'No informadas'),
    ].join('\n')
    const comparacion=segundo?'\n\nSEGUNDO ARTÍCULO:\n'+segundo.titulo+'\nResumen: '+(segundo.resumen||'No disponible')+'\nMétodo: '+(segundo.metodologia||'No informado')+'\nResultados: '+(segundo.resultados||'No informados')+'\nConclusiones: '+(segundo.conclusiones||'No informadas'):''
    const prompt=[
      'Actúa como asistente educativo de enfermería basado en evidencia.',
      'TAREA: '+instrucciones[funcionIA],
      'FUENTE DISPONIBLE (puede ser solo resumen y metadatos; no equivale al texto completo):',
      fuente+comparacion,
      'CONTEXTO PERSONAL DEL ESTUDIO:',
      'Síntesis NKB: '+(sintesis||'Vacía'),
      'Mis apuntes: '+(apuntes||'Vacíos'),
      'Conceptos vinculados: '+(conceptos.map(c=>c.nombre).join(', ')||'Ninguno'),
      'REGLAS: No inventes autores, muestras, cifras, resultados, páginas ni citas. Distingue lo publicado de tu interpretación. Indica qué información falta. Señala evidencia directa, indirecta y extrapolaciones. No presentes recomendaciones clínicas individuales. Si no hay texto completo, dilo claramente. No incluyas datos identificables de pacientes. Devuelve un borrador revisable, con referencias solo a la información proporcionada.',
    ].join('\n\n')
    setPromptIA(prompt);setEstadoIA('Instrucciones preparadas. Cópialas a ChatGPT u otra IA y pega aquí la respuesta para guardarla como borrador.')
  }
  async function copiarPromptIA(){
    if(!promptIA)return
    try{await navigator.clipboard.writeText(promptIA);setEstadoIA('Instrucciones copiadas. Pégalas en ChatGPT u otra IA.')}
    catch{setEstadoIA('No se pudo copiar automáticamente. Selecciona y copia el texto de instrucciones manualmente.')}
  }
  function guardarBorradorIA(){
    if(!respuestaIA.trim()){setEstadoIA('Pega primero la respuesta de la IA.');return}
    const nuevo:BorradorIA={id:crypto.randomUUID(),funcion:funcionIA,contenido:respuestaIA.trim(),fecha:new Date().toISOString(),estado:'pendiente'}
    setBorradoresIA(v=>[...v,nuevo]);setRespuestaIA('');setEstadoIA('Borrador guardado por separado. No modifica la síntesis ni los apuntes.')
  }
  function cambiarEstadoBorrador(b:BorradorIA,estado:BorradorIA['estado']){
    setBorradoresIA(v=>v.map(x=>x.id===b.id?{...x,estado}:x))
    if(estado==='integrado')setSintesis(v=>(v?v+'\n\n':'')+'---\nBorrador IA revisado e integrado ('+new Date(b.fecha).toLocaleDateString('es-CL')+'):\n'+b.contenido)
  }

  const contenidoActual = secciones.find(x=>x.id===seccion) ?? secciones[0]
  const preguntasPendientes = preguntas.filter(p=>p.estado==='pendiente'||p.estado==='en-revision')
  const sugerenciaFinal = preguntasPendientes.length
    ? `Quedaron ${preguntasPendientes.length} preguntas de este artículo para revisar cuando quieras.`
    : posicion < 100
      ? `Puedes retomar la lectura desde «${contenidoActual.nombre}» la próxima vez.`
      : conceptos.length
        ? `Podrías repasar el concepto «${conceptos[0].nombre}» y relacionarlo con otra lectura.`
        : 'Puedes vincular este artículo con una patología o concepto de tu biblioteca cuando te resulte útil.'
  return <section className="study-workspace">
    <div className="study-heading"><div><p className="eyebrow">ENTORNO DE ESTUDIO</p><h3>{articulo.titulo}</h3><p className="muted">{guardado || (cargado ? 'Cambios guardados automáticamente' : 'Cargando…')}</p></div><button className="button button-secondary" onClick={()=>setMostrarCierre(true)}>Terminar sesión</button></div>
    {mostrarCierre && <section className="study-session-end"><p className="eyebrow">SESIÓN FINALIZADA</p><h4>Un posible siguiente paso</h4><p>{sugerenciaFinal}</p><div className="study-session-actions"><button className="button button-primary" onClick={cerrar}>Finalizar y volver</button><button className="button button-secondary" onClick={()=>setMostrarCierre(false)}>Seguir estudiando</button></div></section>}
    <div className="study-progress"><label htmlFor="study-position">Punto de lectura aproximado: {posicion}%</label><input id="study-position" type="range" min="0" max="100" value={posicion} onChange={e=>setPosicion(Number(e.target.value))} /><label>Sección actual<select value={seccion} onChange={e=>setSeccion(e.target.value)}>{secciones.map(x=><option key={x.id} value={x.id}>{x.nombre}</option>)}</select></label></div>
    <div className="study-tabs">
      <button className={pestana==='fuente'?'mode-choice selected':'mode-choice'} onClick={()=>setPestana('fuente')}>Fuente publicada</button>
      <button className={pestana==='sintesis'?'mode-choice selected':'mode-choice'} onClick={()=>setPestana('sintesis')}>Síntesis NKB</button>
      <button className={pestana==='apuntes'?'mode-choice selected':'mode-choice'} onClick={()=>setPestana('apuntes')}>Mis apuntes</button>
      <button className={pestana==='asistente'?'mode-choice selected':'mode-choice'} onClick={()=>setPestana('asistente')}>Asistente IA manual</button>
      <button className={pestana==='traduccion'?'mode-choice selected':'mode-choice'} onClick={()=>setPestana('traduccion')}>Traducción</button>
    </div>
    {pestana==='fuente' && <div className="study-source"><p className="intro-warning">Contenido bibliográfico disponible en NKB. No equivale al texto completo del artículo.</p><h4>{contenidoActual.nombre}</h4><p>{contenidoActual.contenido}</p>{articulo.doi && <p>DOI: <a href={articulo.url || 'https://doi.org/'+articulo.doi.replace(/^https?:\/\/doi\.org\//,'')} target="_blank" rel="noreferrer">{articulo.doi}</a></p>}</div>}
    {pestana==='sintesis' && <label className="study-writing">Síntesis de conocimiento NKB<textarea rows={7} value={sintesis} onChange={e=>setSintesis(e.target.value)} placeholder="Escribe una síntesis propia basada en la fuente. Añade referencias y distingue lo que la fuente afirma de tu interpretación." /></label>}
    {pestana==='apuntes' && <label className="study-writing">Mis apuntes personales<textarea rows={7} value={apuntes} onChange={e=>setApuntes(e.target.value)} placeholder="Ideas, dudas y conexiones personales. Estos apuntes no modifican el artículo original." /></label>}


    {pestana==='traduccion' && <section className="study-translation-panel">
      <p className="intro-warning">La traducción es opcional y manual. NKB no envía el resumen automáticamente. Conserva el original y revisa los términos clínicos antes de utilizar la traducción.</p>
      <div className="study-translation-original"><strong>Resumen original</strong><p>{articulo.resumen||'No hay resumen disponible.'}</p><button className="button button-secondary" disabled={!articulo.resumen} onClick={()=>void copiarResumenOriginal()}>Copiar resumen original</button></div>
      <p>Abre un servicio externo, pega el resumen y trae aquí el resultado.</p>
      <div className="study-translation-links"><a href="https://www.deepl.com/translator" target="_blank" rel="noreferrer">Abrir DeepL</a><a href="https://libretranslate.com/" target="_blank" rel="noreferrer">Abrir LibreTranslate</a></div>
      <label>Servicio utilizado<select value={servicioTraduccion} onChange={e=>setServicioTraduccion(e.target.value as TraduccionResumen['servicio'])}><option value="deepl">DeepL</option><option value="libretranslate">LibreTranslate</option><option value="otro">Otro servicio</option></select></label>
      <label>Traducción del resumen<textarea rows={7} value={textoTraduccion} onChange={e=>setTextoTraduccion(e.target.value)} placeholder="Pega aquí la traducción. El texto original no se modifica."/></label>
      <button className="button button-primary" onClick={guardarTraduccion}>Guardar traducción</button>
      <p role="status">{estadoTraduccion}</p>
      {traduccion&&<div className="study-translation-saved"><strong>Traducción guardada · {traduccion.servicio} · {new Date(traduccion.fecha).toLocaleDateString('es-CL')}</strong><p>{traduccion.texto}</p></div>}
      <small>Los servicios externos pueden tener límites, requerir cuenta o procesar el texto según sus propias condiciones. No pegues información identificable de pacientes.</small>
    </section>}

    {pestana==='asistente' && <section className="study-ai-panel">
      <p className="intro-warning">Modo manual: NKB no envía tus datos a una IA. Copia solo el contexto bibliográfico que quieras compartir y vuelve a pegar la respuesta aquí.</p>
      <label>Qué quieres hacer<select value={funcionIA} onChange={e=>{setFuncionIA(e.target.value as FuncionAsistenteIA);setPromptIA('')}}>
        {Object.entries(funcionesIA).map(([id,nombre])=><option key={id} value={id}>{nombre}</option>)}
      </select></label>
      {funcionIA==='comparar'&&<label>Comparar con otro artículo<select value={articuloCompararId} onChange={e=>{setArticuloCompararId(e.target.value);setPromptIA('')}}><option value="">Selecciona un segundo artículo</option>{articulosDisponibles.map(a=><option key={a.id} value={a.id}>{a.titulo}</option>)}</select></label>}
      <button className="button button-primary" onClick={()=>void generarPromptIA()}>Preparar instrucciones</button>
      {promptIA&&<><label>Instrucciones para copiar<textarea rows={9} readOnly value={promptIA}/></label><button className="button button-secondary" onClick={()=>void copiarPromptIA()}>Copiar instrucciones</button></>}
      <label>Pegar respuesta de la IA<textarea rows={7} value={respuestaIA} onChange={e=>setRespuestaIA(e.target.value)} placeholder="Pega aquí la respuesta generada externamente. Se guardará como borrador separado."/></label>
      <button className="button button-primary" onClick={guardarBorradorIA}>Guardar borrador IA</button>
      <p role="status">{estadoIA}</p>
      {borradoresIA.length>0&&<div className="study-ai-drafts"><h4>Borradores IA ({borradoresIA.length})</h4>
        {borradoresIA.map(b=><article className="study-ai-draft" key={b.id}><div><strong>{funcionesIA[b.funcion]}</strong><small>{new Date(b.fecha).toLocaleString('es-CL')} · {b.estado==='pendiente'?'Pendiente de revisión':b.estado==='integrado'?'Integrado por ti':'Descartado'}</small></div><p>{b.contenido}</p>{b.estado==='pendiente'&&<div className="study-ai-actions"><button className="button button-primary" onClick={()=>cambiarEstadoBorrador(b,'integrado')}>Revisé e integrar en síntesis</button><button className="button button-secondary" onClick={()=>cambiarEstadoBorrador(b,'descartado')}>Descartar</button></div>}</article>)}
      </div>}
    </section>}

    <section className="study-subsection"><h4>Etiquetas</h4><p className="muted">Organiza este estudio con etiquetas reutilizables.</p><div className="study-tag-list">{etiquetas.map(tag=><button className="study-tag" key={tag} onClick={()=>setEtiquetas(v=>v.filter(x=>x!==tag))}>#{tag} ×</button>)}</div><div className="study-inline"><input value={nuevaEtiqueta} onChange={e=>setNuevaEtiqueta(e.target.value)} placeholder="Nueva etiqueta" /><button className="button button-secondary" onClick={()=>void agregarEtiqueta()}>Añadir</button></div></section>
    <section className="study-subsection"><h4>Conceptos relacionados</h4><p className="muted">Cada concepto conserva el artículo y la sección donde lo identificaste. Si ya existe, se vincula sin duplicarlo.</p>{conceptos.map(c=><article className="study-concept" key={c.id}><strong>{c.nombre}</strong><small>{c.ubicaciones.find(x=>x.articuloId===articulo.id)?.ubicacion || 'Ubicación no indicada'}</small>{c.explicacionPersonal && <p>{c.explicacionPersonal}</p>}</article>)}<div className="study-concept-form"><input value={nombreConcepto} onChange={e=>setNombreConcepto(e.target.value)} placeholder="Nombre del concepto" /><select value={ubicacionConcepto} onChange={e=>setUbicacionConcepto(e.target.value)}>{secciones.map(x=><option key={x.id}>{x.nombre}</option>)}</select><textarea rows={2} value={explicacionConcepto} onChange={e=>setExplicacionConcepto(e.target.value)} placeholder="Explicación personal (opcional)" /><button className="button button-secondary" onClick={()=>void agregarConcepto()}>Vincular concepto</button></div></section>
    <section className="study-subsection"><h4>Preguntas pendientes</h4><div className="study-inline"><input value={nuevaPregunta} onChange={e=>setNuevaPregunta(e.target.value)} placeholder="¿Qué necesitas aclarar?" /><button className="button button-secondary" onClick={()=>void agregarPregunta()}>Añadir pregunta</button></div>{preguntas.map(p=><article className="study-question" key={p.id}><p>{p.texto}</p><select aria-label="Estado de la pregunta" value={p.estado} onChange={e=>void cambiarEstadoPregunta(p,e.target.value as PreguntaEstudio['estado'])}>{estadoPregunta.map(x=><option key={x} value={x}>{nombreEstado[x]}</option>)}</select></article>)}</section>
  </section>
}
