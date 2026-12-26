import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import Fichas from './Fichas'
import Inicio from './Inicio'
import Respaldo from './Respaldo'

const secciones = { inicio: 'Inicio', fichas: 'Fichas', respaldo: 'Respaldo' } as const
type Seccion = keyof typeof secciones

function leer(): Seccion {
  const s = location.hash.slice(1)
  return s in secciones ? (s as Seccion) : 'inicio'
}

function App() {
  const [seccion, setSeccion] = useState(leer)
  const [restauraciones, setRestauraciones] = useState(0)

  useEffect(() => {
    const cambiar = () => setSeccion(leer())
    window.addEventListener('hashchange', cambiar)
    navigator.storage?.persist?.()
    return () => window.removeEventListener('hashchange', cambiar)
  }, [])

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: 16, maxWidth: 640, margin: '0 auto' }}>
      <h1>NKB</h1>
      <nav style={{ display: 'flex', gap: 8 }}>
        {(Object.keys(secciones) as Seccion[]).map((s) => (
          <a key={s} href={`#${s}`} aria-current={s === seccion ? 'page' : undefined}
            style={{ flex: 1, padding: 12, textAlign: 'center', border: '1px solid',
              borderRadius: 8, fontWeight: s === seccion ? 'bold' : 'normal' }}>
            {secciones[s]}
          </a>
        ))}
      </nav>

      {seccion === 'inicio' && <Inicio />}
      <div hidden={seccion !== 'fichas'}>
        <Fichas key={restauraciones} visible={seccion === 'fichas'} />
      </div>
      {seccion === 'respaldo' && <Respaldo alRestaurar={() => setRestauraciones((n) => n + 1)} />}
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
