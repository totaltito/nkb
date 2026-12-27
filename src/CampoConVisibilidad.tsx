import { useState, type KeyboardEvent } from 'react'

type Props = {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  autoComplete?: string
  inputMode?: 'numeric'
  maxLength?: number
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void
}

export default function CampoConVisibilidad({ value, onChange, placeholder, autoComplete, inputMode, maxLength, onKeyDown }: Props) {
  const [visible, setVisible] = useState(false)
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: '.4rem', width: '100%' }}>
      <input
        style={{ flex: 1, minWidth: 0 }}
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={event => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        inputMode={inputMode}
        maxLength={maxLength}
        onKeyDown={onKeyDown}
      />
      <button
        type="button"
        className="button button-secondary"
        style={{ width: 'auto', flex: '0 0 auto', minWidth: '2.8rem', minHeight: '44px', padding: '.45rem' }}
        onClick={() => setVisible(current => !current)}
        aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        aria-pressed={visible}
        title={visible ? 'Ocultar' : 'Mostrar'}
      >
        {visible ? '🙈' : '👁'}
      </button>
    </span>
  )
}
