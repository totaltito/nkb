import { createRoot } from 'react-dom/client'

function App() {
  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: 24 }}>
      <h1>Nursing Knowledge Base</h1>
      <p>Tu biblioteca de enfermería basada en evidencia.</p>
      <p>Versión 0.1.0</p>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
