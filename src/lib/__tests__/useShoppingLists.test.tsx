// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderHook, run } from './helpers/renderHook'
import type { Category, Purchase } from '../../types'

const fake = await vi.hoisted(async () => (await import('./helpers/fakeSupabase')).createFakeSupabase())
vi.mock('../supabaseClient', () => ({ supabase: fake.client }))
const outbox = await import('../outbox')
const { useShoppingLists } = await import('../../hooks/useShoppingLists')

const list = (values: object) => ({ user_id: 'u1', created_at: '2026-01-01T00:00:00Z', is_template: false,
  budget: null, budget_currency: null, currency: 'CLP', archived_at: null, list_members: [], ...values })
const item = (values: object) => ({ quantity: null, quantity_value: null, quantity_unit: null, unit_price: null,
  category_id: null, price: null, image_url: null, icon_key: null, position: 0, done: false,
  created_at: '2026-01-01T00:00:00Z', ...values })

let online = true
let hook: Awaited<ReturnType<typeof mount>>
const mount = () => renderHook(() => useShoppingLists('u1'))
const lists = () => hook.current.lists
const byName = (name: string) => lists().find((entry) => entry.name === name)!

beforeEach(async () => {
  localStorage.clear(); fake.reset(); online = true
  vi.spyOn(navigator, 'onLine', 'get').mockImplementation(() => online)
  fake.seed('lists', [
    list({ id: 'mine', name: 'Semana', list_members: [{ user_id: 'u2' }] }),
    list({ id: 'theirs', name: 'De casa', user_id: 'u2', created_at: '2025-12-01T00:00:00Z' }),
    list({ id: 'old', name: 'Archivada', archived_at: '2026-01-02T00:00:00Z' }),
  ])
  fake.seed('items', [
    item({ id: 'b', list_id: 'mine', name: 'Pan', position: 2, done: true }),
    item({ id: 'a', list_id: 'mine', name: 'Leche', position: 1 }),
  ])
  fake.seed('categories', [{ id: 'c2', user_id: 'u2', name: 'Lácteos', icon: '🥛', position: 0 }])
  outbox.setOutboxUser('u1')
  hook = await mount()
})
afterEach(async () => { await hook.unmount(); outbox.setOutboxUser(null); vi.restoreAllMocks() })

