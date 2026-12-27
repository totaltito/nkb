const ITERACIONES = 600_000
const LONGITUD_CLAVE = 256
const codificador = new TextEncoder()

let resolverClave: ((clave: Uint8Array) => void) | undefined

export const claveCifrado = new Promise<Uint8Array>((resolve) => {
  resolverClave = resolve
})

// En pruebas automatizadas se usa una clave fija; nunca se activa en el navegador.
if (typeof window === 'undefined') {
  resolverClave?.(new Uint8Array(32).fill(37))
  resolverClave = undefined
}

export function activarClaveCifrado(clave: Uint8Array) {
  if (clave.length !== 32) throw new Error('La clave de cifrado debe tener 32 bytes.')
  if (!resolverClave) throw new Error('La clave de cifrado ya fue inicializada.')
  resolverClave(clave)
  resolverClave = undefined
}

export function crearSalCifrado() {
  return crypto.getRandomValues(new Uint8Array(16))
}

export function aHexadecimal(datos: Uint8Array) {
  return Array.from(datos, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export function desdeHexadecimal(valor: string) {
  if (!/^[0-9a-f]{32}$/i.test(valor)) throw new Error('La configuración de cifrado no es válida.')
  return new Uint8Array(valor.match(/.{2}/g)!.map((byte) => Number.parseInt(byte, 16)))
}

export async function derivarClaveCifrado(password: string, sal: Uint8Array) {
  if (password.length < 12) throw new Error('Usa una contraseña de al menos 12 caracteres.')
  if (sal.length !== 16) throw new Error('La sal de cifrado no es válida.')
  const material = await crypto.subtle.importKey('raw', codificador.encode(password), 'PBKDF2', false, ['deriveBits'])
  return new Uint8Array(await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: sal, iterations: ITERACIONES, hash: 'SHA-256' },
    material,
    LONGITUD_CLAVE,
  ))
}
