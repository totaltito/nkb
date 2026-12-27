import { useEffect, useMemo, useState } from 'react'
import { db, type Articulo } from './db'
import Articulos from './Articulos'
import EntornoEstudio from './EntornoEstudio'
import FuentesClinicas from './FuentesClinicas'

type Grupo = 'fundamental' | 'reciente' | 'clinica'
type Area = 'fisiologia' | 'fisiopatologia' | 'manifestaciones' | 'diagnostico' | 'tratamiento' | 'farmacologia' | 'enfermeria'
type Intencion = 'fundamentos' | 'mecanismo' | 'reciente' | 'comparar' | 'guias' | 'estudios' | 'casos'
type Nivel = 'sin-evaluar' | 'baja' | 'media' | 'alta'
type Criterio = { nivel: Nivel; razon: string }
type Evaluacion = { pertinencia: Criterio; aporteEducativo: Criterio; calidadMetodologica: Criterio; actualidad: Criterio; aplicabilidadClinica: Criterio }
const grupos: { id: Grupo; nombre: string; ayuda: string }[] = [
  { id: 'fundamental', nombre: 'Fundamentales', ayuda: 'Fisiología, fisiopatología y mecanismos.' },
  { id: 'reciente', nombre: 'Aportes recientes', ayuda: 'Publicaciones recientes; novedad no significa cambio de conocimiento.' },
  { id: 'clinica', nombre: 'Guías y evidencia clínica', ayuda: 'Guías, revisiones y estudios clínicamente relevantes.' },
]
const areas: { id: Area; nombre: string }[] = [
  { id: 'fisiologia', nombre: 'Fisiología' }, { id: 'fisiopatologia', nombre: 'Fisiopatología' },
  { id: 'manifestaciones', nombre: 'Manifestaciones y evolución' }, { id: 'diagnostico', nombre: 'Evaluación y diagnóstico' },
  { id: 'tratamiento', nombre: 'Tratamiento' }, { id: 'farmacologia', nombre: 'Farmacología' },
  { id: 'enfermeria', nombre: 'Cuidados de enfermería' },
]
const intenciones: { id: Intencion; nombre: string }[] = [
  { id: 'fundamentos', nombre: 'Fundamentos' }, { id: 'mecanismo', nombre: 'Profundizar mecanismo' },
  { id: 'reciente', nombre: 'Evidencia reciente' }, { id: 'comparar', nombre: 'Comparar tratamientos' },
  { id: 'guias', nombre: 'Guías' }, { id: 'estudios', nombre: 'Estudios clínicos' }, { id: 'casos', nombre: 'Casos clínicos' },
]
const criterios: { id: keyof Evaluacion; nombre: string }[] = [
  { id: 'pertinencia', nombre: 'Pertinencia' }, { id: 'aporteEducativo', nombre: 'Aporte educativo' },
  { id: 'calidadMetodologica', nombre: 'Calidad metodológica' }, { id: 'actualidad', nombre: 'Actualidad' },
  { id: 'aplicabilidadClinica', nombre: 'Aplicabilidad clínica' },
]
const vacio = (): Evaluacion => Object.fromEntries(criterios.map(c => [c.id, { nivel: 'sin-evaluar', razon: '' }])) as Evaluacion
const nombresNivel: Record<Nivel, string> = { 'sin-evaluar': 'Sin evaluar', baja: 'Baja', media: 'Media', alta: 'Alta' }

