import { useState } from 'react'
import { db } from './db'
import { comparar, ErrorCopia, exportar, leerCopia, restaurar } from './respaldo'

type Vista = Awaited<ReturnType<typeof leerCopia>> & { plan: ReturnType<typeof comparar> }
const boton = { display: 'block', width: '100%', font: 'inherit', padding: 12, marginBottom: 12 }

export default function Respaldo({ alRestaurar }: { alRestaurar?: () => void }) {
  const [aviso, setAviso] = useState('')
  const [vista, setVista] = useState<Vista | null>(null)
  const [foto, setFoto] = useState('')
  const [guardada, setGuardada] = useState(false)
  const [reemplazar, setReemplazar] = useState(false)

  function limpiar() {
    setVista(null)
    setFoto('')
    setGuardada(false)
    setReemplazar(false)
  }

  async function alExportar() {
    try {
      const r = await exportar()
      setFoto(r.foto)
      setGuardada(false)
      setAviso(`Copia creada con ${r.total} fichas: ${r.nombre}. Revisa en Descargas.`)
    } catch {
      setAviso('No se pudo crear la copia.')
    }
  }

  async function alElegir(archivo?: File) {
    if (!archivo) return
    limpiar()
    try {
      const copia = await leerCopia(archivo)
      setVista({ ...copia, plan: comparar(await db.fichas.toArray(), copia.fichas) })
      setAviso('Copia verificada. Todavía no se ha modificado nada.')
    } catch (e) {
      const motivo = e instanceof ErrorCopia ? e.message : 'No es una copia válida de NKB.'
      setAviso(`${motivo} No se modificó nada.`)
    }
  }

  async function alRestaurarCopia() {
    if (!vista) return
    try {
      await restaurar(vista.fichas, foto, reemplazar)
      limpiar()
      setAviso('Restauración completada.')
      alRestaurar?.()
    } catch (e) {
      const motivo = e instanceof ErrorCopia ? e.message : 'No se pudo restaurar.'
      limpiar()
      setAviso(`${motivo} No se modificó nada.`)
    }
  }

  return (
    <section>
      <h2>Copia de seguridad</h2>
      <button style={boton} onClick={alExportar}>Exportar biblioteca</button>

      <label>
        Restaurar desde un ZIP
        <input style={boton} type="file" accept=".zip"
          onChange={(e) => { alElegir(e.target.files?.[0]); e.target.value = '' }} />
      </label>

      <p role="status">{aviso}</p>

      {vista && (
        <div>
          <h3>Vista previa</h3>
          <p>Copia del {new Date(vista.fecha).toLocaleString('es-CL')}</p>
          <ul>
            <li>Nuevas: {vista.plan.nuevas.length}</li>
            <li>Cambian: {vista.plan.cambian.length}</li>
            <li>Iguales: {vista.plan.iguales}</li>
            <li>Solo en el teléfono: {vista.plan.soloTelefono.length}</li>
          </ul>
          {vista.plan.cambian.map(({ copia, telefono }) => (
            <p key={copia.id}>
              «{telefono.titulo}» se sustituirá por la versión de la copia.
              {telefono.modificada > copia.modificada && ' La del teléfono es más reciente.'}
            </p>
          ))}

          <p><strong>Paso 1:</strong> guarda el estado actual.</p>
          <button style={boton} onClick={alExportar}>Guardar copia actual</button>

          {foto && (
            <label style={{ display: 'block', marginBottom: 12 }}>
              <input type="checkbox" checked={guardada}
                onChange={(e) => setGuardada(e.target.checked)} />
              {' '}Vi la copia nueva en Descargas
            </label>
          )}

          <label style={{ display: 'block', marginBottom: 12 }}>
            <input type="checkbox" checked={reemplazar}
              onChange={(e) => setReemplazar(e.target.checked)} />
            {' '}Reemplazar todo (borra las {vista.plan.soloTelefono.length} que solo están en el teléfono)
          </label>

          <button style={boton} disabled={!foto || !guardada} onClick={alRestaurarCopia}>
            {reemplazar ? 'Reemplazar todo' : 'Combinar sin borrar'}
          </button>
          <button style={boton} onClick={() => { limpiar(); setAviso('Restauración cancelada.') }}>
            Cancelar
          </button>
        </div>
      )}
    </section>
  )
}
