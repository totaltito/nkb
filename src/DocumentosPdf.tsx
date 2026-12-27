import { useEffect, useState } from 'react'
import { db, type DocumentoPdf } from './db'

export default function DocumentosPdf() {
  const [documentos, setDocumentos] = useState<DocumentoPdf[]>([])
  const [articulos, setArticulos] = useState<{id:string;titulo:string}[]>([])
  const [actual, setActual] = useState<DocumentoPdf | null>(null)
  const [url, setUrl] = useState('')
  const [titulo, setTitulo] = useState('')
  const [articuloId, setArticuloId] = useState('')
  const [pagina, setPagina] = useState('1')
  const [etiqueta, setEtiqueta] = useState('')
  const [textoAnotacion, setTextoAnotacion] = useState('')
  const [aviso, setAviso] = useState('')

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
    if (!actual) { setUrl(''); return }
    const nueva = URL.createObjectURL(new Blob([actual.contenido], { type: 'application/pdf' }))
    setUrl(nueva)
    return () => URL.revokeObjectURL(nueva)
  }, [actual?.id, actual?.modificada])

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
    if (!actual || !Number.isInteger(Number(pagina)) || Number(pagina)<1 || !etiqueta.trim()) {
      setAviso('Indica una página válida y un nombre para el marcador.')
      return
    }
    await actualizar({...actual, marcadores:[...actual.marcadores,{id:crypto.randomUUID(),pagina:Number(pagina),etiqueta:etiqueta.trim(),creada:new Date().toISOString()}]})
    setEtiqueta(''); setAviso('Marcador guardado.')
  }

  async function agregarAnotacion() {
    if (!actual || !Number.isInteger(Number(pagina)) || Number(pagina)<1 || !textoAnotacion.trim()) {
      setAviso('Indica una página válida y escribe tu anotación.')
      return
    }
    const ahora = new Date().toISOString()
    await actualizar({...actual, anotaciones:[...actual.anotaciones,{id:crypto.randomUUID(),pagina:Number(pagina),texto:textoAnotacion.trim(),creada:ahora,modificada:ahora}]})
    setTextoAnotacion(''); setAviso('Anotación guardada.')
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
    {actual && url && <section className="pdf-reader">
      <div className="detail-head"><div><p className="eyebrow">LECTOR LOCAL</p><h3>{actual.titulo}</h3><small>{actual.nombreArchivo}</small></div><button className="button button-secondary" onClick={()=>setActual(null)}>Cerrar</button></div>
      <div className="pdf-reader-actions"><a href={url} target="_blank" rel="noreferrer">Abrir en visor del navegador</a><a href={url} download={actual.nombreArchivo}>Guardar una copia</a></div>
      <iframe className="pdf-frame" src={url} title={'Lectura de '+actual.titulo} />
      <p className="pdf-help">La búsqueda de texto depende de las funciones del visor PDF de Chrome. Los documentos escaneados pueden necesitar OCR, que todavía no está integrado.</p>
      <div className="pdf-annotation-panel">
        <h4>Marcadores y anotaciones</h4>
        <label>Página<input type="number" min="1" step="1" value={pagina} onChange={e=>setPagina(e.target.value)} /></label>
        <label>Nombre del marcador<input value={etiqueta} onChange={e=>setEtiqueta(e.target.value)} placeholder="Ej. Fisiopatología" /></label>
        <button className="button button-secondary" onClick={()=>void agregarMarcador()}>Guardar marcador</button>
        <label>Mi anotación<textarea rows={3} value={textoAnotacion} onChange={e=>setTextoAnotacion(e.target.value)} placeholder="Escribe una nota relacionada con esta página" /></label>
        <button className="button button-secondary" onClick={()=>void agregarAnotacion()}>Guardar anotación</button>
        {actual.marcadores.length>0 && <div><strong>Marcadores</strong>{actual.marcadores.map(m=><p key={m.id}>Pág. {m.pagina} · {m.etiqueta}</p>)}</div>}
        {actual.anotaciones.length>0 && <div><strong>Mis anotaciones</strong>{actual.anotaciones.map(a=><p key={a.id}>Pág. {a.pagina} · {a.texto}</p>)}</div>}
      </div>
    </section>}
    <p className="pdf-privacy-note">Los PDF se guardan localmente. La copia ZIP habitual no los incluye; desde Copias de seguridad podrás seleccionar documentos para incluirlos en una copia ampliada.</p>
  </section>
}
