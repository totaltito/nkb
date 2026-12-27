import { describe, expect, it } from 'vitest'
import { crearVerificadorPin, verificarPin } from '../src/bloqueo'

describe('bloqueo visual por PIN', () => {
  it('guarda un verificador derivado y permite validar el PIN correcto', async () => {
    const guardado=await crearVerificadorPin('483920')
    expect(guardado).not.toContain('483920')
    expect(await verificarPin('483920',guardado)).toBe(true)
    expect(await verificarPin('483921',guardado)).toBe(false)
  })
  it('rechaza PIN que no tiene seis dígitos', async () => {
    await expect(crearVerificadorPin('1234')).rejects.toThrow('6 dígitos')
    await expect(crearVerificadorPin('12a456')).rejects.toThrow('6 dígitos')
  })
  it('maneja verificadores dañados sin bloquear la aplicación', async () => {
    expect(await verificarPin('123456','dato-inválido')).toBe(false)
  })
})
