import { useEffect, useState } from 'react'
import { db } from './db'
import { calcularResumen } from './progreso'
import Objetivos from './Objetivos'

const inicial = calcularResumen({ patologias: [], casos: [], articulos: [], estudios: [], conceptos: [], preguntas: [], bitacora: [] })
type Resumen = ReturnType<typeof calcularResumen>

export default function MiProgreso() {
  const [resumen, setResumen] = useState<Resumen>(inicial)
  const [cargando, setCargando] = useState(true)

  async function cargar() {
    const [patologias, casos, articulos, estudios, conceptos, preguntas, bitacora] = await Promise.all([
      db.patologias.toArray(), db.casos.toArray(), db.articulos.toArray(),
      db.estudiosArticulos.toArray(), db.conceptos.toArray(), db.preguntasEstudio.toArray(), db.bitacora.toArray(),
    ])
    setResumen(calcularResumen({ patologias, casos, articulos, estudios, conceptos, preguntas, bitacora }))
    setCargando(false)
  }

  useEffect(() => {
    void cargar()
    const actualizar = () => { if (document.visibilityState === 'visible') void cargar() }
    document.addEventListener('visibilitychange', actualizar)
    return () => document.removeEventListener('visibilitychange', actualizar)
  }, [])

  const totalExploradas = resumen.patologias.desarrolladas + resumen.patologias.enEstudio
  return <section className="progress-page">
    <div className="page-intro">
      <p className="eyebrow">TU RECORRIDO DE APRENDIZAJE</p>
      <h2>Mi progreso</h2>
      <p>Un resumen de lo que has explorado y guardado. Es informativo: el registro de sesiones es voluntario; no hay calificaciones, rachas ni metas obligatorias.</p>
    </div>
    <Objetivos />
    {cargando ? <p className="muted">Cargando tu actividad…</p> : <>
      <div className="progress-overview">
        <article><span>Patologías exploradas</span><strong>{totalExploradas}</strong><small>de {resumen.patologias.total} registradas</small></article>
        <article><span>Artículos guardados</span><strong>{resumen.articulos}</strong><small>Biblioteca científica</small></article>
        <article><span>Estudios iniciados</span><strong>{resumen.estudios.total}</strong><small>{resumen.estudios.completos} con lectura al 100%</small></article>
        <article><span>Conceptos personales</span><strong>{resumen.conceptos}</strong><small>Glosario y conceptos vinculados</small></article>
        <article><span>Sesiones registradas</span><strong>{resumen.bitacora.sesiones}</strong><small>Bitácora voluntaria</small></article>
        <article><span>Tiempo registrado</span><strong>{Math.floor(resumen.bitacora.minutos/60)} h {resumen.bitacora.minutos%60} min</strong><small>Duración anotada</small></article>
      </div>
      <section className="progress-card">
        <h3>Patologías</h3>
        <div className="progress-metric"><span>Básicas</span><strong>{resumen.patologias.total - totalExploradas}</strong></div>
        <div className="progress-meter"><i style={{ width: resumen.patologias.total ? ((resumen.patologias.total - totalExploradas) / resumen.patologias.total * 100) + '%' : '0%' }} /></div>
        <div className="progress-metric"><span>En estudio</span><strong>{resumen.patologias.enEstudio}</strong></div>
        <div className="progress-meter"><i style={{ width: resumen.patologias.total ? (resumen.patologias.enEstudio / resumen.patologias.total * 100) + '%' : '0%' }} /></div>
        <div className="progress-metric"><span>Desarrolladas</span><strong>{resumen.patologias.desarrolladas}</strong></div>
        <div className="progress-meter"><i style={{ width: resumen.patologias.total ? (resumen.patologias.desarrolladas / resumen.patologias.total * 100) + '%' : '0%' }} /></div>
        {resumen.patologiasRecientes.length > 0 && <div className="progress-recent"><h4>Patologías modificadas recientemente</h4>
          {resumen.patologiasRecientes.map(p => <div key={p.id}><span>{p.nombre}</span><small>{p.nivelDesarrollo.replace('-', ' ')}</small></div>)}
        </div>}
      </section>
      <section className="progress-card">
        <h3>Bitácora de estudio</h3>
        <div className="progress-metric"><span>Última sesión registrada</span><strong>{resumen.bitacora.ultima?new Date(resumen.bitacora.ultima).toLocaleDateString('es-CL'):'—'}</strong></div>
        <p className="muted">Las sesiones solo cuentan cuando decides anotarlas.</p>
      </section>
      <section className="progress-card">
        <h3>Casos de estudio</h3>
        <div className="progress-counts"><div><strong>{resumen.casos.activos}</strong><span>En curso</span></div><div><strong>{resumen.casos.pausados}</strong><span>Pausados</span></div><div><strong>{resumen.casos.cerrados}</strong><span>Cerrados</span></div></div>
      </section>
      <section className="progress-card">
        <h3>Preguntas de estudio</h3>
        <div className="progress-counts"><div><strong>{resumen.preguntas.pendientes}</strong><span>Pendientes</span></div><div><strong>{resumen.preguntas.enRevision}</strong><span>En revisión</span></div><div><strong>{resumen.preguntas.resueltas}</strong><span>Resueltas</span></div></div>
      </section>
      <p className="progress-last">{resumen.ultimaActividad ? 'Última actividad registrada: ' + new Date(resumen.ultimaActividad).toLocaleString('es-CL') : 'Todavía no hay actividad registrada.'}</p>
    </>}
  </section>
}
