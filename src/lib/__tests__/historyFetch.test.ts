// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Purchase } from '../../types'

const server = vi.hoisted(() => ({ rows: [] as Record<string, unknown>[], downloaded: [] as string[] }))
vi.mock('../supabaseClient', () => ({ supabase: { from: () => ({ select: (columns: string) => {
  const send = (rows: Record<string, unknown>[]) => {
    if (columns !== 'id') server.downloaded.push(...rows.map((row) => String(row.id)))
    return Promise.resolve({ data: rows, error: null })
  }
  return {
    order: () => ({ range: (from: number, to: number) => send(server.rows.slice(from, to + 1)) }),
    in: (_column: string, ids: string[]) => send(server.rows.filter((row) => ids.includes(String(row.id)))),
  }
} }) } }))
const { fetchPurchaseHistory } = await import('../../hooks/usePurchaseHistory')

const row = (id: string, day: number) => ({ id, name: id, completed_at: `2026-01-0${day}T00:00:00Z`, currency: 'CLP',
  total: 1, purchased_count: 1, unpriced_count: 0, budget: null, budget_currency: null, items: [] })

beforeEach(() => { server.rows = [row('a', 1), row('b', 2)]; server.downloaded = [] })

describe('lectura incremental del historial', () => {
  it('solo descarga las compras nuevas y quita las borradas', async () => {
    const first = (await fetchPurchaseHistory())!
    server.rows = [row('b', 2), row('c', 3)]; server.downloaded = []
    const next = (await fetchPurchaseHistory(first))!
    expect(next.map((entry) => entry.id)).toEqual(['c', 'b'])
    expect(server.downloaded).toEqual(['c'])
  })
  it('vuelve a descargar las que estaban pendientes de confirmar', async () => {
    const known = (await fetchPurchaseHistory())!.map((entry): Purchase => entry.id === 'b' ? { ...entry, pending: true } : entry)
    server.downloaded = []
    const next = (await fetchPurchaseHistory(known))!
    expect(server.downloaded).toEqual(['b'])
    expect(next.find((entry) => entry.id === 'b')!.pending).toBeUndefined()
  })
})
