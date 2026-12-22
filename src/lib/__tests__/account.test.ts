// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'

const storage = vi.hoisted(() => ({ list: vi.fn(), remove: vi.fn() }))
const rpc = vi.hoisted(() => vi.fn())
vi.mock('../supabaseClient', () => ({ supabase: { storage: { from: () => storage }, rpc } }))
import { deleteAccount } from '../account'

beforeEach(() => {
  vi.resetAllMocks()
  rpc.mockResolvedValue({ error: null })
  storage.list.mockResolvedValue({ data: [], error: null })
})

describe('eliminar la cuenta', () => {
  it('borra las fotos de ambas carpetas antes de eliminar la cuenta', async () => {
    storage.list
      .mockResolvedValueOnce({ data: [{ id: '1', name: 'a.jpg' }, { id: null, name: 'catalog' }], error: null })
      .mockResolvedValueOnce({ data: [{ id: null, name: 'catalog' }], error: null })
      .mockResolvedValueOnce({ data: [{ id: '2', name: 'b.jpg' }], error: null })
    storage.remove.mockResolvedValue({ data: [{}], error: null })
    await deleteAccount('u')
    expect(storage.remove.mock.calls).toEqual([[['u/a.jpg']], [['u/catalog/b.jpg']]])
    expect(rpc).toHaveBeenCalledWith('delete_account')
  })
  it('no elimina la cuenta si no puede borrar las fotos', async () => {
    storage.list.mockResolvedValue({ data: [{ id: '1', name: 'a.jpg' }], error: null })
    storage.remove.mockResolvedValue({ data: [], error: null })
    await expect(deleteAccount('u')).rejects.toThrow('fotos')
    expect(rpc).not.toHaveBeenCalled()
  })
  it('informa si el servidor rechaza la eliminación', async () => {
    rpc.mockResolvedValue({ error: { message: 'x' } })
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await expect(deleteAccount('u')).rejects.toThrow('No se pudo eliminar la cuenta')
  })
})
