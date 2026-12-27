import { useEffect, useMemo, useState } from 'react'
import { db, type Patologia, type SistemaPatologias, type NivelDesarrollo, type TipoRelacionPatologia } from './db'
import ModelosPatologia from './ModelosPatologia'

const catalogo: { id: string; nombre: string; patologias: string[] }[] = [
  { id: 'cardiovascular', nombre: 'Cardiovascular', patologias: ['Estenosis mitral', 'Insuficiencia mitral', 'Estenosis aórtica', 'Insuficiencia cardíaca', 'Hipertensión arterial', 'Cardiopatía isquémica', 'Fibrilación auricular', 'Endocarditis infecciosa', 'Pericarditis', 'Trombosis venosa profunda'] },
  { id: 'respiratorio', nombre: 'Respiratorio', patologias: ['Asma', 'EPOC', 'Neumonía', 'Derrame pleural', 'Edema pulmonar', 'Fibrosis pulmonar', 'Embolia pulmonar', 'Insuficiencia respiratoria'] },
  { id: 'renal-urinario', nombre: 'Renal y urinario', patologias: ['Enfermedad renal crónica', 'Lesión renal aguda', 'Glomerulonefritis', 'Síndrome nefrótico', 'Pielonefritis', 'Litiasis renal', 'Infección urinaria', 'Hiperplasia prostática benigna'] },
  { id: 'neurologico', nombre: 'Neurológico', patologias: ['Accidente cerebrovascular', 'Epilepsia', 'Enfermedad de Parkinson', 'Enfermedad de Alzheimer', 'Esclerosis múltiple', 'Meningitis', 'Neuropatía periférica'] },
  { id: 'digestivo', nombre: 'Digestivo', patologias: ['Reflujo gastroesofágico', 'Úlcera péptica', 'Enfermedad inflamatoria intestinal', 'Pancreatitis', 'Cirrosis hepática', 'Colecistitis', 'Hepatitis', 'Obstrucción intestinal'] },
  { id: 'endocrino-metabolico', nombre: 'Endocrino y metabólico', patologias: ['Diabetes mellitus tipo 1', 'Diabetes mellitus tipo 2', 'Hipotiroidismo', 'Hipertiroidismo', 'Cetoacidosis diabética', 'Obesidad', 'Síndrome metabólico'] },
  { id: 'hematologico', nombre: 'Hematológico', patologias: ['Anemia ferropénica', 'Anemia megaloblástica', 'Leucemia', 'Linfoma', 'Trombocitopenia', 'Coagulopatía'] },
  { id: 'musculoesqueletico', nombre: 'Musculoesquelético', patologias: ['Osteoporosis', 'Artritis reumatoide', 'Artrosis', 'Fractura de cadera', 'Lupus musculoesquelético', 'Gota'] },
  { id: 'inmunologico', nombre: 'Inmunológico y reumatológico', patologias: ['Lupus eritematoso sistémico', 'Artritis reumatoide', 'Esclerosis sistémica', 'Vasculitis', 'Inmunodeficiencia', 'Anafilaxia'] },
  { id: 'dermatologico', nombre: 'Dermatológico', patologias: ['Psoriasis', 'Dermatitis atópica', 'Úlceras por presión', 'Celulitis', 'Quemaduras'] },
  { id: 'infeccioso', nombre: 'Infeccioso', patologias: ['Sepsis', 'Tuberculosis', 'VIH', 'Infección por Clostridioides difficile', 'Influenza', 'COVID-19'] },
  { id: 'gineco-obstetrico', nombre: 'Ginecológico y obstétrico', patologias: ['Preeclampsia', 'Diabetes gestacional', 'Hemorragia posparto', 'Endometriosis', 'Miomatosis uterina'] },
  { id: 'otros', nombre: 'Otros', patologias: ['Cáncer de mama', 'Cáncer colorrectal', 'Dolor crónico', 'Desnutrición'] },
]

const nivelTexto: Record<NivelDesarrollo, string> = { basico: 'Básico', 'en-estudio': 'En estudio', desarrollado: 'Desarrollado' }