describe('useShoppingLists', () => {
  it('carga las listas activas con sus ítems ordenados y los datos de compartidas', () => {
    expect(lists().map((entry) => entry.id)).toEqual(['mine', 'theirs'])
    expect(byName('Semana').items.map((entry) => entry.name)).toEqual(['Leche', 'Pan'])
    expect(byName('Semana').memberIds).toEqual(['u2'])
    expect(byName('De casa')).toMatchObject({ sharedWithMe: true, sharedCategories: [{ id: 'c2', name: 'Lácteos' }] })
  })

  it('crea una lista y le agrega un ítem con su total', async () => {
    let id = ''
    await run(() => { id = hook.current.createList('Feria', 'CLP') })
    await run(() => hook.current.addItem(id, { name: 'Tomates', quantity: '  ', quantityValue: 2, quantityUnit: 'kg', unitPrice: 1500 }))
    expect(fake.table('lists').find((row) => row.id === id)).toMatchObject({ name: 'Feria', currency: 'CLP', is_template: false })
    expect(fake.table('items').find((row) => row.list_id === id))
      .toMatchObject({ name: 'Tomates', quantity: null, price: 3000, done: false })
    expect(byName('Feria').items[0].price).toBe(3000)
  })

  it('marca, desmarca y vacía los comprados, y permite recuperarlos', async () => {
    await run(() => hook.current.toggleItem('mine', 'a'))
    expect(fake.table('items').find((row) => row.id === 'a')!.done).toBe(true)
    let removed = byName('Semana').items
    await run(() => { removed = hook.current.clearCompleted('mine') })
    expect(removed).toHaveLength(2)
    expect(fake.table('items')).toHaveLength(0)
    await run(() => hook.current.restoreItems('mine', removed))
    expect(fake.table('items').map((row) => row.id).sort()).toEqual(['a', 'b'])
    await run(() => hook.current.uncheckAll('mine'))
    expect(fake.table('items').every((row) => row.done === false)).toBe(true)
  })

  it('copia una lista con ids nuevos, todo sin marcar y sin compartirla', async () => {
    const categories: Category[] = []
    await run(() => hook.current.duplicateList('mine', categories))
    const copy = byName('Semana (copia)')
    expect(copy.memberIds).toBeUndefined()
    expect(copy.items.map((entry) => entry.done)).toEqual([false, false])
    expect(copy.items.map((entry) => entry.id)).not.toContain('a')
    expect(fake.table('items')).toHaveLength(4)
  })

  it('agrega texto compartido sin repetir lo que ya está pendiente', async () => {
    let added = 0
    await run(() => { added = hook.current.addItems('mine', [{ name: 'leche' }, { name: 'Pan' }, { name: 'Arroz' }, { name: 'arroz' }]) })
    // «Pan» está comprado, así que se vuelve a anotar.
    expect(added).toBe(2)
    expect(byName('Semana').items.map((entry) => entry.name)).toEqual(['Leche', 'Pan', 'Pan', 'Arroz'])
  })

  it('salir de una lista ajena borra solo mi acceso', async () => {
    fake.seed('list_members', [{ list_id: 'theirs', user_id: 'u1' }, { list_id: 'theirs', user_id: 'u3' }])
    await run(() => hook.current.leaveList('theirs'))
    expect(fake.table('list_members')).toEqual([{ list_id: 'theirs', user_id: 'u3' }])
    expect(fake.table('lists').some((row) => row.id === 'theirs')).toBe(true)
    expect(lists().map((entry) => entry.id)).toEqual(['mine'])
  })

  it('guarda y quita el presupuesto junto con su moneda', async () => {
    await run(() => hook.current.setListBudget('mine', 20000, 'CLP'))
    expect(fake.table('lists')[0]).toMatchObject({ budget: 20000, budget_currency: 'CLP' })
    await run(() => hook.current.setListBudget('mine', undefined, 'CLP'))
    expect(fake.table('lists')[0]).toMatchObject({ budget: null, budget_currency: null })
  })

  it('reordena mediante el RPC', async () => {
    await run(() => hook.current.reorderItems('mine', ['b', 'a']))
    expect(fake.rpcCalls).toEqual([{ fn: 'reorder_items', args: { p_list_id: 'mine', p_ids: ['b', 'a'] } }])
    expect(byName('Semana').items.find((entry) => entry.id === 'b')!.position).toBe(0)
  })

  it('importa un respaldo como listas nuevas y asocia categorías por nombre', async () => {
    await run(() => hook.current.importBackup(
      { lists: [{ name: 'Semana', items: [{ name: 'Yogur', done: false, categoryName: 'LÁCTEOS' }] }] } as never,
      [{ id: 'c1', name: 'Lácteos', icon: '🥛', position: 0 }],
    ))
    expect(lists().filter((entry) => entry.name === 'Semana')).toHaveLength(2)
    expect(fake.table('items').find((row) => row.name === 'Yogur')!.category_id).toBe('c1')
  })

  it('repite una compra solo con lo que se compró', async () => {
    const purchase = { name: 'Semana', currency: 'CLP', items: [
      { id: 'x', name: 'Café', done: true, position: 0 }, { id: 'y', name: 'Té', done: false, position: 1 },
    ] } as Purchase
    await run(() => hook.current.repeatPurchase(purchase, []))
    expect(byName('Semana (nueva compra)').items.map((entry) => entry.name)).toEqual(['Café'])
  })

  it('sin conexión muestra los cambios, los conserva al reabrir y los envía al volver', async () => {
    online = false
    await run(() => hook.current.addItem('mine', { name: 'Huevos' }))
    expect(fake.table('items')).toHaveLength(2)
    await hook.unmount()
    outbox.setOutboxUser(null); outbox.setOutboxUser('u1')
    hook = await mount()
    expect(byName('Semana').items.map((entry) => entry.name)).toContain('Huevos')
    online = true
    await run(() => outbox.flush())
    expect(fake.table('items').map((row) => row.name)).toContain('Huevos')
    expect(outbox.getPendingCount()).toBe(0)
  })
})
