import { useState } from 'react'
import Fichas from './Fichas'
import Glosario from './Glosario'

export default function Conocimientos() {
  const [vista, setVista] = useState<'fichas' | 'glosario'>('fichas')
  return <section className="knowledge-page">
    <div className="knowledge-tabs" role="tablist" aria-label="Secciones de conocimientos">
      <button role="tab" aria-selected={vista === 'fichas'} className={vista === 'fichas' ? 'selected' : ''} onClick={() => setVista('fichas')}>Mis fichas y apuntes</button>
      <button role="tab" aria-selected={vista === 'glosario'} className={vista === 'glosario' ? 'selected' : ''} onClick={() => setVista('glosario')}>Glosario científico</button>
    </div>
    {vista === 'fichas' ? <Fichas visible /> : <Glosario />}
  </section>
}