export default function Patologias({ initialTarget }: { initialTarget?: {tipo:string;id:string}|null }) {
  const [patologias, setPatologias] = useState<Patologia[]>([])
  const [sistemas, setSistemas] = useState<SistemaPatologias[]>([])
  const [filtro, setFiltro] = useState('todos')
  const [busqueda, setBusqueda] = useState('')
  const [seleccion, setSeleccion] = useState('')
  const [aviso, setAviso] = useState('')
  const [editando, setEditando] = useState(false)
  const [nombre, setNombre] = useState('')
  const [sistemaId, setSistemaId] = useState('cardiovascular')
  const [descripcion, setDescripcion] = useState('')
  const [nivel, setNivel] = useState<NivelDesarrollo>('basico')
  const [tipoRelacion, setTipoRelacion] = useState<TipoRelacionPatologia>('concepto')
  const [destino, setDestino] = useState('')
  const [etiqueta, setEtiqueta] = useState('')

  async function cargar() {
    const [p, s] = await Promise.all([db.patologias.toArray(), db.sistemasPatologias.toArray()])
    setPatologias(p.sort((a,b) => a.nombre.localeCompare(b.nombre, 'es')))
    setSistemas(s.sort((a,b) => a.orden-b.orden))
    if (seleccion && !p.some(x => x.id === seleccion)) setSeleccion('')
  }

  useEffect(() => {
    void (async () => {
      try {
        const ahora = new Date().toISOString()
        const sistemasExistentes = new Set((await db.sistemasPatologias.toArray()).map(x => x.id))
        await db.sistemasPatologias.bulkAdd(catalogo.filter(x => !sistemasExistentes.has(x.id)).map((x,i) => ({ id:x.id, nombre:x.nombre, orden:i+1 })))
        const existentes = new Set((await db.patologias.toArray()).map(x => x.id))
        const iniciales: Patologia[] = catalogo.flatMap(s => s.patologias.map((n,i) => ({
          id: s.id + '-' + (i+1), nombre:n, sistemaId:s.id,
          descripcion:'Contenido introductorio pendiente de documentar y verificar con fuentes científicas.',
          nivelDesarrollo:'basico' as const, relaciones:[], creada:ahora, modificada:ahora,
        }))).filter(x => !existentes.has(x.id))
        if (iniciales.length) await db.patologias.bulkAdd(iniciales)
        await cargar()
      } catch { setAviso('No se pudo cargar el catálogo. Tus datos locales no se han eliminado.') }
    })()
  }, [])

  const visibles = useMemo(() => patologias.filter(p =>
    (filtro === 'todos' || p.sistemaId === filtro) &&
    (p.nombre + ' ' + p.descripcion).toLocaleLowerCase().includes(busqueda.toLocaleLowerCase())
  ), [patologias, filtro, busqueda])
  const actual = patologias.find(p => p.id === seleccion)

  useEffect(() => {
    if (initialTarget?.tipo !== 'patologia') return
    const encontrada = patologias.find(p => p.id === initialTarget.id)
    if (!encontrada) return
    setFiltro(encontrada.sistemaId)
    setBusqueda('')
    setSeleccion(encontrada.id)
    setEditando(false)
  }, [initialTarget?.tipo, initialTarget?.id, patologias])

  function nuevo() {
    setNombre(''); setSistemaId(filtro === 'todos' ? 'cardiovascular' : filtro)
    setDescripcion(''); setNivel('basico'); setEditando(true); setSeleccion('')
  }
  function editar(p: Patologia) {
    setSeleccion(p.id); setNombre(p.nombre); setSistemaId(p.sistemaId)
    setDescripcion(p.descripcion); setNivel(p.nivelDesarrollo); setEditando(true)
  }
  async function guardar() {
    if (!nombre.trim()) { setAviso('Escribe el nombre de la patología.'); return }
    const anterior = seleccion ? await db.patologias.get(seleccion) : undefined
    const ahora = new Date().toISOString()
    const registro: Patologia = {
      id: anterior?.id ?? crypto.randomUUID(), nombre:nombre.trim(), sistemaId,
      descripcion:descripcion.trim(), nivelDesarrollo:nivel,
      relaciones:anterior?.relaciones ?? [], creada:anterior?.creada ?? ahora, modificada:ahora,
    }
    await db.patologias.put(registro)
    setSeleccion(registro.id); setEditando(false); setAviso('Patología guardada en este dispositivo.')
    await cargar()
  }
  async function cambiarNivel(p: Patologia, valor: NivelDesarrollo) {
    await db.patologias.put({ ...p, nivelDesarrollo:valor, modificada:new Date().toISOString() })
    await cargar()
  }
  async function agregarRelacion() {
    if (!actual || !destino.trim()) return
    const relacion = { id:crypto.randomUUID(), tipo:tipoRelacion, destinoId:destino.trim(), etiqueta:etiqueta.trim() || destino.trim(), origen:'manual' as const, verificacion:'pendiente' as const }
    await db.patologias.put({ ...actual, relaciones:[...actual.relaciones, relacion], modificada:new Date().toISOString() })
    setDestino(''); setEtiqueta(''); setAviso('Relación manual añadida. Queda pendiente de verificar su respaldo científico.')
    await cargar()
  }

  return <section className="pathology-page">
    <div className="page-intro"><p className="eyebrow">BIBLIOTECA PERMANENTE</p><h2>Patologías</h2><p>Explora por sistemas, crea tus propios temas y desarrolla cada patología progresivamente. El catálogo inicial es orientativo; no representa evidencia clínica validada.</p></div>
    <div className="pathology-toolbar"><input aria-label="Buscar patología" placeholder="Buscar una patología…" value={busqueda} onChange={e=>setBusqueda(e.target.value)} /><button className="button button-primary" onClick={nuevo}>＋ Añadir patología</button></div>
    <div className="system-chips"><button className={filtro==='todos'?'selected':''} onClick={()=>setFiltro('todos')}>Todos ({patologias.length})</button>{sistemas.map(s=><button key={s.id} className={filtro===s.id?'selected':''} onClick={()=>setFiltro(s.id)}>{s.nombre}</button>)}</div>
    {editando && <div className="panel pathology-editor"><h3>{seleccion?'Editar patología':'Nueva patología'}</h3><label>Nombre<input value={nombre} onChange={e=>setNombre(e.target.value)} placeholder="Ej. Estenosis mitral" /></label><label>Sistema<select value={sistemaId} onChange={e=>setSistemaId(e.target.value)}>{sistemas.map(s=><option key={s.id} value={s.id}>{s.nombre}</option>)}</select></label><label>Descripción introductoria<textarea value={descripcion} onChange={e=>setDescripcion(e.target.value)} rows={3} placeholder="Puedes dejarla vacía y completarla más adelante." /></label><label>Nivel de desarrollo<select value={nivel} onChange={e=>setNivel(e.target.value as NivelDesarrollo)}><option value="basico">Básico</option><option value="en-estudio">En estudio</option><option value="desarrollado">Desarrollado</option></select></label><div className="pathology-actions"><button className="button button-primary" onClick={()=>void guardar()}>Guardar</button><button className="button button-secondary" onClick={()=>setEditando(false)}>Cancelar</button></div></div>}
    <div className="pathology-layout"><div className="pathology-list"><p className="muted">{visibles.length} patologías</p>{visibles.map(p=><button key={p.id} className={seleccion===p.id?'pathology-item active':'pathology-item'} onClick={()=>{setSeleccion(p.id);setEditando(false)}}><span><strong>{p.nombre}</strong><small>{sistemas.find(s=>s.id===p.sistemaId)?.nombre}</small></span><span className={'development '+p.nivelDesarrollo}>{nivelTexto[p.nivelDesarrollo]}</span></button>)}{!visibles.length && <p>No hay resultados con ese filtro.</p>}</div>
    {actual && !editando && <div className="pathology-detail"><div className="detail-head"><div><p className="eyebrow">ESPACIO DE CONOCIMIENTO</p><h3>{actual.nombre}</h3><small>{sistemas.find(s=>s.id===actual.sistemaId)?.nombre}</small></div><button className="button button-secondary" onClick={()=>editar(actual)}>Editar</button></div><p>{actual.descripcion || 'Sin descripción todavía.'}</p><label>Nivel de desarrollo<select value={actual.nivelDesarrollo} onChange={e=>void cambiarNivel(actual,e.target.value as NivelDesarrollo)}><option value="basico">Básico</option><option value="en-estudio">En estudio</option><option value="desarrollado">Desarrollado</option></select></label><div className="intro-warning">Contenido introductorio pendiente de documentar/verificar. No usar como fuente clínica.</div><ModelosPatologia patologia={actual} /><h4>Relaciones</h4>{actual.relaciones.length ? actual.relaciones.map(r=><div className="relation-row" key={r.id}><strong>{r.etiqueta}</strong><small>{r.tipo} · {r.origen==='manual'?'Añadida por ti':'Sugerida'} · {r.verificacion==='respaldada'?'Respaldada':'Pendiente de verificar'}</small></div>) : <p className="muted">Aún no hay relaciones. Puedes añadir conceptos, patologías, casos o artículos relacionados.</p>}<div className="relation-editor"><label>Tipo<select value={tipoRelacion} onChange={e=>setTipoRelacion(e.target.value as TipoRelacionPatologia)}><option value="concepto">Concepto</option><option value="patologia">Otra patología</option><option value="caso">Caso</option><option value="articulo">Artículo</option></select></label><label>Identificador o nombre relacionado<input value={destino} onChange={e=>setDestino(e.target.value)} placeholder="Nombre o ID del elemento" /></label><label>Etiqueta visible (opcional)<input value={etiqueta} onChange={e=>setEtiqueta(e.target.value)} placeholder="Ej. Fisiología valvular" /></label><button className="button button-secondary" onClick={()=>void agregarRelacion()}>Añadir relación</button></div></div>}
    </div><p role="status">{aviso}</p><p className="pathology-footnote">Los datos se guardan localmente. Las descripciones iniciales son marcadores introductorios, no afirmaciones científicas verificadas. Las relaciones manuales no se consideran respaldadas hasta documentar sus fuentes.</p>
  </section>
}
