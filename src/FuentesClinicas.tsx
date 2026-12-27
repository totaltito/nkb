import { useState } from 'react'

const fuentes = [
  { nombre: 'Cochrane Library', detalle: 'Revisiones sistemáticas, protocolos y CENTRAL.', url: 'https://onlinelibrary.wiley.com/cochranelibrary/search' },
  { nombre: 'MINSAL Chile · DIPRECE', detalle: 'Guías de práctica clínica GES y no GES.', url: 'https://diprece.minsal.cl/programas-de-salud/guias-clinicas/' },
  { nombre: 'ESC', detalle: 'Guías clínicas cardiovasculares europeas.', url: 'https://www.escardio.org/Guidelines/Clinical-Practice-Guidelines' },
  { nombre: 'AHA', detalle: 'Guías y declaraciones científicas cardiovasculares.', url: 'https://professional.heart.org/en/guidelines-and-statements' },
  { nombre: 'ACC', detalle: 'Guías y políticas clínicas cardiovasculares.', url: 'https://www.acc.org/Guidelines' },
  { nombre: 'NICE', detalle: 'Guías y recomendaciones de salud del Reino Unido.', url: 'https://www.nice.org.uk/guidance' },
  { nombre: 'OMS', detalle: 'Guías oficiales de la Organización Mundial de la Salud.', url: 'https://www.who.int/publications/who-guidelines' },
]

export default function FuentesClinicas() {
  const [consulta, setConsulta] = useState('')
  const [aviso, setAviso] = useState('')
  async function copiar() {
    if (!consulta.trim()) { setAviso('Escribe primero el tema que quieres buscar.'); return }
    try {
      await navigator.clipboard.writeText(consulta.trim())
      setAviso('Consulta copiada. Pégala en el buscador de la fuente que abras.')
    } catch {
      setAviso('No se pudo copiar automáticamente. Mantén pulsado el texto para copiarlo.')
    }
  }
  return (
    <section className="clinical-sources panel">
      <p className="eyebrow">FUENTES EXTERNAS</p>
      <h3>Guías clínicas y revisiones</h3>
      <p className="muted">Consulta repositorios oficiales. NKB no descarga ni reproduce automáticamente su contenido; guarda solo los datos bibliográficos que tú decidas registrar.</p>
      <label>Consulta o tema para buscar
        <input className="field" value={consulta} onChange={e=>setConsulta(e.target.value)} placeholder="Ej. estenosis mitral, reemplazo valvular…" />
      </label>
      <button className="button button-secondary" onClick={()=>void copiar()} disabled={!consulta.trim()}>Copiar consulta para otros buscadores</button>
      <p role="status">{aviso}</p>
      <div className="clinical-source-list">
        {fuentes.map(f=><a key={f.nombre} href={f.url} target="_blank" rel="noreferrer"><strong>{f.nombre}</strong><span>{f.detalle}</span></a>)}
      </div>
      <small>El acceso al texto completo puede depender de suscripción o institución. La API de NICE requiere autorización/licencia; aquí se abre su portal público. Comprueba siempre fecha, población, ámbito y vigencia de cada guía.</small>
    </section>
  )
}
