import { useEffect, useState } from 'react'
import BibliotecaCientifica from './BibliotecaCientifica'
import DocumentosPdf from './DocumentosPdf'

export default function Biblioteca({ visible, initialTarget }: { visible: boolean; initialTarget?: {tipo:string;id:string}|null }) {
  const [vista, setVista] = useState<'articulos' | 'pdf'>(() => initialTarget?.tipo === 'pdf' ? 'pdf' : 'articulos')
  useEffect(() => { if (initialTarget?.tipo === 'pdf') setVista('pdf') }, [initialTarget?.tipo, initialTarget?.id])
  return <section className="library-page">
    <div className="knowledge-tabs" role="tablist" aria-label="Biblioteca">
      <button role="tab" aria-selected={vista==='articulos'} className={vista==='articulos'?'selected':''} onClick={()=>setVista('articulos')}>Artículos y fuentes</button>
      <button role="tab" aria-selected={vista==='pdf'} className={vista==='pdf'?'selected':''} onClick={()=>setVista('pdf')}>Documentos PDF</button>
    </div>
    {vista==='articulos' ? <BibliotecaCientifica visible={visible} initialTarget={initialTarget} /> : <DocumentosPdf initialTarget={initialTarget} />}
  </section>
}
