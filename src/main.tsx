import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import Articulos from './Articulos'
import Casos from './Casos'
import Fichas from './Fichas'
import Inicio from './Inicio'
import Respaldo from './Respaldo'
import Papelera from './Papelera'

const secciones = {
  casos: 'Casos de estudio', inicio: 'Inicio', fichas: 'Fichas',
  articulos: 'Artículos', papelera: 'Papelera', respaldo: 'Respaldo',
} as const
type Seccion = keyof typeof secciones

function leer(): Seccion {
  const s = location.hash.slice(1)
  return s in secciones ? (s as Seccion) : 'casos'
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
      <nav style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {(Object.keys(secciones) as Seccion[]).map((s) => (
          <a key={s} href={`#${s}`} aria-current={s === seccion ? 'page' : undefined}
            style={{ flex: 1, padding: 10, textAlign: 'center', border: '1px solid',
              borderRadius: 8, fontWeight: s === seccion ? 'bold' : 'normal' }}>
            {secciones[s]}
          </a>
        ))}
      </nav>

      {seccion === 'casos' && <Casos />}
      {seccion === 'inicio' && <Inicio />}
      <div hidden={seccion !== 'fichas'}>
        <Fichas key={restauraciones} visible={seccion === 'fichas'} />
      </div>
      <div hidden={seccion !== 'articulos'}>
        <Articulos key={restauraciones} visible={seccion === 'articulos'} />
      </div>
      <div hidden={seccion !== 'papelera'}>
        <Papelera key={restauraciones} visible={seccion === 'papelera'} />
      </div>
      {seccion === 'respaldo' && <Respaldo alRestaurar={() => setRestauraciones((n) => n + 1)} />}
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
