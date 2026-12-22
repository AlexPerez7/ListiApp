import { describe, expect, it, vi } from 'vitest'
vi.mock('../supabaseClient', () => ({ supabase: {} }))
const { sanitize } = await import('../errorLog')

describe('registro de errores', () => {
  it('quita correos, identificadores, tokens y parámetros de las URL', () => {
    const text = sanitize('ana@correo.cl 00000000-0000-4000-8000-000000000001 eyJa.eyJb.c https://x.cl/app#access_token=secreto', 500)
    expect(text).toBe('<correo> <id> <token> https://x.cl/app')
  })
  it('recorta al máximo permitido', () => {
    expect(sanitize('a'.repeat(900), 500)).toHaveLength(500)
  })
})
