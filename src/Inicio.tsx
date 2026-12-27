import { useEffect, useState } from 'react'
import { db } from './db'
import NovedadesCientificas from './NovedadesCientificas'

type Conteos = { casos: number; fichas: number; articulos: number; preguntas: number }
type UltimoEstudio = { articuloId: string; titulo: string; seccion: string; posicion: number }
type TarjetaHub = 'explora' | 'novedades' | 'actividad' | 'progreso'
const ordenBase:TarjetaHub[]=['explora','novedades','actividad','progreso']
const nombresTarjeta:Record<TarjetaHub,string>={explora:'Accesos principales',novedades:'Novedades científicas',actividad:'Resumen de actividad',progreso:'Acceso a mi progreso'}

function leerOrden():TarjetaHub[]{
  try{
    const valor=JSON.parse(localStorage.getItem('nkb-hub-orden')??'null')
    if(Array.isArray(valor)){
      const validos=valor.filter((x):x is TarjetaHub=>ordenBase.includes(x))
      return [...new Set(validos),...ordenBase.filter(x=>!validos.includes(x))]
    }
  }catch{}
  return ordenBase
}
function leerOcultas():TarjetaHub[]{
  try{
    const valor=JSON.parse(localStorage.getItem('nkb-hub-ocultas')??'[]')
    return Array.isArray(valor)?valor.filter((x):x is TarjetaHub=>ordenBase.includes(x)):[]
  }catch{return []}
}

