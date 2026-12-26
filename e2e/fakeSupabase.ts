import type { Page, Route } from '@playwright/test'

/** Dirección inventada: ninguna petición sale a un Supabase real. */
export const SUPABASE_URL = 'https://e2e.invalid'

type Row = Record<string, unknown>

const USER = { id: '00000000-0000-4000-8000-000000000001', aud: 'authenticated', role: 'authenticated',
  email: 'demo@ejemplo.invalid', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' }

const HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': '*',
  'access-control-expose-headers': 'content-range',
}

/** Sustituye a Supabase (Auth, REST y Realtime) con datos en memoria. */
export async function fakeSupabase(page: Page) {
  const tables: Record<string, Row[]> = {}
  const table = (name: string) => (tables[name] ??= [])

  const reply = (route: Route, body: unknown, headers: Record<string, string> = {}) =>
    route.fulfill({ status: 200, contentType: 'application/json', headers: { ...HEADERS, ...headers }, body: JSON.stringify(body) })

  function matcher(params: URLSearchParams) {
    const filters = [...params].flatMap(([column, condition]) => {
      if (['select', 'order', 'offset', 'limit', 'on_conflict', 'columns'].includes(column) || column.includes('.')) return []
      const [operator, ...rest] = condition.split('.')
      const value = rest.join('.')
      if (operator === 'eq') return [(row: Row) => String(row[column]) === value]
      if (operator === 'is') return [(row: Row) => (row[column] ?? null) === null]
      if (operator === 'in') {
        const values = value.slice(1, -1).split(',').map((entry) => entry.replaceAll('"', ''))
        return [(row: Row) => values.includes(String(row[column]))]
      }
      throw new Error(`Filtro no simulado: ${column}=${condition}`)
    })
    return (row: Row) => filters.every((filter) => filter(row))
  }

  function upsert(name: string, input: Row | Row[]) {
    const defaults: Row = name === 'lists'
      ? { user_id: USER.id, archived_at: null, list_members: [] }
      : { user_id: USER.id }
    return [input].flat().map((value) => {
      const rows = table(name)
      const current = rows.find((row) => row.id === value.id && value.id !== undefined)
      if (current) return Object.assign(current, value)
      const row = { ...defaults, id: crypto.randomUUID(), ...value }
      rows.push(row)
      return row
    })
  }

  function finishPurchase(args: Row) {
    const items = table('items').filter((item) => item.list_id === args.p_list_id)
    const bought = items.filter((item) => item.done)
    const list = table('lists').find((row) => row.id === args.p_list_id)!
    table('purchase_history').push({ id: args.p_purchase_id, user_id: USER.id, name: list.name,
      completed_at: new Date().toISOString(), currency: args.p_currency,
      total: bought.reduce((sum, item) => sum + Number(item.price ?? 0), 0), purchased_count: bought.length,
      unpriced_count: bought.filter((item) => item.price == null).length, budget: null, budget_currency: null,
      items: items.map((item) => ({ id: item.id, name: item.name, done: item.done, position: item.position })) })
    list.archived_at = new Date().toISOString()
  }

  // Realtime: la conexión se acepta y no envía nada.
  await page.context().routeWebSocket(/e2e\.invalid/, () => {})

  await page.context().route(`${SUPABASE_URL}/**`, async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const method = request.method()
    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers: HEADERS })

    if (url.pathname.startsWith('/auth/v1/')) {
      const expires = Math.floor(Date.now() / 1000) + 3600
      const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
      const token = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub: USER.id, exp: expires, role: 'authenticated' })}.firma`
      if (url.pathname.endsWith('/token')) {
        return reply(route, { access_token: token, refresh_token: 'e2e', token_type: 'bearer', expires_in: 3600, expires_at: expires, user: USER })
      }
      return reply(route, url.pathname.endsWith('/user') ? USER : {})
    }

    const name = url.pathname.replace('/rest/v1/', '')
    if (name === 'rpc/finish_purchase') { finishPurchase(request.postDataJSON()); return reply(route, null) }
    if (name.startsWith('rpc/')) return reply(route, null)

    const matches = matcher(url.searchParams)
    if (method === 'GET' || method === 'HEAD') {
      const offset = Number(url.searchParams.get('offset') ?? 0)
      const limit = Number(url.searchParams.get('limit') ?? 1000)
      return reply(route, table(name).filter(matches).slice(offset, offset + limit))
    }
    if (method === 'POST') return reply(route, upsert(name, request.postDataJSON()))

    const affected = table(name).filter(matches)
    if (method === 'PATCH') for (const row of affected) Object.assign(row, request.postDataJSON())
    else tables[name] = table(name).filter((row) => !affected.includes(row))
    return reply(route, [], { 'content-range': `*/${affected.length}` })
  })

  return { table }
}
