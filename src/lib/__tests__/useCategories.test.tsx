// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderHook, run } from './helpers/renderHook'

const fake = await vi.hoisted(async () => (await import('./helpers/fakeSupabase')).createFakeSupabase())
vi.mock('../supabaseClient', () => ({ supabase: fake.client }))
const outbox = await import('../outbox')
const { useCategories } = await import('../../hooks/useCategories')
const { DEFAULT_CATEGORIES } = await import('../categories')

let hook: Awaited<ReturnType<typeof mount>> | undefined
const mount = () => renderHook(() => useCategories('u1'))
const names = () => hook!.current.categories.map((entry) => entry.name)
const own = (id: string, name: string, position: number) => ({ id, user_id: 'u1', name, icon: '🏷️', position })

beforeEach(() => {
  localStorage.clear(); fake.reset()
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true)
  outbox.setOutboxUser('u1')
})
afterEach(async () => { await hook?.unmount(); hook = undefined; outbox.setOutboxUser(null); vi.restoreAllMocks() })

describe('useCategories', () => {
  it('crea las categorías por defecto en una cuenta nueva', async () => {
    hook = await mount()
    expect(names()).toEqual(DEFAULT_CATEGORIES.map((entry) => entry.name))
    expect(fake.table('categories')).toHaveLength(DEFAULT_CATEGORIES.length)
  })

  it('no muestra las de otras personas ni siembra si ya hay propias', async () => {
    fake.seed('categories', [own('b', 'Segunda', 1), own('a', 'Primera', 0), { ...own('z', 'Ajena', 0), user_id: 'u2' }])
    hook = await mount()
    expect(names()).toEqual(['Primera', 'Segunda'])
    expect(fake.writes).toEqual([])
  })

  it('crea al final, edita, elimina y reordena', async () => {
    fake.seed('categories', [own('a', 'Primera', 0), own('b', 'Segunda', 4)])
    hook = await mount()
    await run(() => hook!.current.createCategory('Mascotas', '🐾'))
    expect(fake.table('categories').find((row) => row.name === 'Mascotas')!.position).toBe(5)
    await run(() => hook!.current.updateCategory('a', 'Frescos', '🥦'))
    expect(fake.table('categories')[0]).toMatchObject({ name: 'Frescos', icon: '🥦' })
    await run(() => hook!.current.deleteCategory('b'))
    expect(names()).toEqual(['Frescos', 'Mascotas'])
    const ids = hook!.current.categories.map((entry) => entry.id).reverse()
    await run(() => hook!.current.reorderCategories(ids))
    expect(names()).toEqual(['Mascotas', 'Frescos'])
    expect(fake.rpcCalls).toEqual([{ fn: 'reorder_categories', args: { p_ids: ids } }])
  })
})