export default function Inicio({ onNavigate }: { onNavigate: (destino: string, resultado?: { tipo: string; id: string; modo?: 'estudio' }) => void }) {
  const [conteos, setConteos] = useState<Conteos>({ casos: 0, fichas: 0, articulos: 0, preguntas: 0 })
  const [orden,setOrden]=useState<TarjetaHub[]>(leerOrden)
  const [ocultas,setOcultas]=useState<TarjetaHub[]>(leerOcultas)
  const [personalizando,setPersonalizando]=useState(false)
  const [ultimoEstudio,setUltimoEstudio]=useState<UltimoEstudio|null>(null)

  useEffect(() => {
    let activo = true
    Promise.all([
      db.casos.count(), db.fichas.count(), db.preguntas.count(),
      db.estudiosArticulos.toArray(), db.articulos.toArray(),
    ]).then(([casos, fichas, preguntas, estudios, articulosGuardados]) => {
      if (activo) {
        setConteos({ casos, fichas, articulos: articulosGuardados.length, preguntas })
        const idsDisponibles = new Set(articulosGuardados.map(a => a.id))
        const ultimo = estudios.filter(e => idsDisponibles.has(e.articuloId)).sort((a,b)=>b.modificada.localeCompare(a.modificada))[0]
        const articulo = ultimo && articulosGuardados.find(a=>a.id===ultimo.articuloId)
        setUltimoEstudio(ultimo && articulo ? { articuloId: ultimo.articuloId, titulo: articulo.titulo, seccion: ultimo.seccionActual, posicion: ultimo.posicion } : null)
      }
    }).catch(() => {
      // El HUB conserva su contenido aunque una consulta local no esté disponible.
    })
    return () => { activo = false }
  }, [])

  useEffect(()=>{
    try{localStorage.setItem('nkb-hub-orden',JSON.stringify(orden));localStorage.setItem('nkb-hub-ocultas',JSON.stringify(ocultas))}catch{}
  },[orden,ocultas])

  function mover(id:TarjetaHub,direccion:-1|1){
    setOrden(actual=>{
      const indice=actual.indexOf(id),destino=indice+direccion
      if(destino<0||destino>=actual.length)return actual
      const copia=[...actual];[copia[indice],copia[destino]]=[copia[destino],copia[indice]]
      return copia
    })
  }

  function contenidoTarjeta(id:TarjetaHub){
    if(id==='explora')return <>
      <div className="hub-section-heading"><div><p className="eyebrow">TU ESPACIO DE TRABAJO</p><h2>Explora NKB</h2></div></div>
      <div className="hub-grid">
        <button className="hub-card hub-card-pathology" onClick={() => onNavigate('patologias')}>
          <span className="hub-card-icon">✚</span><strong>Patologías</strong><span>Explora por sistemas y enfermedades.</span><small>Biblioteca por sistemas</small>
        </button>
        <button className="hub-card hub-card-library" onClick={() => onNavigate('biblioteca')}>
          <span className="hub-card-icon">▤</span><strong>Biblioteca científica</strong><span>Consulta y organiza tus artículos y PDF.</span><small>{conteos.articulos} artículos guardados</small>
        </button>
        <button className="hub-card hub-card-study" onClick={() => onNavigate('estudio')}>
          <span className="hub-card-icon">◉</span><strong>Estudio</strong><span>Continúa con tus casos y preguntas.</span><small>{conteos.casos} casos · {conteos.preguntas} preguntas</small>
        </button>
        <button className="hub-card hub-card-knowledge" onClick={() => onNavigate('conocimientos')}>
          <span className="hub-card-icon">✧</span><strong>Conocimientos</strong><span>Consulta tus fichas, conceptos y evidencias.</span><small>{conteos.fichas} fichas guardadas</small>
        </button>
      </div>
    </>
    if(id==='novedades')return <NovedadesCientificas/>
    if(id==='actividad')return <>
      <div className="hub-section-heading"><div><p className="eyebrow">TU ACTIVIDAD</p><h2>Tu biblioteca, en cifras</h2></div></div>
      <div className="stats-strip">
        <div><strong>{conteos.articulos}</strong><span>Artículos</span></div>
        <div><strong>{conteos.fichas}</strong><span>Fichas</span></div>
        <div><strong>{conteos.casos}</strong><span>Casos</span></div>
        <div><strong>{conteos.preguntas}</strong><span>Preguntas</span></div>
      </div>
    </>
    return <div className="hub-bottom-row">
      <div className="hub-note"><span className="note-symbol">✦</span><div><strong>Un paso a la vez</strong><p>Las sugerencias de aprendizaje serán discretas y siempre opcionales.</p></div></div>
      <button className="progress-shortcut" onClick={() => onNavigate('progreso')}>Ver mi progreso <span>→</span></button>
    </div>
  }

  return (
    <section className="hub">
      <div className="hub-welcome">
        <div>
          <p className="eyebrow">TU BIBLIOTECA DE APRENDIZAJE</p>
          <h1>Aprende a tu ritmo.</h1>
          <p>Conocimiento científico, comprensión y práctica de enfermería en un solo lugar.</p>
        </div>
        <div className="hub-orbit" aria-hidden="true"><span>✧</span><i /><b /></div>
      </div>

      <button className="continue-card" onClick={() => ultimoEstudio ? onNavigate('biblioteca',{tipo:'articulo',id:ultimoEstudio.articuloId,modo:'estudio'}) : onNavigate('estudio')}>
        <span className="continue-icon" aria-hidden="true">▶</span>
        <span className="continue-copy"><small>RETOMAR TU APRENDIZAJE</small><strong>{ultimoEstudio ? ultimoEstudio.titulo : 'Continuar estudiando'}</strong><span>{ultimoEstudio ? `Retomar en: ${ultimoEstudio.seccion} · punto de lectura ${ultimoEstudio.posicion}%` : 'Vuelve a tus casos y preguntas de estudio.'}</span></span>
        <span className="card-arrow" aria-hidden="true">→</span>
      </button>

      <button className="guided-home-card" onClick={() => onNavigate('tutorial')}><span className="hub-card-icon">✦</span><span><strong>Estudio guiado: estenosis mitral</strong><small>Aprende a utilizar NKB con un recorrido práctico por sus módulos.</small></span><span aria-hidden="true">→</span></button>

      <div className="hub-customize-bar">
        <span>Organiza tu pantalla de inicio</span>
        <button className="progress-shortcut" onClick={()=>setPersonalizando(v=>!v)}>{personalizando?'Cerrar':'Personalizar'} <span>⚙</span></button>
      </div>
      {personalizando&&<section className="hub-customizer">
        <p>Continuar estudiando siempre estará disponible. Puedes ocultar o reordenar las demás tarjetas.</p>
        {orden.map((id,i)=><div className="hub-customizer-row" key={id}>
          <label><input type="checkbox" checked={!ocultas.includes(id)} onChange={e=>setOcultas(v=>e.target.checked?v.filter(x=>x!==id):[...v,id])}/>{nombresTarjeta[id]}</label>
          <div><button aria-label={'Mover '+nombresTarjeta[id]+' arriba'} disabled={i===0} onClick={()=>mover(id,-1)}>↑</button><button aria-label={'Mover '+nombresTarjeta[id]+' abajo'} disabled={i===orden.length-1} onClick={()=>mover(id,1)}>↓</button></div>
        </div>)}
        <button className="button button-secondary" onClick={()=>{setOrden(ordenBase);setOcultas([])}}>Restaurar diseño original</button>
      </section>}

      {orden.filter(id=>!ocultas.includes(id)).map(id=><div className="hub-card-section" key={id}>{contenidoTarjeta(id)}</div>)}
      <p className="hub-disclaimer">Tus datos se guardan en este dispositivo. Puedes crear una copia desde Configuración.</p>
    </section>
  )
}
