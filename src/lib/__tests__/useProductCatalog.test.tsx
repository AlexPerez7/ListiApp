// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderHook, run } from './helpers/renderHook'

const fake = await vi.hoisted(async () => (await import('./helpers/fakeSupabase')).createFakeSupabase())
vi.mock('../supabaseClient', () => ({ supabase: fake.client }))
const outbox = await import('../outbox')
const { useProductCatalog } = await import('../../hooks/useProductCatalog')
const { DEFAULT_PRODUCT_CATALOG } = await import('../productCatalog')

let hook: Awaited<ReturnType<typeof mount>> | undefined
const mount = () => renderHook(() => useProductCatalog('u1'))
const names = () => hook!.current.catalog.map((entry) => entry.name)
const row = (id: string, name: string) => ({ id, user_id: 'u1', name, icon_key: 'x', image_url: null })

beforeEach(() => {
  localStorage.clear(); fake.reset()
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true)
  outbox.setOutboxUser('u1')
})
afterEach(async () => { await hook?.unmount(); hook = undefined; outbox.setOutboxUser(null); vi.restoreAllMocks() })

describe('useProductCatalog', () => {
  it('siembra el catálogo base en una cuenta nueva', async () => {
    hook = await mount()
    expect(names()).toHaveLength(DEFAULT_PRODUCT_CATALOG.length)
    expect(fake.table('product_catalog')).toHaveLength(DEFAULT_PRODUCT_CATALOG.length)
  })

  it('crea, edita, pone foto y elimina, siempre en orden alfabético', async () => {
    fake.seed('product_catalog', [row('b', 'Zapallo'), row('a', 'Ñoquis')])
    hook = await mount()
    expect(names()).toEqual(['Ñoquis', 'Zapallo'])
    await run(() => hook!.current.createEntry('Arroz', 'arroz'))
    expect(names()).toEqual(['Arroz', 'Ñoquis', 'Zapallo'])
    await run(() => hook!.current.updateEntry('b', 'Apio', 'apio'))
    await run(() => hook!.current.setEntryImage('b', 'https://ejemplo.invalid/apio.jpg'))
    expect(fake.table('product_catalog').find((entry) => entry.id === 'b'))
      .toMatchObject({ name: 'Apio', icon_key: 'apio', image_url: 'https://ejemplo.invalid/apio.jpg' })
    await run(() => hook!.current.setEntryImage('b', undefined))
    expect(fake.table('product_catalog').find((entry) => entry.id === 'b')!.image_url).toBeNull()
    await run(() => hook!.current.deleteEntry('a'))
    expect(names()).toEqual(['Apio', 'Arroz'])
  })

  it('agrega solo los productos base que faltan', async () => {
    fake.seed('product_catalog', [row('a', DEFAULT_PRODUCT_CATALOG[0].name)])
    hook = await mount()
    await run(() => hook!.current.addDefaultProducts())
    expect(names()).toHaveLength(DEFAULT_PRODUCT_CATALOG.length)
    fake.writes.length = 0
    await run(() => hook!.current.addDefaultProducts())
    expect(fake.writes).toEqual([])
  })
})
