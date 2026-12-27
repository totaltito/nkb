import { useEffect, useState } from 'react'

type Fase = {
  nombre: string
  momento: string
  descripcion: string
  valvula: string
  flujo: string
}

const fases: Fase[] = [
  { nombre: 'Relajación isovolumétrica', momento: 'Comienzo de la diástole', descripcion: 'El ventrículo izquierdo se relaja después de la eyección. La válvula aórtica ya se ha cerrado y la mitral permanece cerrada hasta que la presión ventricular cae por debajo de la auricular.', valvula: 'Mitral cerrada · Aórtica cerrada', flujo: 'No hay entrada ni salida de sangre del ventrículo izquierdo.' },
  { nombre: 'Llenado ventricular rápido', momento: 'Diástole temprana', descripcion: 'Cuando la presión del ventrículo izquierdo es menor que la de la aurícula izquierda, la válvula mitral se abre y la sangre pasa hacia el ventrículo. En condiciones normales, gran parte del llenado ocurre de forma pasiva.', valvula: 'Mitral abierta · Aórtica cerrada', flujo: 'Aurícula izquierda → ventrículo izquierdo.' },
  { nombre: 'Diástasis', momento: 'Diástole media', descripcion: 'El flujo entre aurícula y ventrículo disminuye a medida que sus presiones se aproximan. La mitral continúa abierta.', valvula: 'Mitral abierta · Aórtica cerrada', flujo: 'Paso lento de sangre hacia el ventrículo izquierdo.' },
  { nombre: 'Sístole auricular', momento: 'Diástole tardía', descripcion: 'La aurícula se contrae y aporta el llenado final del ventrículo. Esta contribución cobra especial importancia cuando existe obstrucción al flujo mitral.', valvula: 'Mitral abierta · Aórtica cerrada', flujo: 'La contracción auricular impulsa sangre hacia el ventrículo.' },
  { nombre: 'Contracción isovolumétrica', momento: 'Comienzo de la sístole', descripcion: 'El ventrículo comienza a contraerse. La válvula mitral se cierra; durante este breve intervalo ambas válvulas están cerradas y aumenta la presión ventricular.', valvula: 'Mitral cerrada · Aórtica cerrada', flujo: 'No hay cambio de volumen ventricular durante esta fase.' },
  { nombre: 'Eyección ventricular', momento: 'Sístole', descripcion: 'Cuando la presión ventricular supera la presión aórtica, se abre la válvula aórtica y la sangre es expulsada hacia la circulación sistémica.', valvula: 'Mitral cerrada · Aórtica abierta', flujo: 'Ventrículo izquierdo → aorta → organismo.' },
]

const estructuras = [
  { id: 'venas-cavas', nombre: 'Venas cavas', detalle: 'Las venas cavas superior e inferior devuelven a la aurícula derecha la sangre procedente de los tejidos.' },
  { id: 'auricula-derecha', nombre: 'Aurícula derecha', detalle: 'Recibe el retorno venoso sistémico y lo dirige al ventrículo derecho a través de la válvula tricúspide.' },
  { id: 'tricuspide', nombre: 'Válvula tricúspide', detalle: 'Válvula auriculoventricular derecha. Permite el paso al ventrículo derecho durante el llenado y limita el reflujo durante la sístole.' },
  { id: 'ventriculo-derecho', nombre: 'Ventrículo derecho', detalle: 'Recibe sangre de la aurícula derecha y la impulsa hacia la circulación pulmonar a través de la válvula pulmonar.' },
  { id: 'valvula-pulmonar', nombre: 'Válvula pulmonar', detalle: 'Permite la eyección del ventrículo derecho hacia el tronco pulmonar y ayuda a impedir el retorno durante la relajación.' },
  { id: 'arterias-pulmonares', nombre: 'Arterias pulmonares', detalle: 'Transportan sangre desde el ventrículo derecho hacia los pulmones para el intercambio gaseoso.' },
  { id: 'venas-pulmonares', nombre: 'Venas pulmonares', detalle: 'Transportan hacia la aurícula izquierda la sangre que ha pasado por el intercambio gaseoso pulmonar.' },
  { id: 'valvula-aortica', nombre: 'Válvula aórtica', detalle: 'Permite la salida de sangre desde el ventrículo izquierdo hacia la aorta durante la eyección y limita el retorno durante la diástole.' },
  { id: 'circulacion-sistemica', nombre: 'Circulación sistémica', detalle: 'Distribuye sangre desde el ventrículo izquierdo hacia los tejidos y devuelve la sangre venosa a la aurícula derecha.' },
  { id: 'auricula', nombre: 'Aurícula izquierda', detalle: 'Recibe sangre oxigenada procedente de los pulmones a través de las venas pulmonares. La impulsa al ventrículo izquierdo a través de la válvula mitral.' },
  { id: 'mitral', nombre: 'Válvula mitral', detalle: 'Válvula auriculoventricular izquierda, formada por dos valvas. Se abre durante la diástole para permitir el llenado ventricular y se cierra al comenzar la sístole para evitar el reflujo.' },
  { id: 'ventriculo', nombre: 'Ventrículo izquierdo', detalle: 'Cámara de pared muscular gruesa que recibe sangre desde la aurícula izquierda y la expulsa hacia la aorta durante la sístole.' },
  { id: 'aorta', nombre: 'Aorta', detalle: 'Arteria principal de la circulación sistémica. Recibe la sangre expulsada por el ventrículo izquierdo a través de la válvula aórtica.' },
  { id: 'pulmones', nombre: 'Circulación pulmonar', detalle: 'La sangre oxigenada retorna desde los pulmones a la aurícula izquierda por las venas pulmonares. Las alteraciones de la válvula mitral pueden elevar la presión auricular y repercutir sobre la circulación pulmonar.' },
]

