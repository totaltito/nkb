import { useState } from 'react'
import { db } from './db'

type Paso = { titulo: string; modulo: string; objetivo: string; actividad: string; resultado: string; destino: string }

const pasos: Paso[] = [
  { titulo: 'Prepara tu recorrido', modulo: 'Inicio y objetivos', objetivo: 'Organizar el aprendizaje antes de comenzar.', actividad: 'Define qué quieres comprender: reconocer la estenosis mitral, explicar sus efectos hemodinámicos y relacionarlos con la valoración y los cuidados de enfermería.', resultado: 'Un objetivo de aprendizaje vinculado a la estenosis mitral.', destino: 'progreso' },
  { titulo: 'Encuentra el tema', modulo: 'Buscador global', objetivo: 'Localizar información sin navegar a ciegas.', actividad: 'Vuelve a Inicio y utiliza el buscador para localizar «estenosis mitral». Abre la ficha de patología y revisa su sistema y relaciones.', resultado: 'La ficha de estenosis mitral localizada y revisada.', destino: 'patologias' },
  { titulo: 'Comprende la enfermedad', modulo: 'Patologías y modelo cardiovascular', objetivo: 'Construir una explicación fisiopatológica coherente.', actividad: 'Identifica qué ocurre cuando se estrecha la válvula mitral, cómo afecta al llenado ventricular y por qué puede aumentar la presión en la circulación pulmonar. Utiliza el modelo cardiovascular si está disponible.', resultado: 'Una explicación propia que conecte mecanismo y manifestaciones.', destino: 'patologias' },
  { titulo: 'Consulta la evidencia', modulo: 'Biblioteca científica y PDF', objetivo: 'Distinguir evidencia, interpretación y dudas.', actividad: 'Abre la revisión científica de acceso abierto que se incorpora con los datos de demostración. Revisa su objetivo, método narrativo, alcance y limitaciones; contrasta las afirmaciones con el texto completo. Si descargas el PDF original, incorpóralo al lector y practica sus herramientas.', resultado: 'Una revisión real registrada, sus metadatos revisados y una conclusión propia contrastada con el texto completo.', destino: 'biblioteca' },
  { titulo: 'Construye tus apuntes', modulo: 'Entorno de estudio, fichas y glosario', objetivo: 'Transformar la lectura en conocimiento recuperable.', actividad: 'Estudia la fuente por secciones. Crea una ficha breve con mecanismo, manifestaciones y aspectos de valoración. Añade términos como «estenosis», «gradiente de presión» y «congestión pulmonar» al glosario.', resultado: 'Una ficha y conceptos propios relacionados con el tema.', destino: 'conocimientos' },
  { titulo: 'Relaciona fisiología y clínica', modulo: 'Modelos y relaciones', objetivo: 'Explicar por qué aparecen los hallazgos clínicos.', actividad: 'Relaciona el estrechamiento mitral con el aumento de presión auricular izquierda y la posible congestión pulmonar. Diferencia el mecanismo de lo que debe confirmarse mediante valoración y pruebas diagnósticas.', resultado: 'Una explicación causal con relaciones justificadas.', destino: 'patologias' },
  { titulo: 'Aplica lo aprendido', modulo: 'Casos de estudio', objetivo: 'Practicar razonamiento enfermero en un entorno académico.', actividad: 'Crea un caso ficticio de una persona adulta con disnea de esfuerzo y antecedente de enfermedad valvular. Formula preguntas sobre valoración, prioridades, vigilancia y educación. No uses datos de pacientes reales.', resultado: 'Un caso de práctica y preguntas vinculadas a la patología.', destino: 'estudio' },
  { titulo: 'Comprueba y refuerza', modulo: 'Autoevaluación y repaso', objetivo: 'Detectar qué comprendes y qué necesitas revisar.', actividad: 'Crea preguntas breves o de selección múltiple sobre fisiopatología, manifestaciones y cuidados. Comprueba las respuestas y deja para repaso lo que todavía no puedas explicar.', resultado: 'Preguntas relacionadas con la patología y un plan de repaso.', destino: 'estudio' },
  { titulo: 'Reflexiona y retoma', modulo: 'Bitácora, progreso y objetivos', objetivo: 'Cerrar la sesión y facilitar el siguiente estudio.', actividad: 'Registra qué comprendiste, qué duda queda abierta y cuál será tu próximo paso. Revisa tus objetivos y vuelve a Inicio para comprobar cómo retomar el aprendizaje.', resultado: 'Una entrada breve en la bitácora y un siguiente paso definido.', destino: 'progreso' },
]

