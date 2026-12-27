import { useEffect, useMemo, useState } from 'react'
import { db, estados, camposArticulo, type Articulo, type Estado } from './db'
import { buscarMetadatosDoi, normalizarDoi } from './doi'
import { campo } from './estilos'
import { coincideBusqueda } from './busqueda'

const vacio = {
  ...(Object.fromEntries(camposArticulo.map(([k]) => [k, ''])) as Record<
    (typeof camposArticulo)[number][0], string>),
  id: '',
  estado: 'pendiente' as Estado,
  resumen: '',
}

type Orden = 'modificada' | 'titulo' | 'anio'

export default function Articulos({ visible }: { visible: boolean }) {
  const [lista, setLista] = useState<Articulo[]>([])
  const [borrador, setBorrador] = useState(vacio)
  const [aviso, setAviso] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('todos')
  const [orden, setOrden] = useState<Orden>('modificada')
  const [buscandoDoi, setBuscandoDoi] = useState(false)

  async function cargar() {
    try {
      setLista(await db.articulos.toArray())
    } catch {
      setAviso('No se pudieron leer los artículos.')
    }
  }

  useEffect(() => {
    if (visible) cargar()
  }, [visible])

  const listaVisible = useMemo(() => {
    const filtrados = lista.filter((a) => {
      const coincideTexto = coincideBusqueda([
        a.titulo, a.autores, a.anio, a.revista, a.doi, a.pmid,
        a.tipoEstudio, a.objetivo, a.poblacion, a.resultados, a.resumen,
      ], busqueda)
      return coincideTexto && (filtroEstado === 'todos' || a.estado === filtroEstado)
    })
    return filtrados.sort((a, b) => {
      if (orden === 'titulo') return a.titulo.localeCompare(b.titulo, 'es')
      if (orden === 'anio') return (Number(b.anio) || 0) - (Number(a.anio) || 0)
      return b.modificada.localeCompare(a.modificada)
    })
  }, [lista, busqueda, filtroEstado, orden])

  async function completarDesdeDoi() {
    if (!borrador.doi.trim()) {
      setAviso('Primero pega el DOI en el campo DOI.')
      return
    }
    setBuscandoDoi(true)
    setAviso('Consultando datos bibliográficos en Crossref…')
    try {
      const metadatos = await buscarMetadatosDoi(borrador.doi)
      setBorrador((actual) => ({
        ...actual,
        doi: metadatos.doi || normalizarDoi(actual.doi),
        titulo: actual.titulo.trim() ? actual.titulo : metadatos.titulo,
        autores: actual.autores.trim() ? actual.autores : metadatos.autores,
        anio: actual.anio.trim() ? actual.anio : metadatos.anio,
        revista: actual.revista.trim() ? actual.revista : metadatos.revista,
        url: actual.url.trim() ? actual.url : metadatos.url,
      }))
      setAviso('Datos encontrados. Revísalos: no se han guardado todavía.')
    } catch (error) {
      setAviso(error instanceof Error ? error.message : 'No se pudieron recuperar los datos del DOI.')
    } finally {
      setBuscandoDoi(false)
    }
  }

  async function guardar() {
    if (!borrador.titulo.trim()) {
      setAviso('Escribe un título.')
      return
    }
    const doi = normalizarDoi(borrador.doi)
    const pmid = borrador.pmid.trim()
    const repetido = lista.find((a) => a.id !== borrador.id &&
      ((doi && normalizarDoi(a.doi) === doi) || (pmid && a.pmid.trim() === pmid)))
    if (repetido) {
      setAviso(`Ya está registrado: «${repetido.titulo}». No se guardó.`)
      return
    }
    try {
      const ahora = new Date().toISOString()
      const anterior = lista.find((a) => a.id === borrador.id)
      await db.articulos.put({
        ...borrador,
        doi,
        pmid,
        id: borrador.id || crypto.randomUUID(),
        origen: anterior?.origen ?? 'manual',
        creada: anterior?.creada ?? ahora,
        modificada: ahora,
      })
      setBorrador(vacio)
      setAviso('Artículo guardado.')
      await cargar()
    } catch {
      setAviso('No se pudo guardar.')
    }
  }

  return (
    <section>
      <h2>{borrador.id ? 'Editar artículo' : 'Nuevo artículo'}</h2>
      <p>Solo el título es obligatorio. Los datos sugeridos por DOI se pueden revisar y corregir antes de guardar.</p>
      {camposArticulo.map(([clave, nombre], i) => (
        <label key={clave}>
          {nombre}
          <br />
          {i < 8 ? (
            <input style={campo} value={borrador[clave]}
              onChange={(e) => setBorrador({ ...borrador, [clave]: e.target.value })} />
          ) : (
            <textarea style={campo} rows={3} value={borrador[clave]}
              onChange={(e) => setBorrador({ ...borrador, [clave]: e.target.value })} />
          )}
        </label>
      ))}
      <label>Resumen del artículo (si está disponible)<textarea style={campo} rows={5} value={borrador.resumen ?? ''}
        onChange={(e) => setBorrador({ ...borrador, resumen: e.target.value })} /></label>
      <button style={campo} onClick={completarDesdeDoi} disabled={buscandoDoi}>
        {buscandoDoi ? 'Buscando…' : 'Completar datos desde DOI'}
      </button>
      <label>
        Estado de revisión
        <select style={campo} value={borrador.estado}
          onChange={(e) => setBorrador({ ...borrador, estado: e.target.value as Estado })}>
          {estados.map((e) => <option key={e}>{e}</option>)}
        </select>
      </label>
      <button style={campo} onClick={guardar}>Guardar artículo</button>
      {borrador.id && <button style={campo} onClick={() => setBorrador(vacio)}>Cancelar edición</button>}
      <p role="status">{aviso}</p>

      <h2>Mis artículos ({lista.length})</h2>
      <label>
        Buscar por título, autor, revista, año, DOI, PMID o contenido
        <input style={campo} type="search" value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)} placeholder="Escribe para buscar…" />
      </label>
      <label>
        Estado
        <select style={campo} value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}>
          <option value="todos">Todos los estados</option>
          {estados.map((e) => <option key={e} value={e}>{e}</option>)}
        </select>
      </label>
      <label>
        Ordenar por
        <select style={campo} value={orden} onChange={(e) => setOrden(e.target.value as Orden)}>
          <option value="modificada">Última modificación</option>
          <option value="titulo">Título (A–Z)</option>
          <option value="anio">Año (más reciente)</option>
        </select>
      </label>
      <p>{listaVisible.length} artículo(s) mostrados</p>
      {listaVisible.map((a) => (
        <button key={a.id} style={{ ...campo, textAlign: 'left' }}
          onClick={() => { setBorrador({ ...a, resumen: a.resumen ?? '' }); setAviso(''); window.scrollTo(0, 0) }}>
          <strong>{a.titulo}</strong>
          <br />
          {[a.autores, a.anio, a.revista, a.estado, a.preguntasRelacionadas?.length ? 'Vinculado a ' + a.preguntasRelacionadas.length + ' pregunta(s)' : ''].filter(Boolean).join(' · ') || 'Sin más datos'}
        </button>
      ))}
      {listaVisible.length === 0 && <p>No hay artículos que coincidan con la búsqueda.</p>}
    </section>
  )
}