export const RECORRIDO_SANGUINEO = [
  { nombre: 'Venas cavas', detalle: 'El retorno venoso de los tejidos llega a la aurícula derecha.' },
  { nombre: 'Aurícula derecha', detalle: 'La sangre pasa a través de la válvula tricúspide hacia el ventrículo derecho.' },
  { nombre: 'Ventrículo derecho', detalle: 'La contracción impulsa la sangre a través de la válvula pulmonar.' },
  { nombre: 'Arterias pulmonares', detalle: 'La sangre llega a los capilares pulmonares, donde ocurre el intercambio gaseoso.' },
  { nombre: 'Venas pulmonares', detalle: 'La sangre retorna a la aurícula izquierda con mayor contenido de oxígeno.' },
  { nombre: 'Aurícula izquierda', detalle: 'La sangre atraviesa la válvula mitral para llenar el ventrículo izquierdo.' },
  { nombre: 'Ventrículo izquierdo', detalle: 'La contracción impulsa la sangre a través de la válvula aórtica.' },
  { nombre: 'Aorta y tejidos', detalle: 'La sangre se distribuye por la circulación sistémica y retorna por las venas cavas.' },
]
export function obtenerFlujosFase(fase: number, modo: 'normal' | 'estenosis' | 'insuficiencia') {
  const flujoMitral = fase === 1 || fase === 2 || fase === 3
  const flujoAortico = fase === 5
  // La regurgitación mitral puede comenzar durante la contracción isovolumétrica y continuar en la eyección.
  const flujoRegurgitante = modo === 'insuficiencia' && (fase === 4 || fase === 5)
  return { flujoMitral, flujoAortico, flujoRegurgitante }
}

