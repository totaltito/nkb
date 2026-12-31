import { useEffect, useMemo, useState } from 'react'
import { db, type Caso, type CategoriaPregunta, type EstadoCaso, type EstadoPregunta, type PreguntaCaso } from './db'
import { campo } from './estilos'
import { buscarLiteraturaMultifuente, type ResultadoBusqueda, type ResultadoLiteratura } from './literatura'
import PreguntasInicio from './PreguntasInicio'
import { normalizarDoi } from './doi'

const etapas = [
  'Buscar literatura científica',
  'Evaluar y clasificar artículos',
  'Construir una ruta de estudio',
  'Comprender los fundamentos',
  'Desarrollar los cuidados de enfermería',
  'Guardar el conocimiento',
]
const casoVacio = { titulo: '', contexto: '', objetivo: '', estado: 'en-curso' as EstadoCaso }

type Recomendacion = { titulo: string; detalle: string }

function recomendarInicio(caso: Caso, preguntas: PreguntaCaso[]): Recomendacion[] {
  const texto = `${caso.titulo} ${caso.contexto} ${caso.objetivo} ${preguntas.map((p) => p.texto).join(' ')}`.toLocaleLowerCase()
  const cardiaco = /card[ií]ac|coraz[oó]n|v[aá]lvul|mitral|a[oó]rtic|estenosis|reemplazo valvular|cirug[ií]a card/i.test(texto)
  const pasos: Recomendacion[] = cardiaco
    ? [
        { titulo: '1. Comprender cómo funciona normalmente', detalle: 'Repasa la anatomía de las cavidades y válvulas cardíacas, el ciclo cardíaco y el flujo de sangre. Esto permite entender después qué cambia.' },
        { titulo: '2. Explicar qué produce la enfermedad', detalle: 'Estudia la alteración concreta del caso y sus consecuencias hemodinámicas, relacionándolas con signos, síntomas y evaluación clínica.' },
        { titulo: '3. Entender el tratamiento propuesto', detalle: 'Revisa el objetivo del tratamiento o procedimiento, sus fundamentos y los cambios que se esperan conseguir.' },
        { titulo: '4. Llevarlo a los cuidados de enfermería', detalle: 'Identifica qué valorar y vigilar antes y después del procedimiento, qué complicaciones reconocer y qué cuidados requieren fundamento.' },
      ]
    : [
        { titulo: '1. Aclarar los fundamentos normales', detalle: 'Repasa la anatomía y fisiología necesarias para comprender el problema clínico.' },
        { titulo: '2. Comprender la alteración del caso', detalle: 'Estudia la fisiopatología y relaciónala con las manifestaciones y los datos clínicos descritos.' },
        { titulo: '3. Revisar evaluación y tratamiento', detalle: 'Identifica cómo se evalúa el problema y cuál es el fundamento de las alternativas terapéuticas.' },
        { titulo: '4. Aplicarlo a enfermería', detalle: 'Define qué valorar, vigilar y cuidar, y qué resultados se espera prevenir o favorecer.' },
      ]

  const categoriasAbiertas = [...new Set(preguntas.filter((p) => p.estado === 'abierta').map((p) => p.categoria))]
  if (categoriasAbiertas.length) {
    const nombres: Record<CategoriaPregunta, string> = {
      general: 'generales', fisiologia: 'fisiología', fisiopatologia: 'fisiopatología',
      farmacologia: 'farmacología', diagnostico: 'diagnóstico y evaluación', guias: 'guías clínicas', revisiones: 'revisiones sistemáticas / Cochrane',
      tratamiento: 'tratamiento', cuidados: 'cuidados de enfermería',
    }
    pasos[pasos.length - 1] = {
      ...pasos[pasos.length - 1],
      detalle: `${pasos[pasos.length - 1].detalle} Entre tus preguntas abiertas aparecen temas de ${categoriasAbiertas.map((c) => nombres[c]).join(', ')}; úsalos para orientar qué profundizar.`,
    }
  }
  return pasos
}

