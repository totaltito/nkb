import { useEffect, useState } from 'react'
import { db, type Afirmacion, type RespaldoAfirmacion, type Articulo, type RegistroPapelera } from './db'
import { campo } from './estilos'

const respaldoVacio = {
  articuloId: '',
  ubicacion: '',
  fragmento: '',
  relacion: 'directa' as RespaldoAfirmacion['relacion'],
}

export default function Evidencia({ fichaId }: { fichaId: string }) {
  const [afirmaciones, setAfirmaciones] = useState<Afirmacion[]>([])
  const [articulos, setArticulos] = useState<Articulo[]>([])
  const [archivados, setArchivados] = useState<RegistroPapelera[]>([])
  const [texto, setTexto] = useState('')
  const [naturaleza, setNaturaleza] = useState<Afirmacion['naturaleza']>('interpretacion')
  const [estado, setEstado] = useState<Afirmacion['estado']>('pendiente')
  const [fuentes, setFuentes] = useState<RespaldoAfirmacion[]>([])
  const [fuente, setFuente] = useState(respaldoVacio)
  const [editando, setEditando] = useState('')
  const [aviso, setAviso] = useState('')

  async function cargar() {
    try {
      const [registros, listaArticulos, listaArchivados] = await Promise.all([
        db.afirmaciones.where('fichaId').equals(fichaId).toArray(),
        db.articulos.orderBy('modificada').reverse().toArray(),
        db.papelera.where('tipo').equals('articulo').toArray(),
      ])
      setAfirmaciones(registros.sort((a, b) => b.modificada.localeCompare(a.modificada)))
      setArticulos(listaArticulos)
      setArchivados(listaArchivados)
    } catch {
      setAviso('No se pudieron cargar los respaldos.')
    }
  }

  useEffect(() => { limpiar(); setAviso(''); void cargar() }, [fichaId])

  function limpiar() {
    setTexto('')
    setNaturaleza('interpretacion')
    setEstado('pendiente')
    setFuentes([])
    setFuente(respaldoVacio)
    setEditando('')
  }

  function anadirFuente() {
    if (fuente.relacion !== 'sin-respaldo' && !fuente.articuloId && !fuente.ubicacion.trim() && !fuente.fragmento.trim()) {
      setAviso('Selecciona un artículo o añade ubicación/fragmento. Si no hay respaldo, elige «Sin respaldo».')
      return
    }
    setFuentes((actuales) => [...actuales, {
      ...(fuente.articuloId ? { articuloId: fuente.articuloId } : {}),
      ubicacion: fuente.ubicacion.trim(),
      fragmento: fuente.fragmento.trim(),
      relacion: fuente.relacion,
    }])
    setFuente(respaldoVacio)
    setAviso('')
  }

  async function guardar() {
    if (!texto.trim()) {
      setAviso('Escribe la afirmación.')
      return
    }
    try {
      const ahora = new Date().toISOString()
      const anterior = editando ? await db.afirmaciones.get(editando) : undefined
      const registro: Afirmacion = {
        id: anterior?.id ?? crypto.randomUUID(),
        fichaId,
        texto: texto.trim(),
        naturaleza,
        estado,
        respaldos: fuentes,
        creada: anterior?.creada ?? ahora,
        modificada: ahora,
      }
      await db.afirmaciones.put(registro)
      limpiar()
      setAviso('Afirmación guardada.')
      await cargar()
    } catch {
      setAviso('No se pudo guardar la afirmación.')
    }
  }

  function editar(registro: Afirmacion) {
    setEditando(registro.id)
    setTexto(registro.texto)
    setNaturaleza(registro.naturaleza)
    setEstado(registro.estado)
    setFuentes(registro.respaldos)
    setFuente(respaldoVacio)
    setAviso('')
  }

  const nombreArticulo = (id?: string) => {
    if (!id) return 'Fuente no vinculada'
    const activo = articulos.find((a) => a.id === id)
    if (activo) return activo.titulo
    const archivado = archivados.find((p) => p.registroId === id && p.tipo === 'articulo')
    return archivado?.tipo === 'articulo' ? `${(archivado.registro as Articulo).titulo} (en Papelera)` : 'Fuente no vinculada'
  }

  return (
    <section>
      <p>Opcional: registra una afirmación y sus fuentes sin interrumpir la elaboración de la ficha.</p>
      <label>
        Afirmación
        <textarea style={campo} rows={3} value={texto}
          placeholder="Escribe la idea que deseas fundamentar"
          onChange={(e) => setTexto(e.target.value)} />
      </label>
      <label>
        Tipo de contenido
        <select style={campo} value={naturaleza}
          onChange={(e) => setNaturaleza(e.target.value as Afirmacion['naturaleza'])}>
          <option value="interpretacion">Interpretación</option>
          <option value="extraccion">Extracción del artículo</option>
        </select>
      </label>
      <label>
        Revisión
        <select style={campo} value={estado}
          onChange={(e) => setEstado(e.target.value as Afirmacion['estado'])}>
          <option value="pendiente">Pendiente</option>
          <option value="revisada">Revisada</option>
          <option value="validada">Validada</option>
        </select>
      </label>

      <details>
        <summary>Añadir fuente o respaldo (opcional)</summary>
        <label>
          Artículo
          <select style={campo} value={fuente.articuloId}
            onChange={(e) => setFuente({ ...fuente, articuloId: e.target.value })}>
            <option value="">Sin vincular a un artículo</option>
            {articulos.map((a) => <option key={a.id} value={a.id}>{a.titulo}</option>)}
          </select>
        </label>
        <label>
          Página, sección, tabla o figura
          <input style={campo} value={fuente.ubicacion}
            placeholder="Ej.: Resultados, página 4"
            onChange={(e) => setFuente({ ...fuente, ubicacion: e.target.value })} />
        </label>
        <label>
          Fragmento de respaldo
          <textarea style={campo} rows={3} value={fuente.fragmento}
            placeholder="Fragmento breve del artículo"
            onChange={(e) => setFuente({ ...fuente, fragmento: e.target.value })} />
        </label>
        <label>
          Relación con la afirmación
          <select style={campo} value={fuente.relacion}
            onChange={(e) => setFuente({ ...fuente, relacion: e.target.value as RespaldoAfirmacion['relacion'] })}>
            <option value="directa">Directa</option>
            <option value="indirecta">Indirecta</option>
            <option value="extrapolada">Extrapolada</option>
            <option value="sin-respaldo">Sin respaldo identificado</option>
          </select>
        </label>
        <button style={campo} type="button" onClick={anadirFuente}>Añadir esta fuente</button>
      </details>

      {fuentes.length > 0 && (
        <div>
          <strong>Fuentes añadidas ({fuentes.length})</strong>
          {fuentes.map((f, i) => (
            <div key={i} style={{ border: '1px solid #bbb', borderRadius: 8, padding: 8, marginTop: 6 }}>
              <strong>{nombreArticulo(f.articuloId)}</strong>
              <p>{f.ubicacion || 'Ubicación no informada'} · {f.relacion}</p>
              {f.fragmento && <p>{f.fragmento}</p>}
              <button type="button" onClick={() => setFuentes((actuales) => actuales.filter((_, n) => n !== i))}>
                Quitar fuente
              </button>
            </div>
          ))}
        </div>
      )}

      <button style={campo} onClick={guardar}>{editando ? 'Guardar cambios' : 'Guardar afirmación'}</button>
      {editando && <button style={campo} onClick={limpiar}>Cancelar edición</button>}
      <p role="status">{aviso}</p>

      <h3>Afirmaciones registradas ({afirmaciones.length})</h3>
      {afirmaciones.length === 0 && <p>Aún no hay afirmaciones asociadas a esta ficha.</p>}
      {afirmaciones.map((a) => (
        <article key={a.id} style={{ border: '1px solid #bbb', borderRadius: 8, padding: 10, marginBottom: 8 }}>
          <strong>{a.texto}</strong>
          <p>{a.naturaleza === 'extraccion' ? 'Extracción' : 'Interpretación'} · {a.estado} · {a.respaldos.length} respaldo(s)</p>
          {a.respaldos.map((r, i) => (
            <p key={i}>{nombreArticulo(r.articuloId)} · {r.ubicacion || 'Ubicación no informada'} · {r.relacion}</p>
          ))}
          {a.respaldos.length === 0 && <p>Sin respaldo registrado.</p>}
          <button type="button" onClick={() => editar(a)}>Editar</button>
        </article>
      ))}
    </section>
  )
}
