import { useState } from 'react'
import { ErrorCopia, exportar, leerCopia, planificar, restaurar } from './respaldo'
import { campo } from './estilos'

type Vista = {
  copia: Awaited<ReturnType<typeof leerCopia>>
  plan: Awaited<ReturnType<typeof planificar>>
}

export default function Respaldo({ alRestaurar }: { alRestaurar: () => void }) {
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
      setAviso(`Copia con ${r.conteos.fichas} fichas y ${r.conteos.articulos} artículos: ${r.nombre}`)
    } catch {
      setAviso('No se pudo crear la copia.')
    }
  }

  async function alElegir(archivo?: File) {
    if (!archivo) return
    limpiar()
    try {
      const copia = await leerCopia(archivo)
      setVista({ copia, plan: await planificar(copia) })
      setAviso('Copia verificada. Todavía no se ha modificado nada.')
    } catch (e) {
      const motivo = e instanceof ErrorCopia ? e.message : 'No es una copia válida de NKB.'
      setAviso(`${motivo} No se modificó nada.`)
    }
  }

  async function alRestaurarCopia() {
    if (!vista) return
    try {
      await restaurar(vista.copia, foto, reemplazar)
      limpiar()
      setAviso('Restauración completada.')
      alRestaurar()
    } catch (e) {
      const motivo = e instanceof ErrorCopia ? e.message : 'No se pudo restaurar.'
      limpiar()
      setAviso(`${motivo} No se modificó nada.`)
    }
  }

  const grupos = vista
    ? ([['Fichas', vista.plan.fichas], ['Artículos', vista.plan.articulos]] as const)
    : []

  return (
    <section>
      <h2>Copia de seguridad</h2>
      <button style={campo} onClick={alExportar}>Exportar biblioteca</button>
      <label>
        Restaurar desde un ZIP
        <input style={campo} type="file" accept=".zip"
          onChange={(e) => { alElegir(e.target.files?.[0]); e.target.value = '' }} />
      </label>
      <p role="status">{aviso}</p>

      {vista && (
        <div>
          <h3>Vista previa</h3>
          <p>Copia del {new Date(vista.copia.fecha).toLocaleString('es-CL')}</p>
          {grupos.map(([nombre, plan]) => (
            <div key={nombre}>
              <h4>{nombre}</h4>
              {!plan ? <p>Esta copia es anterior a los artículos: no se tocarán.</p> : (
                <>
                  <p>
                    Nuevos: {plan.nuevas.length} · Cambian: {plan.cambian.length} ·
                    Iguales: {plan.iguales} · Solo en el teléfono: {plan.soloTelefono.length}
                  </p>
                  {plan.cambian.map(({ copia, telefono }) => (
                    <p key={copia.id}>
                      «{telefono.titulo}» se sustituirá por la versión de la copia.
                      {telefono.modificada > copia.modificada && ' La del teléfono es más reciente.'}
                    </p>
                  ))}
                </>
              )}
            </div>
          ))}

          <button style={campo} onClick={alExportar}>Guardar copia actual</button>
          {foto && (
            <label style={campo}>
              <input type="checkbox" checked={guardada}
                onChange={(e) => setGuardada(e.target.checked)} />
              {' '}Vi la copia nueva en Descargas
            </label>
          )}
          <label style={campo}>
            <input type="checkbox" checked={reemplazar}
              onChange={(e) => setReemplazar(e.target.checked)} />
            {' '}Reemplazar todo (borra lo que solo está en el teléfono)
          </label>
          <button style={campo} disabled={!foto || !guardada} onClick={alRestaurarCopia}>
            {reemplazar ? 'Reemplazar todo' : 'Combinar sin borrar'}
          </button>
          <button style={campo} onClick={() => { limpiar(); setAviso('Restauración cancelada.') }}>
            Cancelar
          </button>
        </div>
      )}
    </section>
  )
}