export default function Casos() {
  const [casos, setCasos] = useState<Caso[]>([])
  const [seleccionado, setSeleccionado] = useState('')
  const [preguntas, setPreguntas] = useState<PreguntaCaso[]>([])
  const [borradorCaso, setBorradorCaso] = useState(casoVacio)
  const [editandoCaso, setEditandoCaso] = useState('')
  const [aviso, setAviso] = useState('')
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [preguntaBusqueda, setPreguntaBusqueda] = useState<PreguntaCaso | null>(null)
  const [resultadosLiteratura, setResultadosLiteratura] = useState<ResultadoLiteratura[]>([])
  const [buscandoLiteratura, setBuscandoLiteratura] = useState(false)
  const [avisoLiteratura, setAvisoLiteratura] = useState('')
  const [detalleBusqueda, setDetalleBusqueda] = useState<ResultadoBusqueda | null>(null)
  const [incluirCasos, setIncluirCasos] = useState(false)

  const casoActivo = useMemo(() => casos.find((c) => c.id === seleccionado), [casos, seleccionado])
  const recomendaciones = useMemo(() => casoActivo ? recomendarInicio(casoActivo, preguntas) : [], [casoActivo, preguntas])

  async function cargarCasos() {
    try {
      const lista = await db.casos.orderBy('modificada').reverse().toArray()
      setCasos(lista)
      if (seleccionado && !lista.some((c) => c.id === seleccionado)) setSeleccionado('')
    } catch {
      setAviso('No se pudieron cargar los casos guardados.')
    }
  }

  async function cargarPreguntas(casoId: string) {
    try {
      const lista = await db.preguntas.where('casoId').equals(casoId).toArray()
      setPreguntas(lista.sort((a, b) => b.modificada.localeCompare(a.modificada)))
    } catch {
      setAviso('No se pudieron cargar las preguntas.')
    }
  }

  useEffect(() => { void cargarCasos() }, [])
  useEffect(() => {
    if (seleccionado) void cargarPreguntas(seleccionado)
    else setPreguntas([])
  }, [seleccionado])

  function nuevoCaso() {
    setBorradorCaso(casoVacio)
    setEditandoCaso('')
    setMostrarFormulario(true)
    setAviso('')
  }

  function editarCaso(caso: Caso) {
    setBorradorCaso({ titulo: caso.titulo, contexto: caso.contexto, objetivo: caso.objetivo, estado: caso.estado })
    setEditandoCaso(caso.id)
    setMostrarFormulario(true)
    setAviso('')
  }

  async function guardarCaso() {
    if (!borradorCaso.titulo.trim()) {
      setAviso('Escribe un título para identificar el caso.')
      return
    }
    try {
      const ahora = new Date().toISOString()
      const anterior = editandoCaso ? await db.casos.get(editandoCaso) : undefined
      const registro: Caso = {
        id: anterior?.id ?? crypto.randomUUID(),
        ...borradorCaso,
        titulo: borradorCaso.titulo.trim(),
        contexto: borradorCaso.contexto.trim(),
        objetivo: borradorCaso.objetivo.trim(),
        etapaActual: anterior?.etapaActual ?? 1,
        creada: anterior?.creada ?? ahora,
        modificada: ahora,
      }
      await db.casos.put(registro)
      setSeleccionado(registro.id)
      setMostrarFormulario(false)
      setEditandoCaso('')
      setAviso('Caso guardado en este dispositivo.')
      await cargarCasos()
    } catch {
      setAviso('No se pudo guardar el caso. No se modificó la biblioteca.')
    }
  }

  async function cambiarEstadoCaso(estado: EstadoCaso) {
    if (!casoActivo) return
    try {
      await db.casos.put({ ...casoActivo, estado, modificada: new Date().toISOString() })
      await cargarCasos()
      setAviso('Estado del caso actualizado.')
    } catch {
      setAviso('No se pudo actualizar el estado del caso.')
    }
  }

  async function buscarTexto(texto: string, categoria: CategoriaPregunta, etapa: number, existente?: PreguntaCaso, conCasos = false) {
    if (!casoActivo || !texto.trim()) return
    try {
      const ahora = new Date().toISOString()
      const pregunta = existente ?? preguntas.find(p => p.texto.trim().toLocaleLowerCase() === texto.trim().toLocaleLowerCase()) ?? {
        id: crypto.randomUUID(), casoId: casoActivo.id, texto: texto.trim(), categoria,
        estado: 'abierta' as EstadoPregunta, etapa, creada: ahora, modificada: ahora,
      }
      if (!existente && !preguntas.some(p => p.id === pregunta.id)) {
        await db.preguntas.add(pregunta)
        await cargarPreguntas(casoActivo.id)
      }
      setPreguntaBusqueda(pregunta)
      setIncluirCasos(conCasos)
      setResultadosLiteratura([])
      setDetalleBusqueda(null)
      setBuscandoLiteratura(true)
      setAvisoLiteratura('Buscando en PubMed, Europe PMC, OpenAlex, Crossref y SciELO…')
      const contexto = [casoActivo.titulo, casoActivo.contexto, casoActivo.objetivo].filter(Boolean).join(' ')
      const resultado = await buscarLiteraturaMultifuente(texto, 10, contexto, categoria, conCasos)
      setDetalleBusqueda(resultado)
      setResultadosLiteratura(resultado.resultados)
      const correctas = resultado.fuentes.filter(f => f.estado !== 'error').length
      setAvisoLiteratura(resultado.resultados.length
        ? `${resultado.resultados.length} artículos únicos. ${correctas} de ${resultado.fuentes.length} fuentes respondieron; revisa la estrategia y las clasificaciones preliminares.`
        : 'No se encontraron resultados en las fuentes disponibles. Revisa la estrategia o amplía los términos.')
    } catch (error) {
      setAvisoLiteratura(error instanceof Error ? error.message : 'No se pudo completar la búsqueda.')
    } finally { setBuscandoLiteratura(false) }
  }

  async function guardarResultado(resultado: ResultadoLiteratura) {
    if (!preguntaBusqueda) return
    try {
      const doi = normalizarDoi(resultado.doi)
      const articulos = await db.articulos.toArray()
      const existente = articulos.find((a) =>
        (doi && normalizarDoi(a.doi) === doi) || (resultado.pmid && a.pmid.trim() === resultado.pmid),
      )
      const ahora = new Date().toISOString()
      if (existente) {
        await db.articulos.put({ ...existente, preguntasRelacionadas: [...new Set([...(existente.preguntasRelacionadas ?? []), preguntaBusqueda.id])], modificada: ahora })
        setAvisoLiteratura('El artículo ya estaba en tu biblioteca; se vinculó a esta pregunta.')
      } else {
        const registro = {
          id: crypto.randomUUID(), origen: 'articulo' as const, estado: 'pendiente' as const, creada: ahora, modificada: ahora,
          titulo: resultado.titulo, autores: resultado.autores, anio: resultado.anio, revista: resultado.revista,
          doi, pmid: resultado.pmid, url: resultado.url, resumen: resultado.resumen, preguntasRelacionadas: [preguntaBusqueda.id],
          tipoEstudio: resultado.tipoEstudio, objetivo: '', poblacion: '', metodologia: '', resultados: '', limitaciones: '', sesgo: 'Pendiente de evaluación metodológica', conclusiones: '', relevancia: `Pregunta: ${resultado.relevanciaPregunta}; caso: ${resultado.relevanciaCaso} (clasificación preliminar)`,
        }
        await db.articulos.add(registro)
        setAvisoLiteratura('Artículo guardado en tu biblioteca y vinculado a esta pregunta.')
      }
    } catch { setAvisoLiteratura('No se pudo guardar el artículo. No se modificó la biblioteca.') }
  }
  return (
    <section className="cases-page">
      <div className="page-intro"><p className="eyebrow">TU ESPACIO DE APRENDIZAJE</p><h2>Casos de estudio</h2>
      <p>Organiza tus dudas clínicas y conviértelas en un recorrido de aprendizaje.</p></div>
      {!casoActivo && (
        <>
          <button style={campo} onClick={nuevoCaso}>+ Crear caso de estudio</button>
          {mostrarFormulario && (
            <div style={{ border: '1px solid #999', borderRadius: 10, padding: 12, marginBottom: 14 }}>
              <h3>{editandoCaso ? 'Editar caso' : 'Nuevo caso de estudio'}</h3>
              <label>
                Nombre del caso
                <input style={campo} value={borradorCaso.titulo}
                  placeholder="Ej.: Estenosis mitral y reemplazo valvular"
                  onChange={(e) => setBorradorCaso({ ...borradorCaso, titulo: e.target.value })} />
              </label>
              <label>
                Contexto clínico (sin datos que identifiquen a una persona)
                <textarea style={campo} rows={5} value={borradorCaso.contexto}
                  placeholder="Describe los antecedentes y la situación clínica relevantes para el estudio."
                  onChange={(e) => setBorradorCaso({ ...borradorCaso, contexto: e.target.value })} />
              </label>
              <label>
                ¿Qué quieres comprender o resolver con este estudio?
                <textarea style={campo} rows={3} value={borradorCaso.objetivo}
                  placeholder="Objetivo de aprendizaje (opcional)"
                  onChange={(e) => setBorradorCaso({ ...borradorCaso, objetivo: e.target.value })} />
              </label>
              <button style={campo} onClick={guardarCaso}>Guardar caso</button>
              <button style={campo} onClick={() => { setMostrarFormulario(false); setEditandoCaso('') }}>Cancelar</button>
            </div>
          )}
          <h3>Casos guardados ({casos.length})</h3>
          {casos.length === 0 && <p>Aún no hay casos. Puedes comenzar creando uno.</p>}
          {casos.map((caso) => (
            <button key={caso.id} style={{ ...campo, textAlign: 'left', border: '1px solid #bbb', borderRadius: 8 }}
              onClick={() => { setSeleccionado(caso.id); setAviso(''); setMostrarFormulario(false) }}>
              <strong>{caso.titulo}</strong>
              <br />
              <small>{caso.versionRestaurada ? 'Versión recuperada · ' : ''}{caso.estado === 'en-curso' ? 'En curso' : caso.estado === 'pausado' ? 'En pausa' : 'Completado'} · Etapa {caso.etapaActual} de 6</small>
            </button>
          ))}
        </>
      )}

      {casoActivo && (
        <>
          <button style={{ ...campo, width: 'auto' }} onClick={() => { setSeleccionado(''); setAviso('') }}>← Todos los casos</button>
          <div className="case-summary">
            <div><p className="eyebrow">CASO ACTIVO</p><h2>{casoActivo.titulo}</h2></div>
            <p>{casoActivo.contexto || 'No se ha añadido contexto clínico.'}</p>
            {casoActivo.objetivo && <p><strong>Objetivo:</strong> {casoActivo.objetivo}</p>}
            <button style={campo} onClick={() => editarCaso(casoActivo)}>Editar datos del caso</button>
            <label>
              Estado del caso
              <select style={campo} value={casoActivo.estado}
                onChange={(e) => void cambiarEstadoCaso(e.target.value as EstadoCaso)}>
                <option value="en-curso">En curso</option>
                <option value="pausado">En pausa</option>
                <option value="completado">Completado</option>
              </select>
            </label>
          </div>

          {mostrarFormulario && (
            <div style={{ border: '1px solid #999', borderRadius: 10, padding: 12, marginBottom: 14 }}>
              <h3>Editar caso</h3>
              <label>Nombre del caso<input style={campo} value={borradorCaso.titulo}
                onChange={(e) => setBorradorCaso({ ...borradorCaso, titulo: e.target.value })} /></label>
              <label>Contexto clínico<textarea style={campo} rows={5} value={borradorCaso.contexto}
                onChange={(e) => setBorradorCaso({ ...borradorCaso, contexto: e.target.value })} /></label>
              <label>Objetivo de aprendizaje<textarea style={campo} rows={3} value={borradorCaso.objetivo}
                onChange={(e) => setBorradorCaso({ ...borradorCaso, objetivo: e.target.value })} /></label>
              <button style={campo} onClick={guardarCaso}>Guardar cambios</button>
              <button style={campo} onClick={() => setMostrarFormulario(false)}>Cancelar</button>
            </div>
          )}

          <section aria-labelledby="inicio-estudio" className="study-start panel panel-primary">
            <h3 id="inicio-estudio">¿Por dónde empezar?</h3>
            <p>Una orientación inicial generada a partir del contexto y las preguntas de este caso. Puedes seguirla, adaptarla o ignorarla.</p>
            <PreguntasInicio caso={casoActivo} pasos={recomendaciones}
              onBuscar={buscarTexto} />
            <div style={{ background: 'rgba(40,125,112,0.08)', borderRadius: 8, padding: 10 }}>
              <strong>Tu primer bloque de estudio</strong>
              <p style={{ margin: '4px 0' }}>Prueba con 20 minutos: elige el primer tema, escribe qué sabes y qué necesitas aclarar, y termina anotando una pregunta concreta para investigar.</p>
            </div>
            <small>Estas son sugerencias educativas generales, no recomendaciones clínicas ni conclusiones respaldadas todavía por artículos de tu biblioteca. Se ajustarán al agregar o cambiar preguntas.</small>
          </section>

          <section aria-label="Recorrido general del estudio" className="study-journey">
            <h3 style={{ margin: '0 0 6px' }}>Recorrido del estudio</h3>
            <p style={{ margin: '0 0 10px' }}><small>Etapa actual: {casoActivo.etapaActual} de 6 · Las etapas futuras se habilitarán progresivamente.</small></p>
            <div style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '2px 2px 10px', WebkitOverflowScrolling: 'touch' }}>
              {etapas.map((etapa, indice) => {
                const numero = indice + 1
                const estado = numero < casoActivo.etapaActual ? 'Completada' : numero === casoActivo.etapaActual ? 'Actual' : 'Pendiente'
                const actual = estado === 'Actual'
                const completada = estado === 'Completada'
                return (
                  <div key={numero} aria-current={actual ? 'step' : undefined}
                    style={{ flex: '0 0 150px', minWidth: 150, border: actual ? '2px solid #287d70' : '1px solid #bbb',
                      borderRadius: 9, padding: 9, background: actual ? 'rgba(40,125,112,0.08)' : 'transparent' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 5 }}>
                      <strong>{completada ? '✓' : String(numero).padStart(2, '0')}</strong>
                      <small>{estado}</small>
                    </div>
                    <small>{etapa}</small>
                    {numero > 1 && <small style={{ display: 'block', marginTop: 5 }}>Próximamente</small>}
                    {numero === 1 && <small style={{ display: 'block', marginTop: 5 }}>Disponible ahora</small>}
                  </div>
                )
              })}
            </div>
          </section>
          {preguntaBusqueda && (
            <section aria-label="Búsqueda de literatura" className="search-results panel">
              <p className="eyebrow">BÚSQUEDA POR {({ fisiologia: 'FISIOLOGÍA', fisiopatologia: 'FISIOPATOLOGÍA', tratamiento: 'TRATAMIENTO', cuidados: 'CUIDADOS DE ENFERMERÍA', farmacologia: 'FARMACOLOGÍA', diagnostico: 'DIAGNÓSTICO', guias: 'GUÍAS CLÍNICAS', revisiones: 'REVISIONES / COCHRANE', general: 'PREGUNTA GENERAL' } as Record<CategoriaPregunta, string>)[preguntaBusqueda.categoria]}</p>
              <h3>Literatura para esta pregunta</h3>
              <p><strong>{preguntaBusqueda.texto}</strong></p>
              <p className="muted">Fuentes consultadas: {detalleBusqueda?.fuentes.map(f => f.nombre).join(', ')}.</p>
              {detalleBusqueda?.estrategia.consultas.find(q => q.fuente === 'SciELO')?.url && (
                <div className="scielo-direct-search" style={{ border: '1px solid #287d70', borderRadius: 9, padding: 12, margin: '12px 0' }}>
                  <strong>¿Quieres consultar también SciELO?</strong>
                  <p style={{ margin: '6px 0 10px' }}><small>Abre el buscador oficial con esta misma pregunta. SciELO puede limitar las consultas automáticas; los resultados que veas allí no se importan automáticamente a NKB.</small></p>
                  <a
                    className="button button-primary"
                    href={detalleBusqueda.estrategia.consultas.find(q => q.fuente === 'SciELO')!.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Buscar directamente en SciELO en una pestaña nueva"
                  >Buscar directamente en SciELO</a>
                </div>
              )}
              <label className="case-filter"><input type="checkbox" checked={incluirCasos} onChange={e => { const v=e.target.checked; setIncluirCasos(v); void buscarTexto(preguntaBusqueda.texto,preguntaBusqueda.categoria,preguntaBusqueda.etapa ?? 1,preguntaBusqueda,v) }} /> Incluir reportes y series de casos en esta búsqueda</label>
              {buscandoLiteratura && <p>Buscando artículos…</p>}
              <p role="status">{avisoLiteratura}</p>
              {detalleBusqueda && (
                <details style={{ border: '1px solid #bbb', borderRadius: 8, padding: 10, marginBottom: 12 }}>
                  <summary>Ver criterios y estado de cada fuente</summary>
                  <p><small>Fecha de búsqueda: {new Date(detalleBusqueda.estrategia.fecha).toLocaleString('es-CL')}</small></p>
                  {detalleBusqueda.fuentes.map(f => (
                    <p key={f.nombre}><strong>{f.nombre}:</strong> {f.estado === 'error' ? 'No disponible' : f.estado === 'sin-resultados' ? 'Sin resultados' : 'Consulta completada'} · {f.detalle} {f.url && <a href={f.url} target="_blank" rel="noreferrer">Abrir búsqueda en SciELO</a>}</p>
                  ))}
                  {detalleBusqueda.estrategia.consultas.map(q => (
                    <div key={q.fuente} style={{ marginTop: 8 }}>
                      <strong>{q.fuente}</strong>
                      <p><small>{q.descripcion}</small></p>
                      {q.url && <p><a href={q.url} target="_blank" rel="noreferrer">Abrir esta búsqueda directamente en SciELO</a></p>}
                      <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', fontSize: 12 }}>{q.consulta}</pre>
                    </div>
                  ))}
                  {detalleBusqueda.estrategia.advertencias.map(a => <p key={a}><small>Nota: {a}</small></p>)}
                </details>
              )}
              {resultadosLiteratura.map((r) => (
                <article key={r.id} className="result-card">
                  <strong className="result-title">{r.titulo}</strong>
                  <p><small>{[r.autores, r.anio, r.revista].filter(Boolean).join(' · ') || 'Metadatos incompletos'} · {r.fuente}</small></p>
                  <p><span className="result-tag">{r.tipoEstudio}</span></p>
                  <p className="muted">Calidad metodológica: pendiente de evaluación humana.</p>
                  <p className="relevance-line">Coincidencia con la pregunta: <strong>{r.relevanciaPregunta}</strong> · Relación con el caso: {r.relevanciaCaso} (preliminar).</p>
                  {r.doi && <p><small>DOI: {r.doi}</small></p>}
                  {r.pmid && <p><small>PMID: {r.pmid}</small></p>}
                  {r.resumen && <details><summary>Ver resumen disponible</summary><p>{r.resumen}</p></details>}
                  <p><small>{r.accesoAbierto ? 'Marcado como acceso abierto por Europe PMC; comprueba las condiciones del texto completo.' : 'Acceso abierto no confirmado. Puede que solo esté disponible el resumen.'}</small></p>
                  {r.url && <p><a href={r.url} target="_blank" rel="noreferrer">Abrir registro o texto completo</a></p>}
                  <button style={campo} onClick={() => void guardarResultado(r)}>Guardar y vincular a esta pregunta</button>
                </article>
              ))}
              <button style={campo} onClick={() => { setPreguntaBusqueda(null); setResultadosLiteratura([]); setAvisoLiteratura('') }}>Cerrar búsqueda</button>
            </section>
          )}
        </>
      )}
      <p role="status">{aviso}</p>
      <p><small>Los casos se guardan localmente en este dispositivo. No incluyas nombres, fechas de nacimiento, números de ficha ni otros datos identificables de pacientes.</small></p>
    </section>
  )
}