export default function ModeloCardiovascular() {
  const [fase, setFase] = useState(0)
  const [modo, setModo] = useState<'normal' | 'estenosis' | 'insuficiencia'>('normal')
  const [reproduciendo, setReproduciendo] = useState(false)
  const [movimientoReducido, setMovimientoReducido] = useState(false)
  const [velocidad, setVelocidad] = useState(1)
  const [mostrarEtiquetas, setMostrarEtiquetas] = useState(true)
  const [estructura, setEstructura] = useState('mitral')
  const [pasoRecorrido, setPasoRecorrido] = useState(0)

  useEffect(() => {
    const preferencia = window.matchMedia('(prefers-reduced-motion: reduce)')
    const actualizarPreferencia = () => setMovimientoReducido(preferencia.matches)
    actualizarPreferencia()
    if (typeof preferencia.addEventListener === 'function') {
      preferencia.addEventListener('change', actualizarPreferencia)
      return () => preferencia.removeEventListener('change', actualizarPreferencia)
    }
    // Compatibilidad con navegadores móviles antiguos que implementan el API legado.
    preferencia.addListener(actualizarPreferencia)
    return () => preferencia.removeListener(actualizarPreferencia)
  }, [])

  useEffect(() => {
    if (movimientoReducido) setReproduciendo(false)
  }, [movimientoReducido])

  useEffect(() => {
    if (!reproduciendo || movimientoReducido) return
    const intervalo = window.setInterval(() => setFase(actual => (actual + 1) % fases.length), 1900 / velocidad)
    return () => window.clearInterval(intervalo)
  }, [reproduciendo, velocidad, movimientoReducido])

  const actual = fases[fase]
  const { flujoMitral, flujoAortico, flujoRegurgitante } = obtenerFlujosFase(fase, modo)
  const nombreFaseActual = modo === 'insuficiencia' && fase === 4
    ? 'Contracción ventricular inicial (sin intervalo isovolumétrico efectivo)'
    : actual.nombre
  const descripcionActual = modo === 'insuficiencia' && fase === 4
    ? 'El ventrículo comienza a contraerse. Como la válvula mitral no coapta adecuadamente, parte de la sangre regresa a la aurícula izquierda desde el inicio de la sístole. Por eso, en esta variante no existe un intervalo verdaderamente isovolumétrico; la válvula aórtica permanece cerrada hasta que la presión ventricular permite la eyección.'
    : actual.descripcion
  const valvulasActuales = modo === 'insuficiencia' && fase === 4
    ? 'Mitral con cierre insuficiente · Aórtica cerrada'
    : actual.valvula
  const flujoActual = modo === 'insuficiencia' && fase === 4
    ? 'Reflujo hacia la aurícula izquierda durante la sístole (patrón holosistólico simplificado).'
    : actual.flujo
  const detalle = estructuras.find(x => x.id === estructura) ?? estructuras[1]

  return <section className="cardiac-model" aria-labelledby="cardiac-model-title">
    <div className="cardiac-model-heading">
      <div><p className="eyebrow">MODELO EDUCATIVO INTERACTIVO</p><h3 id="cardiac-model-title">Ciclo cardíaco y válvula mitral</h3></div>
      <span className="model-tag">Cardiovascular</span>
    </div>
    <p className="model-intro">Explora cómo se llena y se vacía el ventrículo izquierdo. Compara el funcionamiento normal, la estenosis y la insuficiencia mitral para observar cómo cambia el flujo.</p>

    <div className="model-mode" role="group" aria-label="Comparar condición">
      <button className={modo === 'normal' ? 'selected' : ''} onClick={() => setModo('normal')} aria-pressed={modo === 'normal'}>Funcionamiento normal</button>
      <button className={modo === 'estenosis' ? 'selected' : ''} onClick={() => setModo('estenosis')} aria-pressed={modo === 'estenosis'}>Estenosis mitral</button>
      <button className={modo === 'insuficiencia' ? 'selected' : ''} onClick={() => setModo('insuficiencia')} aria-pressed={modo === 'insuficiencia'}>Insuficiencia mitral</button>
    </div>

    <div className="heart-diagram-wrap">
      <svg className="heart-diagram" viewBox="0 0 340 250" role="img" aria-label="Esquema simplificado de aurícula izquierda, válvula mitral, ventrículo izquierdo y aorta">
        <defs>
          <marker id="cardiac-arrow" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6" fill="none" stroke="currentColor" strokeWidth="1.2" /></marker>
        </defs>
        <path d="M28 77 C5 77 7 34 42 34 L95 34" className="diagram-vessel" />
        <path d="M245 170 C280 170 292 142 292 112 L292 36" className="diagram-vessel" />
        <path d="M292 36 L292 15" className="diagram-vessel" />
        <rect x="76" y="55" width="105" height="75" rx="27" className="diagram-chamber atrium" />
        <rect x="76" y="151" width="105" height="78" rx="27" className="diagram-chamber ventricle" />
        <path d="M76 142 Q128 135 181 142" className="diagram-septum" />
        <path d={modo === 'estenosis' ? 'M112 132 L126 144 M140 132 L126 144' : 'M112 132 L126 146 M140 132 L126 146'} className={modo === 'estenosis' ? 'diagram-valve narrow' : 'diagram-valve'} />
        <path d="M181 88 C216 88 229 58 249 38" className="diagram-vessel" />
        <path d="M181 190 C214 190 226 177 246 165" className="diagram-vessel" />
        {flujoMitral && <path d="M128 116 L128 170" className={modo === 'estenosis' ? 'diagram-flow restricted' : 'diagram-flow'} markerEnd="url(#cardiac-arrow)" />}
        {flujoAortico && <path d="M181 188 C219 188 241 165 250 139" className="diagram-flow" markerEnd="url(#cardiac-arrow)" />}
        {flujoRegurgitante && <path d="M128 170 L128 116" className="diagram-flow regurgitant" markerEnd="url(#cardiac-arrow)" />}
        <path d="M250 38 L292 38" className="diagram-vessel" />
        {flujoAortico && <path d="M292 38 L292 15" className="diagram-flow" markerEnd="url(#cardiac-arrow)" />}
        {mostrarEtiquetas && <>
          <text x="128" y="86" textAnchor="middle" className="diagram-label">Aurícula</text>
          <text x="128" y="101" textAnchor="middle" className="diagram-label">izquierda</text>
          <text x="128" y="185" textAnchor="middle" className="diagram-label">Ventrículo</text>
          <text x="128" y="200" textAnchor="middle" className="diagram-label">izquierdo</text>
          <text x="292" y="10" textAnchor="middle" className="diagram-small-label">Aorta</text>
          <text x="36" y="24" textAnchor="start" className="diagram-small-label">Venas</text>
          <text x="36" y="36" textAnchor="start" className="diagram-small-label">pulmonares</text>
          <text x="198" y="120" textAnchor="start" className="diagram-small-label">Mitral</text>
        </>}
        {modo === 'estenosis' && <text x="214" y="151" className="diagram-warning-label">Paso reducido</text>}
        {modo === 'insuficiencia' && <text x="185" y="151" className="diagram-warning-label">Reflujo</text>}
      </svg>
      <div className="diagram-legend"><span><i className="legend-oxygen" /> Sangre oxigenada</span><span><i className="legend-flow" /> Dirección del flujo</span></div>
      <p className="diagram-caption">Esquema funcional simplificado; no representa proporciones anatómicas ni sustituye una imagen ecocardiográfica.</p>
    </div>

    <div className="model-controls">
      <button className="button button-secondary" onClick={() => setFase(v => (v + fases.length - 1) % fases.length)} aria-label="Fase anterior">← Anterior</button>
      <button className="button button-primary" onClick={() => setReproduciendo(v => !v)} disabled={movimientoReducido} title={movimientoReducido ? 'Desactivado por la preferencia de movimiento reducido' : undefined}>{reproduciendo ? 'Pausar' : '▶ Reproducir'}</button>
      <button className="button button-secondary" onClick={() => setFase(v => (v + 1) % fases.length)} aria-label="Fase siguiente">Siguiente →</button>
    </div>
    <div className="model-options">
      <label className="model-check"><input type="checkbox" checked={mostrarEtiquetas} onChange={e => setMostrarEtiquetas(e.target.checked)} /> Mostrar etiquetas</label>
      <label>Velocidad<select value={velocidad} onChange={e => setVelocidad(Number(e.target.value))}><option value={0.5}>Lenta</option><option value={1}>Normal</option><option value={1.5}>Rápida</option></select></label>
    </div>

    {movimientoReducido && <p className="model-motion-note" role="status">La reproducción automática está desactivada por la preferencia de movimiento reducido del dispositivo. Puedes avanzar entre fases manualmente.</p>}
    <div className="phase-progress" role="group" aria-label="Seleccionar fase del ciclo">
      {fases.map((item, i) => {
        const nombre = modo === 'insuficiencia' && i === 4
          ? 'Contracción ventricular inicial'
          : item.nombre
        return <button key={item.nombre} className={i === fase ? 'phase-dot active' : 'phase-dot'} onClick={() => { setFase(i); setReproduciendo(false) }} aria-label={'Ir a ' + nombre} aria-current={i === fase ? 'step' : undefined}><span>{i + 1}</span><small>{nombre}</small></button>
      })}
    </div>
    <article className="phase-explanation" aria-live="polite">
      <p className="eyebrow">{actual.momento} · FASE {fase + 1} DE {fases.length}</p>
      <h4>{nombreFaseActual}</h4>
      <p>{descripcionActual}</p>
      <div className="phase-facts"><div><strong>Válvulas</strong><span>{valvulasActuales}</span></div><div><strong>Movimiento de sangre</strong><span>{flujoActual}</span></div></div>
    </article>

    <div className="structure-explorer">
      <h4>Recorrido completo de la sangre</h4>
      <p>Sigue el trayecto por las cavidades derechas, los pulmones, las cavidades izquierdas y los tejidos.</p>
      <div className="blood-route" aria-label="Recorrido de la sangre">
        {RECORRIDO_SANGUINEO.map((paso, i) => <button key={paso.nombre} className={pasoRecorrido === i ? "selected" : ""} onClick={() => setPasoRecorrido(i)} aria-pressed={pasoRecorrido === i}><span>{i + 1}</span><strong>{paso.nombre}</strong></button>)}
      </div>
      <div className="route-explanation" aria-live="polite"><strong>{RECORRIDO_SANGUINEO[pasoRecorrido].nombre}</strong><p>{RECORRIDO_SANGUINEO[pasoRecorrido].detalle}</p></div>
      <div className="model-controls"><button className="button button-secondary" onClick={() => setPasoRecorrido(v => (v + RECORRIDO_SANGUINEO.length - 1) % RECORRIDO_SANGUINEO.length)}>← Anterior</button><button className="button button-secondary" onClick={() => setPasoRecorrido(v => (v + 1) % RECORRIDO_SANGUINEO.length)}>Siguiente →</button></div>
    </div>
    <div className="structure-explorer">
      <h4>Explorar estructuras</h4>
      <div className="structure-buttons">{estructuras.map(item => <button key={item.id} className={estructura === item.id ? 'selected' : ''} onClick={() => setEstructura(item.id)}>{item.nombre}</button>)}</div>
      <p><strong>{detalle.nombre}.</strong> {detalle.detalle}</p>
    </div>

    <div className={modo === 'estenosis' ? 'pathophysiology-note altered' : 'pathophysiology-note'}>
      <h4>{modo === 'normal' ? 'Qué ocurre en condiciones normales' : modo === 'estenosis' ? 'Qué cambia en la estenosis mitral' : 'Qué cambia en la insuficiencia mitral'}</h4>
      {modo === 'normal'
        ? <p>La válvula mitral se abre durante la diástole y permite el paso de sangre desde la aurícula izquierda al ventrículo izquierdo con poca resistencia. Se cierra al comenzar la contracción ventricular para impedir el reflujo.</p>
        : modo === 'estenosis'
          ? <><p>El estrechamiento del orificio mitral dificulta el llenado del ventrículo izquierdo. Para mantener el flujo, aumenta la presión en la aurícula izquierda; esa presión puede transmitirse hacia las venas y capilares pulmonares y favorecer congestión pulmonar.</p><p>La taquicardia acorta la diástole y deja menos tiempo para el llenado. En estenosis significativa, la contribución de la contracción auricular puede adquirir mayor importancia; la fibrilación auricular elimina esa contracción coordinada.</p></>
          : <><p>La válvula no logra coaptar por completo durante la sístole y parte de la sangre retorna desde el ventrículo izquierdo hacia la aurícula izquierda. Este flujo retrógrado puede aumentar el volumen que recibe la aurícula y, a través de ella, la carga de volumen del ventrículo en ciclos posteriores.</p><p>Según la magnitud y evolución de la regurgitación, pueden aumentar las presiones auriculares y aparecer repercusiones en la circulación pulmonar. El dibujo usa un patrón holosistólico simplificado; no representa todos los patrones temporales ni mecanismos de insuficiencia mitral.</p></>}
      <small>Modelo cualitativo: no calcula presiones, gradientes, áreas valvulares ni gravedad individual.</small>
    </div>

    <details className="model-references">
      <summary>Fuentes para estudiar y verificar</summary>
      <ul>
        <li><a href="https://www.ncbi.nlm.nih.gov/books/NBK459327/" target="_blank" rel="noreferrer">NCBI Bookshelf — Physiology, Cardiac Cycle</a></li>
        <li><a href="https://www.ncbi.nlm.nih.gov/books/NBK430742/" target="_blank" rel="noreferrer">NCBI Bookshelf — Mitral Stenosis</a></li>
        <li><a href="https://www.ncbi.nlm.nih.gov/books/NBK526089/" target="_blank" rel="noreferrer">NCBI Bookshelf — Physiology, Cardiac</a></li>
        <li><a href="https://www.ncbi.nlm.nih.gov/books/NBK553135/" target="_blank" rel="noreferrer">NCBI Bookshelf — Mitral Regurgitation</a></li>
        <li><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC7084193/" target="_blank" rel="noreferrer">Invasive left ventricle pressure–volume analysis: overview and practical clinical implications</a></li>
      </ul>
      <p>Contenido educativo resumido a partir de estas fuentes. El esquema y las explicaciones son una representación didáctica de NKB, no una transcripción literal ni una revisión clínica independiente.</p>
    </details>
    <p className="model-disclaimer">Recurso educativo para comprender fisiología y fisiopatología. No se utiliza para diagnosticar, estimar gravedad ni decidir tratamientos.</p>
  </section>
}