export default function BibliotecaCientifica({ visible = true }: { visible?: boolean }) {
  const [lista, setLista] = useState<Articulo[]>([])
  const [patologias, setPatologias] = useState<{id:string;nombre:string}[]>([])
  const [patologiasSeleccionadas, setPatologiasSeleccionadas] = useState<string[]>([])
  const [seleccion, setSeleccion] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [grupo, setGrupo] = useState<'todos' | Grupo>('todos')
  const [area, setArea] = useState<'todas' | Area>('todas')
  const [intencion, setIntencion] = useState<'todas' | Intencion>('todas')
  const [vista, setVista] = useState<'rapida' | 'profunda'>('rapida')
  const [evaluacion, setEvaluacion] = useState<Evaluacion>(vacio)
  const [editando, setEditando] = useState(false)
  const [gruposSeleccionados, setGruposSeleccionados] = useState<Grupo[]>([])
  const [areasSeleccionadas, setAreasSeleccionadas] = useState<Area[]>([])
  const [intencionesSeleccionadas, setIntencionesSeleccionadas] = useState<Intencion[]>([])
  const [aviso, setAviso] = useState('')
  const [gestion, setGestion] = useState(false)
  const [estudiando, setEstudiando] = useState(false)

  async function cargar() {
    const [datos, temas] = await Promise.all([db.articulos.toArray(), db.patologias.toArray()])
    setPatologias(temas.sort((a,b)=>a.nombre.localeCompare(b.nombre,'es')).map(({id,nombre})=>({id,nombre})))
    setLista(datos.sort((a,b) => (b.anio || '').localeCompare(a.anio || '') || a.titulo.localeCompare(b.titulo, 'es')))
  }
  useEffect(() => { if (visible) void cargar() }, [visible])
  const actual = lista.find(a => a.id === seleccion)
  const filtrados = useMemo(() => lista.filter(a => {
    const texto = [a.titulo,a.autores,a.anio,a.revista,a.doi,a.pmid,a.resumen].join(' ').toLocaleLowerCase()
    return (!busqueda || texto.includes(busqueda.toLocaleLowerCase())) &&
      (grupo === 'todos' || (a.gruposBiblioteca ?? []).includes(grupo)) &&
      (area === 'todas' || (a.areas ?? []).includes(area)) &&
      (intencion === 'todas' || (a.intenciones ?? []).includes(intencion))
  }), [lista,busqueda,grupo,area,intencion])

  function abrir(a: Articulo) {
    setSeleccion(a.id); setEditando(false); setEstudiando(false)
    const e = a.evaluacion ?? vacio()
    setEvaluacion({ ...vacio(), ...e })
    setGruposSeleccionados(a.gruposBiblioteca ?? [])
    setAreasSeleccionadas(a.areas ?? [])
    setIntencionesSeleccionadas(a.intenciones ?? [])
    void db.patologias.toArray().then(temas => setPatologiasSeleccionadas(temas.filter(p=>p.relaciones.some(r=>r.tipo==='articulo' && r.destinoId===a.id)).map(p=>p.id)))
    setAviso('')
  }
  function alternar<T extends string>(lista: T[], valor: T, set: (v:T[])=>void) {
    set(lista.includes(valor) ? lista.filter(x=>x!==valor) : [...lista,valor])
  }
  async function guardarClasificacion() {
    if (!actual) return
    await db.transaction('rw', db.articulos, db.patologias, async () => {
      await db.articulos.put({
        ...actual, gruposBiblioteca: gruposSeleccionados, areas: areasSeleccionadas,
        intenciones: intencionesSeleccionadas, evaluacion, modificada: new Date().toISOString(),
      })
      const temas = await db.patologias.toArray()
      for (const p of temas) {
        const existentes = p.relaciones.filter(r => r.tipo !== 'articulo' || r.destinoId !== actual.id || patologiasSeleccionadas.includes(p.id))
        const estaba = p.relaciones.some(r => r.tipo === 'articulo' && r.destinoId === actual.id)
        const debeEstar = patologiasSeleccionadas.includes(p.id)
        if (debeEstar && !estaba) existentes.push({
          id: crypto.randomUUID(), tipo: 'articulo', destinoId: actual.id,
          etiqueta: actual.titulo, origen: 'manual', verificacion: 'pendiente',
        })
        if (existentes.length !== p.relaciones.length || debeEstar !== estaba) {
          await db.patologias.put({ ...p, relaciones: existentes, modificada: new Date().toISOString() })
        }
      }
    })
    setAviso('Clasificación, evaluación y vínculos guardados. Las relaciones nuevas quedan pendientes de verificar; el contenido original no se modificó.')
    await cargar()
  }
  async function guardarEvaluacion() { await guardarClasificacion() }

  return <section className="scientific-library">
    <div className="page-intro"><p className="eyebrow">FUENTES EN UN SOLO LUGAR</p><h2>Biblioteca científica</h2><p>Un artículo se registra una vez y puede aparecer en varios grupos y áreas. La clasificación y la evaluación son editables y no se asignan como juicios automáticos.</p></div>
    <div className="library-summary"><strong>{lista.length} artículos registrados</strong><span>{filtrados.length} visibles con los filtros actuales</span></div>
    <label>Buscar en la biblioteca<input type="search" value={busqueda} onChange={e=>setBusqueda(e.target.value)} placeholder="Título, autor, DOI, resumen…" /></label>
    <div className="library-filters">
      <label>Grupo<select value={grupo} onChange={e=>setGrupo(e.target.value as typeof grupo)}><option value="todos">Todos los grupos</option>{grupos.map(g=><option key={g.id} value={g.id}>{g.nombre}</option>)}</select></label>
      <label>Área<select value={area} onChange={e=>setArea(e.target.value as typeof area)}><option value="todas">Todas las áreas</option>{areas.map(x=><option key={x.id} value={x.id}>{x.nombre}</option>)}</select></label>
      <label>Intención<select value={intencion} onChange={e=>setIntencion(e.target.value as typeof intencion)}><option value="todas">Todas las intenciones</option>{intenciones.map(x=><option key={x.id} value={x.id}>{x.nombre}</option>)}</select></label>
    </div>
    <details className="library-external-sources">
      <summary>Fuentes complementarias y guías clínicas</summary>
      <p>Estas fuentes se consultan manualmente desde sus sitios oficiales; no forman parte de la búsqueda automática multifuente de NKB.</p>
      <div className="external-source-links">
        <a href="https://www.cochranelibrary.com/" target="_blank" rel="noreferrer"><strong>Cochrane Library</strong><small>Revisiones sistemáticas, protocolos y ensayos.</small></a>
        <a href="https://www.nice.org.uk/guidance" target="_blank" rel="noreferrer"><strong>NICE Guidelines</strong><small>Guías y recomendaciones del National Institute for Health and Care Excellence.</small></a>
        <a href="https://www.escardio.org/Guidelines" target="_blank" rel="noreferrer"><strong>European Society of Cardiology</strong><small>Guías y documentos de práctica clínica cardiovascular.</small></a>
        <a href="https://professional.heart.org/en/guidelines-and-statements" target="_blank" rel="noreferrer"><strong>American Heart Association</strong><small>Guías y declaraciones científicas cardiovasculares.</small></a>
        <a href="https://www.who.int/publications/who-guidelines" target="_blank" rel="noreferrer"><strong>World Health Organization</strong><small>Guías y recomendaciones de la OMS.</small></a>
      </div>
    </details>
    <div className="library-groups">
      {grupos.map(g => {
        const items = filtrados.filter(a => (a.gruposBiblioteca ?? []).includes(g.id))
        return <section className="library-group" key={g.id}><div><h3>{g.nombre}</h3><p>{g.ayuda}</p></div><span>{items.length}</span>
          {items.map(a=><button key={a.id} className={seleccion===a.id?'library-article selected':'library-article'} onClick={()=>abrir(a)}><strong>{a.titulo}</strong><small>{[a.autores,a.anio,a.revista].filter(Boolean).join(' · ') || 'Metadatos incompletos'}</small><small>{(a.areas ?? []).map(x=>areas.find(y=>y.id===x)?.nombre).filter(Boolean).join(' · ') || 'Área sin clasificar'}</small></button>)}
          {!items.length && <p className="muted">No hay artículos clasificados en este grupo con los filtros actuales.</p>}
        </section>
      })}
      {grupo==='todos' && filtrados.some(a=>(a.gruposBiblioteca ?? []).length===0) && <section className="library-group"><h3>Sin clasificar</h3>{filtrados.filter(a=>(a.gruposBiblioteca ?? []).length===0).map(a=><button key={a.id} className="library-article" onClick={()=>abrir(a)}><strong>{a.titulo}</strong><small>{a.autores} · {a.anio}</small></button>)}</section>}
    </div>
    {actual && <section className="library-detail">
      <div className="detail-head"><div><p className="eyebrow">ARTÍCULO SELECCIONADO</p><h3>{actual.titulo}</h3><p>{[actual.autores,actual.anio,actual.revista].filter(Boolean).join(' · ')}</p></div><button className="button button-secondary" onClick={()=>setEditando(!editando)}>{editando?'Cerrar edición':'Clasificar y evaluar'}</button></div>
      <div className="mode-options"><button className={vista==='rapida'?'mode-choice selected':'mode-choice'} onClick={()=>setVista('rapida')}>Vista rápida</button><button className={vista==='profunda'?'mode-choice selected':'mode-choice'} onClick={()=>setVista('profunda')}>Estudio en profundidad</button></div>
      <div className="study-launch"><button className="button button-primary" onClick={()=>setEstudiando(v=>!v)}>{estudiando?'Ocultar entorno de estudio':'Abrir entorno de estudio'}</button><span className="muted">Lectura, síntesis, apuntes, conceptos y preguntas con guardado automático.</span></div>
      {estudiando && <EntornoEstudio articulo={actual} cerrar={()=>setEstudiando(false)} />}
      {vista==='rapida' ? <div className="article-reading">
        <h4>Objetivo</h4><p>{actual.objetivo || 'No informado en los datos guardados.'}</p>
        <h4>Pregunta / población</h4><p>{actual.poblacion || 'No informado en los datos guardados.'}</p>
        <h4>Diseño y metodología</h4><p>{[actual.tipoEstudio,actual.metodologia].filter(Boolean).join(' · ') || 'No informado en los datos guardados.'}</p>
        <h4>Resultados principales</h4><p>{actual.resultados || 'No informado en los datos guardados.'}</p>
        <h4>Conclusiones</h4><p>{actual.conclusiones || 'No informado en los datos guardados.'}</p>
        <h4>Limitaciones</h4><p>{actual.limitaciones || 'No informado en los datos guardados.'}</p>
        <h4>Relevancia para enfermería</h4><p>{actual.relevancia || 'No informada en los datos guardados.'}</p>
      </div> : <div className="article-reading">
        <p className="intro-warning">Esta vista organiza los datos y el resumen guardado. No equivale al texto completo del artículo. Si no se ha importado o guardado un texto completo legítimo, no está disponible aquí.</p>
        <h4>Resumen disponible</h4><p>{actual.resumen || 'No hay resumen guardado.'}</p>
        <h4>Metodología</h4><p>{actual.metodologia || 'No informada.'}</p>
        <h4>Resultados</h4><p>{actual.resultados || 'No informados.'}</p>
        <h4>Limitaciones y riesgo de sesgo</h4><p>{[actual.limitaciones,actual.sesgo].filter(Boolean).join(' · ') || 'No informados.'}</p>
        <h4>Conclusiones</h4><p>{actual.conclusiones || 'No informadas.'}</p>
        {actual.url && <p><a href={actual.url} target="_blank" rel="noreferrer">Consultar fuente original</a></p>}
      </div>}
      {editando && <div className="library-editor">
        <h4>Grupos de presentación</h4><p className="muted">Un artículo puede pertenecer a varios grupos. Selección manual.</p>
        {grupos.map(g=><label className="check-row" key={g.id}><input type="checkbox" checked={gruposSeleccionados.includes(g.id)} onChange={()=>alternar(gruposSeleccionados,g.id,setGruposSeleccionados)} />{g.nombre}</label>)}
        <h4>Áreas</h4>{areas.map(x=><label className="check-row" key={x.id}><input type="checkbox" checked={areasSeleccionadas.includes(x.id)} onChange={()=>alternar(areasSeleccionadas,x.id,setAreasSeleccionadas)} />{x.nombre}</label>)}
        <h4>Intenciones</h4>{intenciones.map(x=><label className="check-row" key={x.id}><input type="checkbox" checked={intencionesSeleccionadas.includes(x.id)} onChange={()=>alternar(intencionesSeleccionadas,x.id,setIntencionesSeleccionadas)} />{x.nombre}</label>)}
        <h4>Patologías relacionadas</h4><p className="muted">Puedes vincular un artículo con varias patologías. Los vínculos nuevos quedan pendientes de verificar.</p>
        {patologias.map(p=><label className="check-row" key={p.id}><input type="checkbox" checked={patologiasSeleccionadas.includes(p.id)} onChange={()=>alternar(patologiasSeleccionadas,p.id,setPatologiasSeleccionadas)} />{p.nombre}</label>)}
        <h4>Evaluación independiente</h4><p className="muted">No se calcula una puntuación global. Cada criterio necesita una valoración y puede incluir su razón.</p>
        {criterios.map(c=><div className="criterion" key={c.id}><strong>{c.nombre}</strong><select value={evaluacion[c.id]?.nivel ?? 'sin-evaluar'} onChange={e=>setEvaluacion(v=>({...v,[c.id]:{...v[c.id],nivel:e.target.value as Nivel}}))}>{Object.entries(nombresNivel).map(([v,n])=><option key={v} value={v}>{n}</option>)}</select><textarea rows={2} value={evaluacion[c.id]?.razon ?? ''} onChange={e=>setEvaluacion(v=>({...v,[c.id]:{...v[c.id],razon:e.target.value}}))} placeholder="Razón de esta valoración (opcional)" /></div>)}
        <button className="button button-primary" onClick={()=>void guardarEvaluacion()}>Guardar clasificación y evaluación</button>
      </div>}
      {aviso && <p role="status">{aviso}</p>}
    </section>}
    {!lista.length && <p>Aún no hay artículos guardados. Puedes iniciar una búsqueda desde un caso o registrar un artículo manualmente.</p>}
    <div className="library-manage"><button className="button button-secondary" onClick={()=>setGestion(!gestion)}>{gestion?'Ocultar gestión de artículos':'Registrar o editar artículos'}</button>{gestion && <Articulos visible />}</div>
    <FuentesClinicas />
  </section>
}
