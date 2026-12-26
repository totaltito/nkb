import { useEffect, useState } from 'react'
import { db } from './db'
import { VERSION } from './version'

export default function Inicio() {
  const [total, setTotal] = useState(0)

  useEffect(() => {
    db.fichas.count().then(setTotal).catch(() => {})
  }, [])

  return (
    <section>
      <h2>Tu biblioteca</h2>
      <p>Fichas guardadas: {total}</p>
      <p>Recuerda exportar una copia después de agregar contenido.</p>
      <p>Versión {VERSION}</p>
    </section>
  )
}
