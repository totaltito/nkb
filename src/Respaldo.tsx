import { useEffect, useState } from 'react'
import { ErrorCopia, exportar, leerCopia, planificar, restaurar } from './respaldo'
import {
  abrirVentanaImpresion, descargarZipMarkdown, htmlImpresion,
  leerBibliotecaExportable, mostrarImpresion,
} from './exportacion'
import { campo } from './estilos'
import { db, type DocumentoPdf } from './db'
import CampoConVisibilidad from './CampoConVisibilidad'

type ItemPlan = { id: string; titulo?: string; texto?: string; contenido?: string }
type PlanRegistros = {
  nuevas: ItemPlan[]
  cambian: { copia: ItemPlan; telefono: ItemPlan }[]
  iguales: number
  soloTelefono: ItemPlan[]
}

type Vista = {
  copia: Awaited<ReturnType<typeof leerCopia>>
  plan: Awaited<ReturnType<typeof planificar>>
}

export default function Respaldo({ alRestaurar }: { alRestaurar: () => void }) {
  const [aviso, setAviso] = useState('')
  const [vista, setVista] = useState<Vista | null>(null)
  const [foto, setFoto] = useState('')
  const [guardada, setGuardada] = useState(false)
  const [documentosPdf, setDocumentosPdf] = useState<DocumentoPdf[]>([])
  const [seleccionados, setSeleccionados] = useState<string[]>([])
  const [proteger, setProteger] = useState(true)
  const [claveExportacion, setClaveExportacion] = useState('')
  const [confirmacionClave, setConfirmacionClave] = useState('')
  const [claveImportacion, setClaveImportacion] = useState('')

  useEffect(() => { void db.documentosPdf.toArray().then(docs => setDocumentosPdf(docs.sort((a, b) => a.titulo.localeCompare(b.titulo, 'es')))).catch(() => setDocumentosPdf([])) }, [])

  function limpiar() {
    setVista(null)
    setFoto('')
    setGuardada(false)
  }

  async function alExportar(documentosIds: string[] = []) {
    if (proteger && claveExportacion.length < 8) { setAviso('La contraseña debe tener al menos 8 caracteres.'); return }
    if (proteger && claveExportacion !== confirmacionClave) { setAviso('Las contraseñas no coinciden.'); return }
    try {
      const r = await exportar(documentosIds, proteger ? claveExportacion : undefined)
      setClaveExportacion(''); setConfirmacionClave('')
      setFoto(r.foto)
      setGuardada(false)
      setAviso(`Copia con ${r.conteos.documentosPdf ?? 0} PDF, ${r.conteos.bitacora ?? 0} registros de bitácora, ${r.conteos.objetivos ?? 0} objetivos, ${r.conteos.casos} casos, ${r.conteos.preguntas} preguntas, ${r.conteos.fichas} fichas, ${r.conteos.articulos} artículos y ${r.conteos.papelera} versiones en Papelera: ${r.nombre}`)
    } catch {
      setAviso('No se pudo crear la copia.')
    }
  }

  async function exportarMarkdown() {
    try {
      const todo = await leerBibliotecaExportable()
      descargarZipMarkdown(todo)
      setAviso(`Documentos Markdown preparados: ${todo.fichas.length} fichas y ${todo.articulos.length} artículos. El ZIP contiene archivos separados.`)
    } catch {
      setAviso('No se pudieron preparar los documentos Markdown.')
    }
  }

  function exportarPdf() {
    const ventana = abrirVentanaImpresion()
    if (!ventana) {
      setAviso('Chrome bloqueó la ventana. Permite las ventanas emergentes para NKB e inténtalo otra vez.')
      return
    }
    setAviso('Preparando el documento para imprimir o guardar como PDF…')
    void leerBibliotecaExportable().then((todo) => {
      mostrarImpresion(ventana, htmlImpresion(todo))
      setAviso('Documento abierto. En la impresión de Chrome, elige «Guardar como PDF».')
    }).catch(() => {
      ventana.close()
      setAviso('No se pudo preparar el documento PDF.')
    })
  }

  async function alElegir(archivo?: File) {
    if (!archivo) return
    limpiar()
    try {
      const copia = await leerCopia(archivo, claveImportacion || undefined)
      setVista({ copia, plan: await planificar(copia) })
      setClaveImportacion('')
      setAviso('Copia verificada. Todavía no se ha modificado nada.')
    } catch (e) {
      const motivo = e instanceof ErrorCopia ? e.message : 'No es una copia válida de NKB.'
      setAviso(`${motivo} No se modificó nada.`)
    }
  }

  async function alRestaurarCopia() {
    if (!vista) return
    try {
      const resultado = await restaurar(vista.copia, foto)
      limpiar()
      setAviso(`Combinación completada. Bitácora nueva: ${resultado.bitacoraNuevas} (versiones alternativas: ${resultado.bitacoraEnConflicto}); casos nuevos: ${resultado.casosNuevos}; casos en conflicto conservados: ${resultado.casosEnConflicto}; preguntas nuevas: ${resultado.preguntasNuevas} (versiones alternativas: ${resultado.preguntasEnConflicto}); objetivos nuevos: ${resultado.objetivosNuevos} (versiones alternativas: ${resultado.objetivosEnConflicto}); PDF nuevos: ${resultado.documentosPdfNuevos} (versiones alternativas: ${resultado.documentosPdfEnConflicto}); fichas nuevas: ${resultado.fichasNuevas}; conflictos de fichas: ${resultado.fichasEnConflicto}; artículos nuevos: ${resultado.articulosNuevos}; conflictos de artículos: ${resultado.articulosEnConflicto}; versiones guardadas en Papelera: ${resultado.versionesGuardadas}. Las versiones principales del teléfono se conservaron.`)
      alRestaurar()
    } catch (e) {
      const motivo = e instanceof ErrorCopia ? e.message : 'No se pudo restaurar.'
      limpiar()
      setAviso(`${motivo} No se modificó nada.`)
    }
  }

  const grupos: [string, PlanRegistros | null][] = vista
    ? [
      ['Casos de estudio', vista.plan.casos as PlanRegistros],
      ['Objetivos de aprendizaje', vista.plan.objetivos as PlanRegistros],
      ['Documentos PDF', vista.plan.documentosPdf as PlanRegistros],
      ['Bitácora de estudio', vista.plan.bitacora as PlanRegistros],
      ['Preguntas', vista.plan.preguntas as PlanRegistros],
      ['Fichas', vista.plan.fichas as PlanRegistros],
      ['Artículos', vista.plan.articulos as PlanRegistros | null],
    ]
    : []

  return (
    <section>
      <h2>Copia de seguridad</h2>
      <p>Este ZIP es el respaldo principal: permite recuperar la biblioteca dentro de NKB. La opción habitual excluye PDF; puedes elegir algunos en una copia ampliada.</p>
      <label className="backup-protect-toggle"><input type="checkbox" checked={proteger} onChange={e=>setProteger(e.target.checked)} /> Proteger las copias nuevas con contraseña</label>
      {proteger && <div className="backup-password-fields">
        <label>Contraseña (mínimo 8 caracteres)<CampoConVisibilidad autoComplete="new-password" value={claveExportacion} onChange={setClaveExportacion} /></label>
        <label>Repetir contraseña<CampoConVisibilidad autoComplete="new-password" value={confirmacionClave} onChange={setConfirmacionClave} /></label>
        <p>La contraseña no se guarda en NKB. Si la pierdes, no será posible recuperar la copia. La contraseña del respaldo es independiente de la contraseña maestra de NKB. El archivo ZIP se cifra antes de guardarse.</p>
      </div>}
      <button style={campo} onClick={() => void alExportar()}>{proteger ? 'Exportar copia protegida' : 'Exportar biblioteca (ZIP habitual, sin PDF)'}</button>
      {documentosPdf.length > 0 && <div className="backup-pdf-select"><h3>Incluir documentos PDF en una copia ampliada</h3><p>Selecciona los documentos que quieres incluir. Los PDF pueden aumentar bastante el tamaño del ZIP.</p>
        <label><input type="checkbox" checked={seleccionados.length===documentosPdf.length} onChange={e=>setSeleccionados(e.target.checked?documentosPdf.map(d=>d.id):[])} /> Seleccionar todos</label>
        {documentosPdf.map(d=><label key={d.id}><input type="checkbox" checked={seleccionados.includes(d.id)} onChange={e=>setSeleccionados(v=>e.target.checked?[...v,d.id]:v.filter(id=>id!==d.id))} /> {d.titulo} · {(d.tamano/1024/1024).toFixed(1)} MB</label>)}
        <button style={campo} disabled={seleccionados.length===0} onClick={()=>void alExportar(seleccionados)}>Exportar copia con {seleccionados.length} PDF seleccionados</button>
      </div>}
      <label>Contraseña de la copia (solo si está protegida)<input type="password" autoComplete="current-password" value={claveImportacion} onChange={e=>setClaveImportacion(e.target.value)} /></label>
      <label>
        Restaurar desde una copia ZIP o protegida
        <input style={campo} type="file" accept=".zip,.enc,.nkb.enc"
          onChange={(e) => { alElegir(e.target.files?.[0]); e.target.value = '' }} />
      </label>

      <h2>Documentos para consultar y conservar</h2>
      <p>Estas copias no reemplazan el ZIP de recuperación. Se generan en el teléfono y no necesitan Internet. Los PDF y Markdown exportados por separado no están cifrados automáticamente; guárdalos en una ubicación protegida.</p>
      <button style={campo} onClick={exportarPdf}>Preparar PDF de toda la biblioteca</button>
      <button style={campo} onClick={exportarMarkdown}>Exportar biblioteca en Markdown (ZIP con archivos separados)</button>
      <p role="status">{aviso}</p>

      {vista && (
        <div>
          <h3>Vista previa</h3>
          <p>Copia del {new Date(vista.copia.fecha).toLocaleString('es-CL')}</p>
          {grupos.map(([nombre, plan]) => (
            <div key={nombre}>
              <h4>{nombre}</h4>
              {!plan ? <p>Esta copia no contiene este tipo de información: no se tocará.</p> : (
                <>
                  <p>
                    Nuevos: {plan.nuevas.length} · Cambian: {plan.cambian.length} ·
                    Iguales: {plan.iguales} · Solo en el teléfono: {plan.soloTelefono.length}
                  </p>
                  {plan.cambian.map(({ copia, telefono }) => (
                    <p key={copia.id}>
                      «{copia.titulo ?? copia.texto ?? copia.contenido?.slice(0,100) ?? copia.id}»: hay dos versiones. La del teléfono se conservará como principal y la de la copia se guardará como alternativa o en Papelera, según el tipo de registro.
                    </p>
                  ))}
                </>
              )}
            </div>
          ))}

          <button style={campo} onClick={() => void alExportar()}>Guardar copia actual</button>
          {foto && (
            <label style={campo}>
              <input type="checkbox" checked={guardada}
                onChange={(e) => setGuardada(e.target.checked)} />
              {' '}Vi la copia nueva en Descargas
            </label>
          )}
          <p>La combinación nunca borrará ni sobrescribirá registros del teléfono. Las versiones en conflicto se guardarán en Papelera para recuperarlas posteriormente.</p>
          <button style={campo} disabled={!foto || !guardada} onClick={alRestaurarCopia}>
            Combinar sin borrar
          </button>
          <button style={campo} onClick={() => { limpiar(); setAviso('Restauración cancelada.') }}>
            Cancelar
          </button>
        </div>
      )}
    </section>
  )
}
