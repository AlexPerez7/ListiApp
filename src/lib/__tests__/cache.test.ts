// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'
import { beforeEach, describe, expect, it, vi } from 'vitest'

/** Simula volver a abrir la app: módulo nuevo, sin nada en memoria. */
async function reopen() {
  vi.resetModules()
  return import('../cache')
}
const settle = () => new Promise((resolve) => setTimeout(resolve, 20))

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory()
  localStorage.clear()
})

describe('copia local en IndexedDB', () => {
  it('conserva los datos al reabrir sin usar localStorage', async () => {
    const cache = await reopen()
    await cache.preloadCache('u1')
    cache.writeCache('u1', 'lists', [{ id: 'l1' }])
    await settle()
    expect(localStorage.length).toBe(0)
    const again = await reopen()
    await again.preloadCache('u1')
    expect(again.readCache('u1', 'lists')).toEqual([{ id: 'l1' }])
  })
  it('migra la copia anterior de localStorage y no toca la cola', async () => {
    localStorage.setItem('listiapp-cache:u1:lists', JSON.stringify([{ id: 'vieja' }]))
    localStorage.setItem('listiapp-outbox:u1', '[1]')
    const cache = await reopen()
    await cache.preloadCache('u1')
    expect(cache.readCache('u1', 'lists')).toEqual([{ id: 'vieja' }])
    await settle()
    expect(localStorage.getItem('listiapp-cache:u1:lists')).toBeNull()
    expect(localStorage.getItem('listiapp-outbox:u1')).toBe('[1]')
    const again = await reopen()
    await again.preloadCache('u1')
    expect(again.readCache('u1', 'lists')).toEqual([{ id: 'vieja' }])
  })
  it('al borrar una cuenta conserva la de otra persona y no vuelve a escribir', async () => {
    const cache = await reopen()
    await cache.preloadCache('u1'); await cache.preloadCache('u2')
    cache.writeCache('u1', 'lists', [1]); cache.writeCache('u2', 'lists', [2])
    await cache.clearCache('u1')
    cache.writeCache('u1', 'lists', [3])
    await settle()
    const again = await reopen()
    await again.preloadCache('u1'); await again.preloadCache('u2')
    expect(again.readCache('u1', 'lists')).toBeNull()
    expect(again.readCache('u2', 'lists')).toEqual([2])
  })
  it('si IndexedDB falla no pisa la copia guardada', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const cache = await reopen()
    await cache.preloadCache('u1')
    cache.writeCache('u1', 'lists', [1])
    await settle()
    const broken = await reopen()
    const spy = vi.spyOn(indexedDB, 'open').mockImplementation(() => { throw new Error('bloqueada') })
    await broken.preloadCache('u1')
    broken.writeCache('u1', 'lists', [])
    spy.mockRestore()
    expect(localStorage.length).toBe(0)
    const again = await reopen()
    await again.preloadCache('u1')
    expect(again.readCache('u1', 'lists')).toEqual([1])
  })
})