const CLAVE_PASO = 'nkb-tutorial-estenosis-mitral-paso'
const CLAVE_COMPLETADOS = 'nkb-tutorial-estenosis-mitral-completados'
function leerPaso() { try { const n = Number(localStorage.getItem(CLAVE_PASO) ?? 0); return Number.isInteger(n) ? Math.min(Math.max(n, 0), pasos.length - 1) : 0 } catch { return 0 } }
function leerCompletados(): number[] { try { const v = JSON.parse(localStorage.getItem(CLAVE_COMPLETADOS) ?? '[]'); return Array.isArray(v) ? v.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < pasos.length) : [] } catch { return [] } }

export default function Tutorial({ onNavigate }: { onNavigate: (destino: string) => void }) {
  const [actual, setActual] = useState(leerPaso)
  const [completados, setCompletados] = useState<number[]>(leerCompletados)
  const [datosEstado, setDatosEstado] = useState('')
  const [cargandoDatos, setCargandoDatos] = useState(false)
  const paso = pasos[actual]
  const porcentaje = Math.round(completados.length / pasos.length * 100)
  function ir(n: number) { const v = Math.min(Math.max(n, 0), pasos.length - 1); setActual(v); try { localStorage.setItem(CLAVE_PASO, String(v)) } catch { /* Persistencia opcional. */ } }
  function marcar() { const v = completados.includes(actual) ? completados : [...completados, actual]; setCompletados(v); try { localStorage.setItem(CLAVE_COMPLETADOS, JSON.stringify(v)) } catch { /* Persistencia opcional. */ } }
  function reiniciar() { setActual(0); setCompletados([]); try { localStorage.removeItem(CLAVE_PASO); localStorage.removeItem(CLAVE_COMPLETADOS) } catch { /* Reinicio en memoria. */ } }
  async function agregarDatosEjemplo() {
    setCargandoDatos(true)
    setDatosEstado('')
    const ahora = new Date().toISOString()
    try {
      const patologiaId = 'cardiovascular-1'
      const casoId = 'demo-estenosis-mitral-caso'
      const articuloId = 'demo-estenosis-mitral-articulo'
      const fichaId = 'demo-estenosis-mitral-ficha'
      const conceptoIds = ['demo-estenosis-mitral-concepto-1', 'demo-estenosis-mitral-concepto-2', 'demo-estenosis-mitral-concepto-3']
      if (!(await db.sistemasPatologias.get('cardiovascular'))) await db.sistemasPatologias.put({ id: 'cardiovascular', nombre: 'Cardiovascular', orden: 1 })
      if (!(await db.patologias.get(patologiaId))) {
        await db.patologias.put({ id: patologiaId, nombre: 'Estenosis mitral', sistemaId: 'cardiovascular', descripcion: 'Estrechamiento del orificio valvular mitral que dificulta el paso de sangre desde la aurícula izquierda al ventrículo izquierdo. Material académico introductorio; ampliar y verificar con fuentes fiables.', nivelDesarrollo: 'basico', relaciones: [], creada: ahora, modificada: ahora })
      }
      if (!(await db.articulos.get(articuloId))) await db.articulos.put({
        id: articuloId, origen: 'articulo', estado: 'pendiente', creada: ahora, modificada: ahora,
        titulo: 'Upstream and Downstream Cardiovascular Changes in Rheumatic Mitral Stenosis: An Update',
        autores: 'Estu Rudiktyo; Arco J. Teske; Emir Yonas; Ade M. Ambari; Maarten J. Cramer; Marco Guglielmo; Tommaso Semino; Bambang Budi Siswanto; Pieter A. Doevendans; Amiliana M. Soesanto',
        anio: '2025', revista: 'Journal of Clinical Medicine', doi: '10.3390/jcm14082639', pmid: '',
        url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12027831/',
        tipoEstudio: 'Revisión de literatura', objetivo: 'Revisar los cambios cardiovasculares que ocurren aguas arriba y aguas abajo de la estenosis mitral reumática.',
        poblacion: 'No aplica: revisión de literatura.', metodologia: 'Revisión narrativa de literatura; consultar el texto completo para verificar alcance, fuentes y desarrollo de la síntesis.',
        resultados: 'La revisión describe cambios cardiovasculares asociados a la estenosis mitral reumática y sus repercusiones sobre estructuras y función cardiovascular.',
        limitaciones: 'No asumir que una revisión narrativa equivale a una guía clínica ni extrapolar recomendaciones terapéuticas. Revisar el texto completo y sus referencias.',
        sesgo: 'No evaluado en esta ficha didáctica; revisar críticamente el método y las fuentes del artículo.',
        conclusiones: 'Fuente de apoyo para comprender relaciones fisiopatológicas. Contrastar cada afirmación con el texto completo y otras fuentes actuales.',
        relevancia: 'Útil para profundizar en fisiopatología cardiovascular; complementar con fuentes específicas de valoración y cuidados de enfermería.',
        resumen: 'Artículo de revisión de acceso abierto sobre los cambios cardiovasculares asociados a la estenosis mitral reumática. Registro didáctico: verificar el texto completo antes de extraer afirmaciones.'
      })
      if (!(await db.estudiosArticulos.get('demo-estudio-estenosis-mitral-articulo'))) await db.estudiosArticulos.put({
        id: 'demo-estudio-estenosis-mitral-articulo', articuloId, seccionActual: 'Introducción', posicion: 0,
        sintesis: 'Pendiente de síntesis personal tras leer el artículo completo.',
        apuntes: 'DEMO · Lee el texto completo, identifica los cambios cardiovasculares y registra aquí tus propias notas con referencias a las secciones.',
        etiquetas: ['demo', 'estenosis mitral', 'fisiopatologia'], modificada: ahora
      })
      if (!(await db.fichas.get(fichaId))) await db.fichas.put({ id: fichaId, origen: 'manual', estado: 'pendiente', creada: ahora, modificada: ahora, titulo: 'DEMO · Estenosis mitral: mecanismo y valoración', contenido: 'Material académico de demostración.\n\nMecanismo: el estrechamiento de la válvula mitral dificulta el vaciamiento de la aurícula izquierda hacia el ventrículo izquierdo, especialmente durante la diástole.\n\nConsecuencia hemodinámica: puede elevarse la presión auricular izquierda y transmitirse hacia la circulación venosa pulmonar.\n\nManifestaciones que se deben comprender: disnea de esfuerzo, intolerancia a la actividad y, según gravedad y evolución, signos de congestión pulmonar.\n\nEnfermería: integrar entrevista, valoración respiratoria y cardiovascular, tolerancia a la actividad, evolución de síntomas y educación. La valoración y las decisiones clínicas deben seguir protocolos y supervisión profesional.\n\nPendiente: contrastar cada afirmación con una fuente clínica actual y registrar sus referencias.' })
      if (!(await db.casos.get(casoId))) await db.casos.put({ id: casoId, titulo: 'DEMO · Caso académico: estenosis mitral', contexto: 'Caso ficticio para aprendizaje. Persona adulta que refiere disnea progresiva al subir escaleras y menor tolerancia al esfuerzo. Se menciona antecedente de enfermedad valvular mitral, sin datos identificables ni parámetros clínicos inventados. El estudiante debe determinar qué información adicional necesita valorar.', objetivo: 'Relacionar el mecanismo de la estenosis mitral con los síntomas, organizar la valoración de enfermería y justificar prioridades de vigilancia y educación.', estado: 'en-curso', etapaActual: 0, creada: ahora, modificada: ahora })
      const preguntasCaso = [
        { id: 'demo-estenosis-mitral-pregunta-1', texto: 'DEMO · ¿Qué datos adicionales recogerías en la valoración inicial para caracterizar la disnea y su impacto funcional?', categoria: 'cuidados' as const, etapa: 0 },
        { id: 'demo-estenosis-mitral-pregunta-2', texto: 'DEMO · Explica la relación entre el estrechamiento mitral, la presión auricular izquierda y la posible congestión pulmonar.', categoria: 'fisiopatologia' as const, etapa: 1 },
        { id: 'demo-estenosis-mitral-pregunta-3', texto: 'DEMO · ¿Qué cambios o signos de empeoramiento justificarían una reevaluación y comunicación oportuna al equipo?', categoria: 'cuidados' as const, etapa: 2 },
      ]
      for (const p of preguntasCaso) if (!(await db.preguntas.get(p.id))) await db.preguntas.put({ ...p, casoId, estado: 'abierta', creada: ahora, modificada: ahora })
      const conceptos = [
        { id: conceptoIds[0], nombre: 'DEMO · Estenosis mitral', explicacionPersonal: 'Estrechamiento de la válvula mitral que dificulta el flujo de la aurícula izquierda al ventrículo izquierdo durante la diástole.', etiquetas: ['demo', 'cardiovascular', 'fisiopatologia'] },
        { id: conceptoIds[1], nombre: 'DEMO · Presión auricular izquierda', explicacionPersonal: 'La resistencia al paso de sangre a través de la válvula mitral puede elevar la presión en la aurícula izquierda.', etiquetas: ['demo', 'hemodinamica'] },
        { id: conceptoIds[2], nombre: 'DEMO · Congestión pulmonar', explicacionPersonal: 'El aumento de presión transmitido hacia la circulación venosa pulmonar puede contribuir a congestión y disnea.', etiquetas: ['demo', 'manifestaciones'] },
      ]
      for (const x of conceptos) if (!(await db.conceptos.get(x.id))) await db.conceptos.put({ ...x, articuloIds: [articuloId], ubicaciones: [], creada: ahora, modificada: ahora })
      if (!(await db.preguntasEstudio.get('demo-estenosis-mitral-autoevaluacion-1'))) await db.preguntasEstudio.put({ id: 'demo-estenosis-mitral-autoevaluacion-1', texto: 'DEMO · ¿Cuál es la consecuencia hemodinámica directa más característica del estrechamiento mitral?', articuloId, estado: 'pendiente', tipo: 'seleccion-multiple', opciones: [{ id: 'a', texto: 'Dificultad del flujo desde la aurícula izquierda al ventrículo izquierdo durante la diástole' }, { id: 'b', texto: 'Aumento primario del flujo desde el ventrículo derecho a la arteria pulmonar' }, { id: 'c', texto: 'Cierre prematuro de la válvula aórtica' }], respuestaCorrecta: 'a', explicacion: 'La estenosis mitral dificulta el paso de sangre a través de la válvula mitral durante la diástole. Sus consecuencias dependen de la gravedad y del contexto clínico.', palabrasClave: ['válvula mitral', 'aurícula izquierda', 'diástole'], casoId, patologiaId, historial: [], creada: ahora, modificada: ahora })
      if (!(await db.objetivos.get('demo-estenosis-mitral-objetivo'))) await db.objetivos.put({ id: 'demo-estenosis-mitral-objetivo', titulo: 'DEMO · Comprender la estenosis mitral', descripcion: 'Explicar el mecanismo, relacionarlo con las manifestaciones y fundamentar la valoración de enfermería.', estado: 'activo', relaciones: [{ tipo: 'patologia', destinoId: patologiaId, etiqueta: 'Estenosis mitral' }, { tipo: 'caso', destinoId: casoId, etiqueta: 'Caso académico: estenosis mitral' }, { tipo: 'articulo', destinoId: articuloId, etiqueta: 'Revisión abierta sobre estenosis mitral reumática (2025)' }], creada: ahora, modificada: ahora })
      if (!(await db.bitacora.get('demo-estenosis-mitral-bitacora'))) await db.bitacora.put({ id: 'demo-estenosis-mitral-bitacora', fecha: ahora, contenido: 'DEMO · Inicio de ruta: revisar el mecanismo de la estenosis mitral, leer la revisión abierta asociada, contrastar las afirmaciones con el texto completo y completar las preguntas del caso.', casoId, articuloId, creada: ahora, modificada: ahora })
      const patologia = await db.patologias.get(patologiaId)
      if (patologia) {
        const relaciones = [...patologia.relaciones]
        for (const r of [{ id: 'demo-relacion-caso-estenosis', tipo: 'caso' as const, destinoId: casoId, etiqueta: 'Caso académico de demostración' }, { id: 'demo-relacion-articulo-estenosis', tipo: 'articulo' as const, destinoId: articuloId, etiqueta: 'Revisión abierta sobre estenosis mitral (2025)' }, ...conceptoIds.map((id, i) => ({ id: 'demo-relacion-concepto-' + (i + 1), tipo: 'concepto' as const, destinoId: id, etiqueta: conceptos[i].nombre }))]) {
          if (!relaciones.some(x => x.id === r.id)) relaciones.push({ ...r, origen: 'manual' as const, verificacion: 'pendiente' as const })
        }
        await db.patologias.put({ ...patologia, relaciones, modificada: ahora })
      }
      setDatosEstado('Conjunto de demostración añadido: patología, artículo científico abierto, entorno de estudio, ficha, caso, preguntas, conceptos, objetivo y bitácora. Todos los registros están identificados con DEMO. El PDF original se puede descargar e importar por separado.')
    } catch {
      setDatosEstado('No se pudieron completar los datos de demostración. Revisa el almacenamiento local; no se han eliminado tus registros personales.')
    } finally { setCargandoDatos(false) }
  }

  async function retirarDatosEjemplo() {
    setCargandoDatos(true)
    try {
      await Promise.all([
        db.fichas.delete('demo-estenosis-mitral-ficha'),
        db.estudiosArticulos.delete('demo-estudio-estenosis-mitral-articulo'),
        db.articulos.delete('demo-estenosis-mitral-articulo'),
        db.casos.delete('demo-estenosis-mitral-caso'),
        db.preguntas.bulkDelete(['demo-estenosis-mitral-pregunta-1', 'demo-estenosis-mitral-pregunta-2', 'demo-estenosis-mitral-pregunta-3']),
        db.preguntasEstudio.delete('demo-estenosis-mitral-autoevaluacion-1'),
        db.conceptos.bulkDelete(['demo-estenosis-mitral-concepto-1', 'demo-estenosis-mitral-concepto-2', 'demo-estenosis-mitral-concepto-3']),
        db.objetivos.delete('demo-estenosis-mitral-objetivo'),
        db.bitacora.delete('demo-estenosis-mitral-bitacora'),
      ])
      const patologia = await db.patologias.get('cardiovascular-1')
      if (patologia) await db.patologias.put({ ...patologia, relaciones: patologia.relaciones.filter(x => !x.id.startsWith('demo-relacion-')), modificada: new Date().toISOString() })
      setDatosEstado('Se retiraron los registros identificados de demostración. Tus registros personales no se modificaron.')
    } catch {
      setDatosEstado('No se pudieron retirar todos los datos de demostración. Revisa los registros identificados con DEMO.')
    } finally { setCargandoDatos(false) }
  }


  return <section className="guided-study">
    <div className="page-intro"><p className="eyebrow">RUTA DE APRENDIZAJE · CARDIOVASCULAR</p><h2>Estudia de principio a fin: estenosis mitral</h2><p>Aprende enfermería mientras utilizas NKB. Trabajarás sobre un mismo tema y conectarás las fuentes, tus apuntes, la comprensión y la práctica.</p></div>
    <section className="guided-demo-data">
      <div><strong>Material de práctica listo para usar</strong><p>Incorpora un conjunto pequeño de registros académicos ficticios para recorrer los módulos con información relacionada. Se identifican con «DEMO» y puedes retirarlos después.</p></div>
      <div className="guided-actions"><button className="button button-primary" disabled={cargandoDatos} onClick={() => void agregarDatosEjemplo()}>{cargandoDatos ? 'Preparando datos…' : 'Añadir datos de demostración'}</button><button className="button button-secondary" disabled={cargandoDatos} onClick={() => void retirarDatosEjemplo()}>Retirar datos de demostración</button></div>
      <p role="status" aria-live="polite">{datosEstado}</p>
      <small>Incluye una revisión científica real de acceso abierto (2025), enlazada desde la Biblioteca. La ficha enlaza al texto completo y al PDF original de acceso abierto; el archivo PDF se incorpora manualmente desde el lector.</small>
    </section>
    <section className="guided-study-progress" aria-label="Progreso del tutorial"><div><strong>{completados.length} de {pasos.length} etapas</strong><span>{porcentaje}% completado</span></div><div className="guided-progress-track"><span style={{ width: porcentaje + '%' }} /></div><p>El avance se guarda en este dispositivo. Puedes salir a otro módulo y volver a esta ruta desde Inicio.</p></section>
    <div className="guided-study-layout">
      <nav className="guided-step-list" aria-label="Etapas del tutorial">
        {pasos.map((item, i) => <button key={item.titulo} className={actual === i ? 'guided-step active' : 'guided-step'} onClick={() => ir(i)} aria-current={actual === i ? 'step' : undefined}><span className="guided-step-number">{completados.includes(i) ? '✓' : i + 1}</span><span><strong>{item.titulo}</strong><small>{item.modulo}</small></span></button>)}
      </nav>
      <article className="guided-step-content">
        <p className="eyebrow">ETAPA {actual + 1} DE {pasos.length} · {paso.modulo.toLocaleUpperCase('es')}</p><h3>{paso.titulo}</h3>
        <h4>Qué vas a aprender</h4><p>{paso.objetivo}</p>
        <h4>Actividad guiada</h4><p>{paso.actividad}</p>
        <div className="guided-outcome"><strong>Al terminar tendrás</strong><p>{paso.resultado}</p></div>
        <p className="guided-safety-note">Este recorrido es educativo. El caso propuesto es ficticio y no sustituye protocolos, valoración clínica ni supervisión docente.</p>
        <div className="guided-actions"><button className="button button-secondary" onClick={() => ir(actual - 1)} disabled={actual === 0}>Anterior</button><button className="button button-primary" onClick={() => onNavigate(paso.destino)}>Abrir módulo: {paso.modulo}</button><button className="button button-secondary" onClick={marcar} disabled={completados.includes(actual)}>{completados.includes(actual) ? 'Etapa completada' : 'Marcar etapa como completada'}</button><button className="button button-secondary" onClick={() => ir(actual + 1)} disabled={actual === pasos.length - 1}>Siguiente</button></div>
        {actual === pasos.length - 1 && completados.length === pasos.length && <p className="guided-finish" role="status">¡Ruta completada! Has recorrido el flujo de estudio de NKB.</p>}
      </article>
    </div>
    <div className="guided-study-footer"><span>El tutorial no crea registros personales automáticamente: cada ficha, apunte, pregunta u objetivo lo guardas tú desde su módulo.</span><button className="button button-secondary" onClick={reiniciar}>Reiniciar recorrido</button></div>
  </section>
}
