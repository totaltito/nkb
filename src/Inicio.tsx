import { useEffect, useState } from 'react'
import { db } from './db'
import NovedadesCientificas from './NovedadesCientificas'

type Conteos = { casos: number; fichas: number; articulos: number; preguntas: number }

export default function Inicio({ onNavigate }: { onNavigate: (destino: string) => void }) {
  const [conteos, setConteos] = useState<Conteos>({ casos: 0, fichas: 0, articulos: 0, preguntas: 0 })

  useEffect(() => {
    let activo = true
    Promise.all([
      db.casos.count(), db.fichas.count(), db.articulos.count(), db.preguntas.count(),
    ]).then(([casos, fichas, articulos, preguntas]) => {
      if (activo) setConteos({ casos, fichas, articulos, preguntas })
    }).catch(() => {
      // El HUB conserva su contenido aunque una consulta local no esté disponible.
    })
    return () => { activo = false }
  }, [])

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

      <button className="continue-card" onClick={() => onNavigate('estudio')}>
        <span className="continue-icon" aria-hidden="true">▶</span>
        <span className="continue-copy"><small>RETOMAR TU APRENDIZAJE</small><strong>Continuar estudiando</strong><span>Vuelve a tus casos y preguntas de estudio.</span></span>
        <span className="card-arrow" aria-hidden="true">→</span>
      </button>

      <div className="hub-section-heading"><div><p className="eyebrow">TU ESPACIO DE TRABAJO</p><h2>Explora NKB</h2></div></div>
      <div className="hub-grid">
        <button className="hub-card hub-card-pathology" onClick={() => onNavigate('patologias')}>
          <span className="hub-card-icon">✚</span><strong>Patologías</strong><span>Explora por sistemas y enfermedades.</span><small>Biblioteca en preparación</small>
        </button>
        <button className="hub-card hub-card-library" onClick={() => onNavigate('biblioteca')}>
          <span className="hub-card-icon">▤</span><strong>Biblioteca científica</strong><span>Consulta y organiza tus artículos.</span><small>{conteos.articulos} artículos guardados</small>
        </button>
        <button className="hub-card hub-card-study" onClick={() => onNavigate('estudio')}>
          <span className="hub-card-icon">◉</span><strong>Estudio</strong><span>Continúa con tus casos y preguntas.</span><small>{conteos.casos} casos · {conteos.preguntas} preguntas</small>
        </button>
        <button className="hub-card hub-card-knowledge" onClick={() => onNavigate('conocimientos')}>
          <span className="hub-card-icon">✧</span><strong>Conocimientos</strong><span>Consulta tus fichas y evidencias.</span><small>{conteos.fichas} fichas guardadas</small>
        </button>
      </div>

      <NovedadesCientificas />

      <div className="hub-section-heading"><div><p className="eyebrow">TU ACTIVIDAD</p><h2>Tu biblioteca, en cifras</h2></div></div>
      <div className="stats-strip">
        <div><strong>{conteos.articulos}</strong><span>Artículos</span></div>
        <div><strong>{conteos.fichas}</strong><span>Fichas</span></div>
        <div><strong>{conteos.casos}</strong><span>Casos</span></div>
        <div><strong>{conteos.preguntas}</strong><span>Preguntas</span></div>
      </div>

      <div className="hub-bottom-row">
        <div className="hub-note"><span className="note-symbol">✦</span><div><strong>Un paso a la vez</strong><p>Las sugerencias de aprendizaje serán discretas y siempre opcionales.</p></div></div>
        <button className="progress-shortcut" onClick={() => onNavigate('progreso')}>Ver mi progreso <span>→</span></button>
      </div>
      <p className="hub-disclaimer">Tus datos se guardan en este dispositivo. Puedes crear una copia desde Configuración.</p>
    </section>
  )
}
