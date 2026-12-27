import { useState } from 'react'
import type { Caso, CategoriaPregunta } from './db'

type Paso = { titulo: string; detalle: string }
type Props = {
  caso: Caso
  pasos: Paso[]
  onBuscar: (texto: string, categoria: CategoriaPregunta, etapa: number) => Promise<void>
}

export default function PreguntasInicio({ caso, pasos, onBuscar }: Props) {
  const [libres, setLibres] = useState<Record<number, string>>({})
  const [enfoqueBusqueda, setEnfoqueBusqueda] = useState<'etapa' | CategoriaPregunta>('etapa')
  const textoCaso = caso.titulo.trim() || 'el problema clínico del caso'
  const cardiaco = /card[ií]ac|coraz[oó]n|v[aá]lvul|mitral|a[oó]rtic|estenosis|reemplazo valvular/i.test(`${caso.titulo} ${caso.contexto}`)
  const propuestas: { categoria: CategoriaPregunta; preguntas: [string, string] }[] = cardiaco
    ? [
      { categoria: 'fisiologia', preguntas: [
        '¿Cómo funcionan normalmente las cavidades y válvulas cardíacas durante el ciclo cardíaco?',
        '¿Cómo se relacionan las presiones intracardíacas con el flujo pulmonar y sistémico?',
      ] },
      { categoria: 'fisiopatologia', preguntas: [
        `¿Qué alteraciones anatómicas y fisiopatológicas produce ${textoCaso}?`,
        `¿Cómo modifica ${textoCaso} las presiones cardíacas, la circulación pulmonar y el gasto cardíaco?`,
      ] },
      { categoria: 'tratamiento', preguntas: [
        '¿Cuáles son los fundamentos y objetivos del procedimiento propuesto en este caso?',
        '¿Qué cambios hemodinámicos se esperan después del procedimiento y qué factores pueden modificarlos?',
      ] },
      { categoria: 'cuidados', preguntas: [
        '¿Qué parámetros y necesidades deben valorarse y vigilarse antes y después del procedimiento?',
        '¿Qué complicaciones deben reconocerse precozmente y qué intervenciones de enfermería tienen respaldo científico?',
      ] },
    ]
    : [
      { categoria: 'fisiologia', preguntas: [
        `¿Cómo funciona normalmente el sistema u órgano relacionado con ${textoCaso}?`,
        '¿Qué mecanismos fisiológicos mantienen su funcionamiento normal?',
      ] },
      { categoria: 'fisiopatologia', preguntas: [
        `¿Qué mecanismos fisiopatológicos explican ${textoCaso}?`,
        '¿Cómo se relacionan esos mecanismos con los signos, síntomas y hallazgos clínicos?',
      ] },
      { categoria: 'tratamiento', preguntas: [
        '¿Cuáles son los fundamentos y objetivos de la evaluación y el tratamiento propuestos?',
        '¿Qué beneficios, riesgos y resultados se esperan de las alternativas terapéuticas?',
      ] },
      { categoria: 'cuidados', preguntas: [
        '¿Qué necesidades y parámetros debe valorar y vigilar enfermería en este caso?',
        '¿Qué complicaciones deben reconocerse y qué intervenciones de enfermería están respaldadas por evidencia?',
      ] },
    ]

  const categoriaPara = (indice: number) => enfoqueBusqueda === 'etapa' ? propuestas[indice].categoria : enfoqueBusqueda

  return (
    <section aria-label="Preguntas para orientar el estudio" className="study-stages">
      <label className="search-focus-label">Enfoque de búsqueda de literatura
        <select className="field" value={enfoqueBusqueda} onChange={e=>setEnfoqueBusqueda(e.target.value as 'etapa' | CategoriaPregunta)}>
          <option value="etapa">Sugerido según la etapa de estudio</option>
          <option value="guias">Guías clínicas y consensos</option>
          <option value="revisiones">Revisiones sistemáticas / Cochrane</option>
          <option value="fisiologia">Fisiología</option>
          <option value="fisiopatologia">Fisiopatología</option>
          <option value="diagnostico">Diagnóstico y evaluación</option>
          <option value="tratamiento">Tratamiento</option>
          <option value="farmacologia">Farmacología</option>
          <option value="cuidados">Cuidados de enfermería</option>
          <option value="general">Búsqueda general</option>
        </select>
      </label>

      <ol className="stage-list">
        {pasos.map((paso, indice) => {
          const etapa = indice + 1
          const libre = libres[etapa] ?? ''
          return (
            <li key={paso.titulo} className="stage-card">
              <strong>{paso.titulo}</strong>
              <p style={{ margin: '4px 0 8px' }}>{paso.detalle}</p>
              <strong>Preguntas de estudio propuestas</strong>
              {propuestas[indice].preguntas.map((pregunta, i) => (
                <div key={i} className="question-card">
                  <p style={{ margin: '0 0 8px' }}>{i + 1}. {pregunta}</p>
                  <button className="button button-secondary" onClick={() => void onBuscar(pregunta, categoriaPara(indice), etapa)}>
                    Buscar literatura para esta pregunta
                  </button>
                </div>
              ))}
              <label style={{ display: 'block', marginTop: 10 }}>
                <strong>Pregunta libre opcional</strong>
                <textarea className="field" rows={2} value={libre}
                  placeholder="Escribe aquí una duda específica que quieras investigar…"
                  onChange={e => setLibres(actual => ({ ...actual, [etapa]: e.target.value }))} />
              </label>
              <button className="button button-primary" disabled={!libre.trim()}
                onClick={() => void onBuscar(libre.trim(), categoriaPara(indice), etapa)}>
                Guardar pregunta y buscar literatura
              </button>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
