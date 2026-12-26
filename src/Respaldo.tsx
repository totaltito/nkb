import { useState } from 'react'
import { exportar } from './respaldo'

export default function Respaldo() {
  const [aviso, setAviso] = useState('')

  async function alExportar() {
    try {
      const { nombre, total } = await exportar()
      setAviso(`Copia creada con ${total} fichas: ${nombre}. Revisa en Descargas.`)
    } catch {
      setAviso('No se pudo crear la copia.')
    }
  }

  return (
    <section>
      <h2>Copia de seguridad</h2>
      <button style={{ width: '100%', font: 'inherit', padding: 12 }} onClick={alExportar}>
        Exportar biblioteca
      </button>
      <p role="status">{aviso}</p>
    </section>
  )
}
