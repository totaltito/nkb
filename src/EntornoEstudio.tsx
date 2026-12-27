import { useEffect, useMemo, useState } from 'react'
import { db, type Articulo, type ConceptoEstudio, type EstudioArticulo, type PreguntaEstudio } from './db'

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
  const [pestana, setPestana] = useState<'fuente' | 'sintesis' | 'apuntes'>('fuente')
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
    ]).then(([estudio, todosConceptos, preguntasGuardadas]) => {
      if (!activo) return
      setSeccion(estudio?.seccionActual || 'resumen')
      setPosicion(estudio?.posicion ?? 0)
      setSintesis(estudio?.sintesis ?? '')
      setApuntes(estudio?.apuntes ?? '')
      setEtiquetas(estudio?.etiquetas ?? [])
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
        sintesis, apuntes, etiquetas, modificada: new Date().toISOString(),
      }
      try {
        await db.estudiosArticulos.put(registro)
        setGuardado('Guardado automáticamente')
      } catch { setGuardado('No se pudo guardar. Comprueba el espacio disponible.') }
    }, 550)
    return () => window.clearTimeout(temporizador)
  }, [articulo.id, cargado, seccion, posicion, sintesis, apuntes, etiquetas])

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
    </div>
    {pestana==='fuente' && <div className="study-source"><p className="intro-warning">Contenido bibliográfico disponible en NKB. No equivale al texto completo del artículo.</p><h4>{contenidoActual.nombre}</h4><p>{contenidoActual.contenido}</p>{articulo.doi && <p>DOI: <a href={articulo.url || 'https://doi.org/'+articulo.doi.replace(/^https?:\/\/doi\.org\//,'')} target="_blank" rel="noreferrer">{articulo.doi}</a></p>}</div>}
    {pestana==='sintesis' && <label className="study-writing">Síntesis de conocimiento NKB<textarea rows={7} value={sintesis} onChange={e=>setSintesis(e.target.value)} placeholder="Escribe una síntesis propia basada en la fuente. Añade referencias y distingue lo que la fuente afirma de tu interpretación." /></label>}
    {pestana==='apuntes' && <label className="study-writing">Mis apuntes personales<textarea rows={7} value={apuntes} onChange={e=>setApuntes(e.target.value)} placeholder="Ideas, dudas y conexiones personales. Estos apuntes no modifican el artículo original." /></label>}
    <section className="study-subsection"><h4>Etiquetas</h4><p className="muted">Organiza este estudio con etiquetas reutilizables.</p><div className="study-tag-list">{etiquetas.map(tag=><button className="study-tag" key={tag} onClick={()=>setEtiquetas(v=>v.filter(x=>x!==tag))}>#{tag} ×</button>)}</div><div className="study-inline"><input value={nuevaEtiqueta} onChange={e=>setNuevaEtiqueta(e.target.value)} placeholder="Nueva etiqueta" /><button className="button button-secondary" onClick={()=>void agregarEtiqueta()}>Añadir</button></div></section>
    <section className="study-subsection"><h4>Conceptos relacionados</h4><p className="muted">Cada concepto conserva el artículo y la sección donde lo identificaste. Si ya existe, se vincula sin duplicarlo.</p>{conceptos.map(c=><article className="study-concept" key={c.id}><strong>{c.nombre}</strong><small>{c.ubicaciones.find(x=>x.articuloId===articulo.id)?.ubicacion || 'Ubicación no indicada'}</small>{c.explicacionPersonal && <p>{c.explicacionPersonal}</p>}</article>)}<div className="study-concept-form"><input value={nombreConcepto} onChange={e=>setNombreConcepto(e.target.value)} placeholder="Nombre del concepto" /><select value={ubicacionConcepto} onChange={e=>setUbicacionConcepto(e.target.value)}>{secciones.map(x=><option key={x.id}>{x.nombre}</option>)}</select><textarea rows={2} value={explicacionConcepto} onChange={e=>setExplicacionConcepto(e.target.value)} placeholder="Explicación personal (opcional)" /><button className="button button-secondary" onClick={()=>void agregarConcepto()}>Vincular concepto</button></div></section>
    <section className="study-subsection"><h4>Preguntas pendientes</h4><div className="study-inline"><input value={nuevaPregunta} onChange={e=>setNuevaPregunta(e.target.value)} placeholder="¿Qué necesitas aclarar?" /><button className="button button-secondary" onClick={()=>void agregarPregunta()}>Añadir pregunta</button></div>{preguntas.map(p=><article className="study-question" key={p.id}><p>{p.texto}</p><select aria-label="Estado de la pregunta" value={p.estado} onChange={e=>void cambiarEstadoPregunta(p,e.target.value as PreguntaEstudio['estado'])}>{estadoPregunta.map(x=><option key={x} value={x}>{nombreEstado[x]}</option>)}</select></article>)}</section>
  </section>
}
