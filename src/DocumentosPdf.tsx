import { useEffect, useRef, useState } from 'react'
import { getDocument, GlobalWorkerOptions, TextLayer, type PDFDocumentProxy } from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import 'pdfjs-dist/web/pdf_viewer.css'
import { db, type DocumentoPdf } from './db'

GlobalWorkerOptions.workerSrc = pdfWorkerUrl

export default function DocumentosPdf({ initialTarget }: { initialTarget?: { tipo: string; id: string } | null }) {
  const [documentos, setDocumentos] = useState<DocumentoPdf[]>([])
  const [articulos, setArticulos] = useState<{id:string;titulo:string}[]>([])
  const [actual, setActual] = useState<DocumentoPdf | null>(null)
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null)
  const [numPaginas, setNumPaginas] = useState(0)
  const [url, setUrl] = useState('')
  const [titulo, setTitulo] = useState('')
  const [articuloId, setArticuloId] = useState('')
  const [pagina, setPagina] = useState('1')
  const [zoom, setZoom] = useState(1)
  const [anchoDisponible, setAnchoDisponible] = useState(600)
  const [fragmentoSeleccionado, setFragmentoSeleccionado] = useState('')
  const [consultaPdf, setConsultaPdf] = useState('')
  const [coincidenciasPdf, setCoincidenciasPdf] = useState<{pagina:number;fragmento:string}[]>([])
  const [buscandoPdf, setBuscandoPdf] = useState(false)
  const [indexandoPdf, setIndexandoPdf] = useState(false)
  const [etiqueta, setEtiqueta] = useState('')
  const [textoAnotacion, setTextoAnotacion] = useState('')
  const [aviso, setAviso] = useState('')
  const areaPdfRef = useRef<HTMLDivElement>(null)
  const paginaPdfRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const capaTextoRef = useRef<HTMLDivElement>(null)

  const paginaActual = numPaginas > 0
    ? Math.min(Math.max(Number(pagina) || 1, 1), numPaginas)
    : 1

  async function cargar() {
    const [docs, arts] = await Promise.all([
      db.documentosPdf.orderBy('modificada').reverse().toArray(),
      db.articulos.toArray(),
    ])
    setDocumentos(docs)
    setArticulos(arts.sort((a, b) => a.titulo.localeCompare(b.titulo, 'es')).map(a=>({id:a.id,titulo:a.titulo})))
    if (actual) {
      const actualizado = docs.find(d=>d.id===actual.id)
      if (actualizado) setActual(actualizado)
      else setActual(null)
    }
  }

  useEffect(() => { void cargar() }, [])

  useEffect(() => {
    if (initialTarget?.tipo !== 'pdf') return
    const encontrado = documentos.find(d => d.id === initialTarget.id)
    if (encontrado && actual?.id !== encontrado.id) setActual(encontrado)
  }, [initialTarget?.tipo, initialTarget?.id, documentos, actual?.id])

  useEffect(() => {
    if (!actual) { setUrl(''); return }
    const nueva = URL.createObjectURL(new Blob([actual.contenido], { type: 'application/pdf' }))
    setUrl(nueva)
    return () => URL.revokeObjectURL(nueva)
  }, [actual?.id, actual?.modificada])

  useEffect(() => {
    if (!actual) {
      setPdfDoc(null)
      setNumPaginas(0)
      return
    }
    let activo = true
    setPdfDoc(null)
    setNumPaginas(0)
    setConsultaPdf('')
    setCoincidenciasPdf([])
    setAviso('Abriendo documento…')
    const tarea = getDocument({ data: actual.contenido.slice() })
    tarea.promise.then(documento => {
      if (!activo) return
      setPdfDoc(documento)
      setNumPaginas(documento.numPages)
      setPagina('1')
      setZoom(1)
      setAviso('')
    }).catch(() => {
      if (activo) setAviso('No se pudo abrir este PDF. Comprueba que el archivo no esté dañado.')
    })
    return () => {
      activo = false
      void tarea.destroy()
    }
  }, [actual?.id])

  useEffect(() => {
    const area = areaPdfRef.current
    if (!area || !pdfDoc) return
    const medir = () => setAnchoDisponible(Math.max(280, area.clientWidth - 16))
    medir()
    const observador = new ResizeObserver(medir)
    observador.observe(area)
    return () => observador.disconnect()
  }, [pdfDoc])

  useEffect(() => {
    if (!pdfDoc) return
    let cancelado = false
    const documentoActual = pdfDoc
    if (!documentoActual) return
    let tareaRender: { cancel: () => void; promise: Promise<void> } | undefined
    let capaPdf: TextLayer | undefined
    setFragmentoSeleccionado('')

    async function renderizar() {
      try {
        const paginaPdf = await documentoActual.getPage(paginaActual)
        if (cancelado) return
        const vistaBase = paginaPdf.getViewport({ scale: 1 })
        const escala = Math.min(2.5, Math.max(0.45, (anchoDisponible / vistaBase.width) * zoom))
        const viewport = paginaPdf.getViewport({ scale: escala })
        const canvas = canvasRef.current
        const contenedor = paginaPdfRef.current
        const capa = capaTextoRef.current
        const contexto = canvas?.getContext('2d')
        if (!canvas || !contenedor || !capa || !contexto) return

        const escalaSalida = Math.min(window.devicePixelRatio || 1, 2)
        canvas.width = Math.ceil(viewport.width * escalaSalida)
        canvas.height = Math.ceil(viewport.height * escalaSalida)
        canvas.style.width = viewport.width + 'px'
        canvas.style.height = viewport.height + 'px'
        contenedor.style.width = viewport.width + 'px'
        contenedor.style.height = viewport.height + 'px'
        capa.style.width = viewport.width + 'px'
        capa.style.height = viewport.height + 'px'
        capa.style.setProperty('--scale-factor', String(escala))

        tareaRender = paginaPdf.render({
          canvas,
          canvasContext: contexto,
          viewport,
          transform: escalaSalida === 1 ? undefined : [escalaSalida, 0, 0, escalaSalida, 0, 0],
        })
        await tareaRender.promise
        if (cancelado) return
        const contenidoTexto = await paginaPdf.getTextContent()
        if (cancelado) return
        capa.replaceChildren()
        capaPdf = new TextLayer({
          textContentSource: contenidoTexto,
          container: capa,
          viewport,
        })
        await capaPdf.render()
      } catch {
        if (!cancelado) setAviso('No se pudo representar esta página. Prueba reducir el zoom o volver a abrir el documento.')
      }
    }

    void renderizar()
    return () => {
      cancelado = true
      tareaRender?.cancel()
      capaPdf?.cancel()
    }
  }, [pdfDoc, paginaActual, anchoDisponible, zoom])

  async function importar(archivo?: File) {
    if (!archivo) return
    const firma = await archivo.slice(0,5).text()
    if (archivo.type !== 'application/pdf' && !archivo.name.toLowerCase().endsWith('.pdf')) {
      setAviso('Selecciona un archivo PDF.')
      return
    }
    if (!firma.startsWith('%PDF-')) {
      setAviso('El archivo no parece ser un PDF válido.')
      return
    }
    if (archivo.size > 40 * 1024 * 1024) {
      setAviso('El límite inicial es de 40 MB por documento para cuidar el almacenamiento del teléfono.')
      return
    }
    const ahora = new Date().toISOString()
    const nombre = archivo.name.replace(/\.pdf$/i,'')
    const documento: DocumentoPdf = {
      id: crypto.randomUUID(), titulo: titulo.trim() || nombre,
      nombreArchivo: archivo.name, mime:'application/pdf', tamano:archivo.size,
      contenido:new Uint8Array(await archivo.arrayBuffer()), articuloId:articuloId || undefined,
      marcadores:[], anotaciones:[], creada:ahora, modificada:ahora,
    }
    try {
      await db.documentosPdf.add(documento)
      setTitulo(''); setArticuloId('')
      setAviso('PDF guardado localmente. Estará disponible sin conexión en este dispositivo.')
      await cargar()
      setActual(documento)
    } catch {
      setAviso('No se pudo guardar el PDF. Puede faltar espacio disponible en el dispositivo.')
    }
  }

  async function actualizar(documento: DocumentoPdf) {
    const actualizado = {...documento, modificada:new Date().toISOString()}
    await db.documentosPdf.put(actualizado)
    setActual(actualizado)
    await cargar()
  }

  async function agregarMarcador() {
    if (!actual || !etiqueta.trim()) {
      setAviso('Escribe un nombre para el marcador.')
      return
    }
    await actualizar({...actual, marcadores:[...actual.marcadores,{id:crypto.randomUUID(),pagina:paginaActual,etiqueta:etiqueta.trim(),creada:new Date().toISOString()}]})
    setEtiqueta('')
    setAviso('Marcador guardado en la página actual.')
  }

  async function agregarAnotacion() {
    const fragmento = fragmentoSeleccionado.trim()
    if (!actual || (!textoAnotacion.trim() && !fragmento)) {
      setAviso('Escribe una nota o selecciona un fragmento del documento.')
      return
    }
    const ahora = new Date().toISOString()
    await actualizar({...actual, anotaciones:[...actual.anotaciones,{
      id:crypto.randomUUID(),pagina:paginaActual,
      texto:textoAnotacion.trim() || 'Anotación sobre fragmento seleccionado',
      fragmento:fragmento || undefined,creada:ahora,modificada:ahora,
    }]})
    setTextoAnotacion('')
    setFragmentoSeleccionado('')
    setAviso('Anotación y fragmento guardados.')
  }



  async function indexarTextoPdf() {
    if (!actual || !pdfDoc) return
    setIndexandoPdf(true)
    setAviso('Preparando texto para el buscador global…')
    const partes: string[] = []
    const maxCaracteres = 2_000_000
    let total = 0
    let limitado = false
    try {
      for (let numero = 1; numero <= numPaginas; numero++) {
        const paginaPdf = await pdfDoc.getPage(numero)
        const contenido = await paginaPdf.getTextContent()
        const texto = contenido.items.map(item => 'str' in item ? item.str : '').join(' ').trim()
        if (texto) {
          const restante = maxCaracteres - total
          partes.push(texto.slice(0, restante))
          total += Math.min(texto.length, restante)
          if (total >= maxCaracteres) { limitado = true; break }
        }
        if (numero % 20 === 0) setAviso(`Indexando página ${numero} de ${numPaginas}…`)
      }
      const textoExtraido = partes.join('\n\n').trim()
      const actualizado = {...actual, textoExtraido: textoExtraido || undefined, modificada:new Date().toISOString()}
      await db.documentosPdf.put(actualizado)
      setActual(actualizado)
      await cargar()
      setAviso(textoExtraido
        ? `Índice de búsqueda guardado: ${total.toLocaleString('es-CL')} caracteres${limitado?' (límite de 2 millones alcanzado)':''}. Ya puedes encontrar el contenido desde el buscador global.`
        : 'No se pudo extraer texto. Si el PDF es una imagen escaneada, necesitará OCR.')
    } catch {
      setAviso('No se pudo preparar el índice de texto de este PDF.')
    } finally {
      setIndexandoPdf(false)
    }
  }

  async function buscarEnPdf() {
    if (!pdfDoc || !consultaPdf.trim()) {
      setAviso('Escribe una palabra o frase para buscar en el PDF.')
      return
    }
    setBuscandoPdf(true)
    setCoincidenciasPdf([])
    setAviso('Buscando texto en el documento…')
    const consulta = consultaPdf.trim().toLocaleLowerCase('es')
    const encontradas: {pagina:number;fragmento:string}[] = []
    try {
      for (let numero = 1; numero <= numPaginas; numero++) {
        const paginaPdf = await pdfDoc.getPage(numero)
        const contenido = await paginaPdf.getTextContent()
        const texto = contenido.items.map(item => 'str' in item ? item.str : '').join(' ')
        const indice = texto.toLocaleLowerCase('es').indexOf(consulta)
        if (indice >= 0) {
          encontradas.push({
            pagina: numero,
            fragmento: texto.slice(Math.max(0, indice - 90), Math.min(texto.length, indice + consulta.length + 140)).trim(),
          })
        }
        if (numero % 20 === 0) setAviso(`Revisando página ${numero} de ${numPaginas}…`)
      }
      setCoincidenciasPdf(encontradas)
      setAviso(encontradas.length
        ? `Se encontraron coincidencias en ${encontradas.length} páginas.`
        : 'No se encontró esa frase en el texto extraíble. Si es un PDF escaneado, necesitará OCR.')
    } catch {
      setAviso('No se pudo buscar en este documento.')
    } finally {
      setBuscandoPdf(false)
    }
  }

  function capturarSeleccion() {
    const seleccion = window.getSelection()?.toString().trim() ?? ''
    if (seleccion) setFragmentoSeleccionado(seleccion)
  }

  function insertarFragmento() {
    if (!fragmentoSeleccionado) return
    setTextoAnotacion(actual => actual ? actual + '\n\n' + fragmentoSeleccionado : fragmentoSeleccionado)
  }

  async function eliminar(documento: DocumentoPdf) {
    if (!window.confirm('¿Eliminar este PDF y sus marcadores y anotaciones de este dispositivo?')) return
    await db.documentosPdf.delete(documento.id)
    if (actual?.id===documento.id) setActual(null)
    setAviso('PDF eliminado del almacenamiento local.')
    await cargar()
  }

  const bytes = (n:number) => n < 1024*1024 ? (n/1024).toFixed(0)+' KB' : (n/1024/1024).toFixed(1)+' MB'

  return <section className="pdf-library">
    <div className="page-intro">
      <p className="eyebrow">DOCUMENTOS LOCALES</p>
      <h2>Biblioteca de PDF</h2>
      <p>Guarda documentos que tengas derecho a utilizar. Los archivos permanecen en este dispositivo y no se envían a servicios externos.</p>
    </div>
    <div className="pdf-import-card">
      <h3>Agregar un PDF</h3>
      <label>Nombre para mostrar<input value={titulo} onChange={e=>setTitulo(e.target.value)} placeholder="Opcional: título del documento" /></label>
      <label>Vincular a un artículo (opcional)<select value={articuloId} onChange={e=>setArticuloId(e.target.value)}>
        <option value="">Sin artículo vinculado</option>{articulos.map(a=><option key={a.id} value={a.id}>{a.titulo}</option>)}
      </select></label>
      <label>Seleccionar archivo PDF<input type="file" accept="application/pdf,.pdf" onChange={e=>{void importar(e.target.files?.[0]);e.target.value=''}} /></label>
      <small>Máximo 40 MB por archivo. El espacio disponible depende del almacenamiento del teléfono.</small>
    </div>
    <p role="status">{aviso}</p>
    <div className="pdf-list">
      <h3>Mis documentos ({documentos.length})</h3>
      {documentos.length===0 && <p className="muted">Todavía no has guardado documentos PDF.</p>}
      {documentos.map(d=><article className={actual?.id===d.id?'pdf-entry selected':'pdf-entry'} key={d.id}>
        <button className="pdf-entry-open" onClick={()=>setActual(d)}><strong>{d.titulo}</strong><small>{bytes(d.tamano)} · {d.marcadores.length} marcadores · {d.anotaciones.length} anotaciones</small></button>
        <button className="button button-secondary" onClick={()=>void eliminar(d)}>Eliminar</button>
      </article>)}
    </div>
    {actual && <section className="pdf-reader">
      <div className="detail-head"><div><p className="eyebrow">LECTOR PDF LOCAL</p><h3>{actual.titulo}</h3><small>{actual.nombreArchivo}</small></div><button className="button button-secondary" onClick={()=>setActual(null)}>Cerrar</button></div>
      <div className="pdf-reader-actions"><a href={url} download={actual.nombreArchivo}>Guardar una copia</a><span>Lectura sin conexión · selección de texto</span></div>
      {pdfDoc && <div className="pdf-search-panel">        <button className="button button-secondary" disabled={indexandoPdf} onClick={()=>void indexarTextoPdf()}>{indexandoPdf?'Indexando…':actual.textoExtraido?'Actualizar índice para buscador global':'Indexar para buscador global'}</button>
        {actual.textoExtraido&&<small>Este PDF ya está disponible en las búsquedas globales por contenido.</small>}

        <label>Buscar en el texto del PDF
          <input value={consultaPdf} onChange={e=>setConsultaPdf(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')void buscarEnPdf()}} placeholder="Palabra o frase exacta" />
        </label>
        <button className="button button-secondary" disabled={buscandoPdf||!consultaPdf.trim()} onClick={()=>void buscarEnPdf()}>{buscandoPdf?'Buscando…':'Buscar en el documento'}</button>
        {coincidenciasPdf.length>0&&<div className="pdf-search-results">
          <strong>{coincidenciasPdf.length} páginas con coincidencias</strong>
          {coincidenciasPdf.map(c=><button key={c.pagina} className="pdf-navigation-link" onClick={()=>setPagina(String(c.pagina))}>Pág. {c.pagina} · {c.fragmento}</button>)}
        </div>}
      </div>}
      {pdfDoc && <div className="pdf-page-toolbar">
        <button className="button button-secondary" disabled={paginaActual<=1} onClick={()=>setPagina(String(paginaActual-1))}>Anterior</button>
        <label>Página <input type="number" min="1" max={numPaginas} value={pagina} onChange={e=>setPagina(e.target.value)} onBlur={()=>setPagina(String(paginaActual))} /></label>
        <span>de {numPaginas}</span>
        <button className="button button-secondary" disabled={paginaActual>=numPaginas} onClick={()=>setPagina(String(paginaActual+1))}>Siguiente</button>
        <button className="button button-secondary" disabled={zoom<=0.7} onClick={()=>setZoom(v=>Math.max(0.7,Math.round((v-0.1)*10)/10))}>−</button>
        <span>{Math.round(zoom*100)}%</span>
        <button className="button button-secondary" disabled={zoom>=2.5} onClick={()=>setZoom(v=>Math.min(2.5,Math.round((v+0.1)*10)/10))}>+</button>
      </div>}
      {pdfDoc && <div className="pdf-page-area" ref={areaPdfRef}>
        <div className="pdf-page-container" ref={paginaPdfRef} onMouseUp={capturarSeleccion} onTouchEnd={capturarSeleccion}>
          <canvas ref={canvasRef} className="pdf-page-canvas" />
          <div ref={capaTextoRef} className="textLayer pdf-text-layer" />
        </div>
      </div>}
      <p className="pdf-help">Selecciona texto con el dedo o el ratón y guárdalo como fragmento de una anotación. Los PDF escaneados pueden necesitar OCR, que todavía no está integrado.</p>
      <div className="pdf-annotation-panel">
        <h4>Marcadores y anotaciones</h4>
        <p className="muted">Página actual: {paginaActual}</p>
        <label>Nombre del marcador<input value={etiqueta} onChange={e=>setEtiqueta(e.target.value)} placeholder="Ej. Fisiopatología" /></label>
        <button className="button button-secondary" onClick={()=>void agregarMarcador()}>Guardar marcador en esta página</button>
        {fragmentoSeleccionado && <div className="pdf-selected-fragment">
          <strong>Fragmento seleccionado</strong>
          <p>{fragmentoSeleccionado}</p>
          <button className="button button-secondary" onClick={insertarFragmento}>Insertar en mi anotación</button>
        </div>}
        <label>Mi anotación<textarea rows={3} value={textoAnotacion} onChange={e=>setTextoAnotacion(e.target.value)} placeholder="Escribe una nota sobre esta página o el fragmento seleccionado" /></label>
        <button className="button button-secondary" onClick={()=>void agregarAnotacion()}>Guardar anotación</button>
        {actual.marcadores.length>0 && <div><strong>Marcadores</strong>{actual.marcadores.map(m=><p key={m.id}><button className="pdf-navigation-link" onClick={()=>setPagina(String(m.pagina))}>Pág. {m.pagina} · {m.etiqueta}</button></p>)}</div>}
        {actual.anotaciones.length>0 && <div><strong>Mis anotaciones</strong>{actual.anotaciones.map(a=><article className="pdf-saved-annotation" key={a.id}>
          <button className="pdf-navigation-link" onClick={()=>setPagina(String(a.pagina))}>Página {a.pagina}</button>
          <p>{a.texto}</p>
          {a.fragmento&&<blockquote>{a.fragmento}</blockquote>}
        </article>)}</div>}
      </div>
    </section>}
    <p className="pdf-privacy-note">Los PDF se guardan localmente y quedan protegidos por el cifrado de la biblioteca. La copia ZIP habitual no los incluye; desde Copias de seguridad podrás seleccionar documentos para incluirlos en una copia ampliada.</p>
  </section>
}
