import { useEffect, useState } from 'react'
import { db } from './db'

type Resumen = {
  patologias: { total: number; enEstudio: number; desarrolladas: number }
  casos: { activos: number; pausados: number; cerrados: number }
  articulos: number
  estudios: { total: number; completos: number }
  conceptos: number
  preguntas: { pendientes: number; enRevision: number; resueltas: number }
  ultimaActividad: string
  patologiasRecientes: { id: string; nombre: string; nivelDesarrollo: string; modificada: string }[]
}

const inicial: Resumen = {
  patologias: { total: 0, enEstudio: 0, desarrolladas: 0 },
  casos: { activos: 0, pausados: 0, cerrados: 0 },
  articulos: 0, estudios: { total: 0, completos: 0 }, conceptos: 0,
  preguntas: { pendientes: 0, enRevision: 0, resueltas: 0 },
  ultimaActividad: '', patologiasRecientes: [],
}

export default function MiProgreso() {
  const [resumen, setResumen] = useState(inicial)
  const [cargando, setCargando] = useState(true)

  async function cargar() {
    const [patologias, casos, articulos, estudios, conceptos, preguntas] = await Promise.all([
      db.patologias.toArray(), db.casos.toArray(), db.articulos.toArray(),
      db.estudiosArticulos.toArray(), db.conceptos.toArray(), db.preguntasEstudio.toArray(),
    ])
    const fechas = [
      ...patologias.map(x => x.modificada), ...casos.map(x => x.modificada),
      ...articulos.map(x => x.modificada), ...estudios.map(x => x.modificada),
      ...conceptos.map(x => x.modificada), ...preguntas.map(x => x.modificada),
    ].filter(Boolean).sort().reverse()
    setResumen({
      patologias: {
        total: patologias.length,
        enEstudio: patologias.filter(x => x.nivelDesarrollo === 'en-estudio').length,
        desarrolladas: patologias.filter(x => x.nivelDesarrollo === 'desarrollado').length,
      },
      casos: {
        activos: casos.filter(x => x.estado === 'en-curso').length,
        pausados: casos.filter(x => x.estado === 'pausado').length,
        cerrados: casos.filter(x => x.estado === 'completado').length,
      },
      articulos: articulos.length,
      estudios: { total: estudios.length, completos: estudios.filter(x => x.posicion >= 100).length },
      conceptos: conceptos.length,
      preguntas: {
        pendientes: preguntas.filter(x => x.estado === 'pendiente').length,
        enRevision: preguntas.filter(x => x.estado === 'en-revision').length,
        resueltas: preguntas.filter(x => x.estado === 'resuelta').length,
      },
      ultimaActividad: fechas[0] ?? '',
      patologiasRecientes: patologias.sort((a,b) => b.modificada.localeCompare(a.modificada)).slice(0,5)
        .map(x => ({ id:x.id, nombre:x.nombre, nivelDesarrollo:x.nivelDesarrollo, modificada:x.modificada })),
    })
    setCargando(false)
  }

  useEffect(() => {
    void cargar()
    const actualizar = () => { if (document.visibilityState === 'visible') void cargar() }
    document.addEventListener('visibilitychange', actualizar)
    return () => document.removeEventListener('visibilitychange', actualizar)
  }, [])

  const totalDesarrolladas = resumen.patologias.desarrolladas + resumen.patologias.enEstudio
  return <section className="progress-page">
    <div className="page-intro">
      <p className="eyebrow">TU RECORRIDO DE APRENDIZAJE</p>
      <h2>Mi progreso</h2>
      <p>Un resumen de lo que has explorado y guardado. Es informativo: no hay notas, rachas ni metas obligatorias.</p>
    </div>
    {cargando ? <p className="muted">Cargando tu actividad…</p> : <>
      <div className="progress-overview">
        <article><span>Patologías exploradas</span><strong>{totalDesarrolladas}</strong><small>de {resumen.patologias.total} registradas</small></article>
        <article><span>Artículos guardados</span><strong>{resumen.articulos}</strong><small>Biblioteca científica</small></article>
        <article><span>Estudios iniciados</span><strong>{resumen.estudios.total}</strong><small>{resumen.estudios.completos} con lectura al 100%</small></article>
        <article><span>Conceptos personales</span><strong>{resumen.conceptos}</strong><small>Glosario y conceptos vinculados</small></article>
      </div>

      <section className="progress-card">
        <h3>Patologías</h3>
        <div className="progress-metric"><span>Básicas</span><strong>{resumen.patologias.total - totalDesarrolladas}</strong></div>
        <div className="progress-meter"><i style={{ width: resumen.patologias.total ? ((resumen.patologias.total - totalDesarrolladas) / resumen.patologias.total * 100) + '%' : '0%' }} /></div>
        <div className="progress-metric"><span>En estudio</span><strong>{resumen.patologias.enEstudio}</strong></div>
        <div className="progress-meter"><i style={{ width: resumen.patologias.total ? (resumen.patologias.enEstudio / resumen.patologias.total * 100) + '%' : '0%' }} /></div>
        <div className="progress-metric"><span>Desarrolladas</span><strong>{resumen.patologias.desarrolladas}</strong></div>
        <div className="progress-meter"><i style={{ width: resumen.patologias.total ? (resumen.patologias.desarrolladas / resumen.patologias.total * 100) + '%' : '0%' }} /></div>
        {resumen.patologiasRecientes.length > 0 && <div className="progress-recent"><h4>Patologías modificadas recientemente</h4>
          {resumen.patologiasRecientes.map(p => <div key={p.id}><span>{p.nombre}</span><small>{p.nivelDesarrollo.replace('-', ' ')}</small></div>)}
        </div>}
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
