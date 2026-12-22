// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'

const server = vi.hoisted(() => ({ row: null as null | { theme: string; currency: string } }))
const outbox = vi.hoisted(() => ({ enqueue: vi.fn(), getOutboxUser: () => 'u', whenOutboxIdle: async () => {} }))
vi.mock('../outbox', () => outbox)
vi.mock('../supabaseClient', () => ({ supabase: { from: () => ({ select: () => ({
  maybeSingle: async () => ({ data: server.row, error: null }) }) }) } }))
const { startPrefsSync } = await import('../prefsSync')
const { getPrefs, setCurrency, setTheme } = await import('../prefs')
const settle = () => new Promise((resolve) => setTimeout(resolve, 0))
const sent = () => outbox.enqueue.mock.calls.map((call) => call[1].values)

beforeEach(() => { setTheme('light'); setCurrency('CLP'); outbox.enqueue.mockClear(); vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true) })

describe('preferencias en la cuenta', () => {
  it('aplica las guardadas sin reenviarlas', async () => {
    server.row = { theme: 'dark', currency: 'USD' }
    const stop = startPrefsSync('u'); await settle()
    expect(getPrefs()).toEqual({ theme: 'dark', currency: 'USD' })
    expect(sent()).toEqual([])
    setCurrency('EUR')
    expect(sent()).toEqual([{ theme: 'dark', currency: 'EUR' }])
    stop()
  })
  it('sube las del dispositivo si la cuenta aún no tiene', async () => {
    server.row = null
    const stop = startPrefsSync('u'); await settle()
    expect(sent()).toEqual([{ theme: 'light', currency: 'CLP' }])
    stop()
  })
  it('un cambio hecho antes de recibir respuesta tiene prioridad', async () => {
    server.row = { theme: 'dark', currency: 'USD' }
    const stop = startPrefsSync('u')
    setCurrency('ARS'); await settle()
    expect(getPrefs()).toEqual({ theme: 'light', currency: 'ARS' })
    stop()
  })
})
