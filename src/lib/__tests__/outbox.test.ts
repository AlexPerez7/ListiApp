// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type Result = { error: { message: string } | null; status: number; count?: number }
const results: Result[] = []
const calls: string[] = []

function nextResult(call: string): Promise<Result> {
  calls.push(call)
  return Promise.resolve(results.shift() ?? { error: null, status: 200 })
}

type Refresh = { data: { session: object | null }; error: { name: string; message: string; status?: number } | null }
const retryable: Refresh = { data: { session: null }, error: { name: 'AuthRetryableFetchError', message: 'sin red', status: 0 } }
const auth = vi.hoisted(() => ({ refresh: vi.fn(), signOut: vi.fn(async () => ({ error: null })) }))

vi.mock('../supabaseClient', () => ({
  supabase: {
    auth: { refreshSession: auth.refresh, signOut: auth.signOut },
    rpc: (fn: string) => nextResult(`rpc ${fn}`),
    from: (table: string) => ({
      upsert: () => nextResult(`upsert ${table}`),
      update: () => {
        const query = { eq: () => query, then: (resolve: (r: Result) => void) => nextResult(`update ${table}`).then(resolve) }
        return query
      },
      delete: () => {
        const query = { eq: () => query, then: (resolve: (r: Result) => void) => nextResult(`delete ${table}`).then(resolve) }
        return query
      },
    }),
  },
}))

const outbox = await import('../outbox')

beforeEach(() => {
  outbox.setOutboxUser(null)
  localStorage.clear()
  results.length = 0
  calls.length = 0
  auth.refresh.mockReset().mockResolvedValue(retryable)
  auth.signOut.mockClear()
})

afterEach(() => {
  outbox.setOutboxUser(null)
  vi.restoreAllMocks()
})

describe('cola de cambios', () => {
  it('finaliza tras enviar los cambios y notifica una recarga sin Realtime', async () => {
    outbox.setOutboxUser('u1')
    const refresh = vi.fn(); const unsubscribe = outbox.onOutboxRecovery(refresh)
    outbox.enqueue('marcar', { kind: 'update', table: 'items', values: { done: true }, match: { id: 'i1' } })
    outbox.enqueue('finalizar', { kind: 'rpc', fn: 'finish_purchase', args: { p_list_id: 'l1', p_purchase_id: 'p1' } })
    expect(outbox.isFinishQueued('l1')).toBe(true)
    await outbox.whenOutboxIdle()
    expect(calls).toEqual(['update items', 'rpc finish_purchase'])
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(outbox.isFinishQueued('l1')).toBe(false); unsubscribe()
  })
  it('conserva el cierre para revisar si hubo un rechazo previo', async () => {
    results.push({ error: { message: 'rechazado' }, status: 403 })
    outbox.setOutboxUser('u1')
    outbox.enqueue('marcar', { kind: 'update', table: 'items', values: { done: true }, match: { id: 'i1' } })
    outbox.enqueue('finalizar', { kind: 'rpc', fn: 'finish_purchase', args: { p_list_id: 'l1', p_purchase_id: 'p1' } })
    await outbox.whenOutboxIdle()
    expect(calls).toEqual(['update items'])
    expect(outbox.getFailedCount()).toBe(2)
    expect(outbox.getFailedChanges()[1].op).toMatchObject({ kind: 'rpc', args: { p_purchase_id: 'p1' } })
  })
  it('conserva una edición cuyo registro ya no existe, sin confundirla con un guardado exitoso', async () => {
    results.push({ error: null, status: 200, count: 0 })
    outbox.setOutboxUser('u1')
    outbox.enqueue('editar Pan', { kind: 'update', table: 'items', values: { name: 'Pan' }, match: { id: 'missing' } })
    await outbox.whenOutboxIdle()
    expect(outbox.getFailedChanges()[0]).toMatchObject({ failure: { status: 409 } })
  })
  it('acepta acciones idempotentes en grupo aunque ya no queden filas que actualizar', async () => {
    results.push({ error: null, status: 200, count: 0 })
    outbox.setOutboxUser('u1')
    outbox.enqueue('desmarcar todos', { kind: 'update', table: 'items', values: { done: false }, match: { list_id: 'list', done: true } })
    await outbox.whenOutboxIdle()
    expect(outbox.getFailedCount()).toBe(0)
  })
  it('avisa si el navegador no puede persistir cambios y conserva la cola en memoria', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    outbox.setOutboxUser('u1')
    const storage = vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw new Error('QuotaExceededError') })
    outbox.enqueue('crear', { kind: 'upsert', table: 'lists', values: { id: '1' } })
    expect(outbox.getPendingCount()).toBe(1)
    expect(outbox.getSyncIssue()).toContain('Mantén la app abierta')
    expect(outbox.saveOutbox()).toBe(false)
    storage.mockRestore()
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true)
    await outbox.flush()
    expect(outbox.getPendingCount()).toBe(0)
    expect(outbox.getSyncIssue()).toBeNull()
  })
  it.each([401, 408, 429, 500, 503])('conserva cambios tras más de cuatro errores HTTP %s y luego recupera', async (status) => {
    results.push(...Array.from({ length: 6 }, () => ({ error: { message: 'temporal' }, status })))
    outbox.setOutboxUser('u1')
    outbox.enqueue('crear', { kind: 'upsert', table: 'lists', values: { id: '1' } })
    await vi.waitFor(() => expect(outbox.getSyncIssue()).not.toBeNull())
    for (let i = 0; i < 5; i++) await outbox.flush()
    expect(outbox.getPendingCount()).toBe(1)
    expect(JSON.parse(localStorage.getItem('listiapp-outbox:u1')!)).toHaveLength(1)
    expect(outbox.getSyncIssue()).not.toBeNull()
    await outbox.flush()
    expect(outbox.getPendingCount()).toBe(0)
    expect(outbox.getSyncIssue()).toBeNull()
    expect(calls).toHaveLength(7)
  })
  it('envía los cambios en orden y queda vacía', async () => {
    outbox.setOutboxUser('u1')
    outbox.enqueue('crear', { kind: 'upsert', table: 'lists', values: { id: '1' } })
    outbox.enqueue('editar', { kind: 'update', table: 'items', values: { done: true }, match: { id: '2' } })
    outbox.enqueue('borrar', { kind: 'delete', table: 'items', match: { id: '3' } })
    await outbox.whenOutboxIdle()
    expect(calls).toEqual(['upsert lists', 'update items', 'delete items'])
    expect(outbox.getPendingCount()).toBe(0)
  })

  it('conserva los cambios si falla la red y los recupera al reabrir', async () => {
    results.push({ error: { message: 'TypeError: Failed to fetch' }, status: 0 })
    outbox.setOutboxUser('u1')
    outbox.enqueue('crear', { kind: 'upsert', table: 'lists', values: { id: '1' } })
    await vi.waitFor(() => expect(calls).toHaveLength(1))
    expect(outbox.getPendingCount()).toBe(1)

    // Simula cerrar y volver a abrir la app: la cola se lee de localStorage.
    outbox.setOutboxUser(null)
    outbox.setOutboxUser('u1')
    await outbox.whenOutboxIdle()
    expect(calls).toEqual(['upsert lists', 'upsert lists'])
  })

  it('separa un cambio rechazado, lo conserva para revisar y sigue con el resto', async () => {
    const errors: string[] = []
    const stop = outbox.onOutboxError((label) => errors.push(label))
    results.push({ error: { message: 'violates row-level security' }, status: 403 })
    outbox.setOutboxUser('u1')
    outbox.enqueue('agregar el ítem', { kind: 'upsert', table: 'items', values: { id: '1' } })
    outbox.enqueue('editar el ítem', { kind: 'update', table: 'items', values: {}, match: { id: '2' } })
    await outbox.whenOutboxIdle()
    stop()
    expect(errors).toEqual(['agregar el ítem'])
    expect(calls).toEqual(['upsert items', 'update items'])
    expect(outbox.getFailedCount()).toBe(1)
    expect(outbox.getFailedChanges()[0]).toMatchObject({ label: 'agregar el ítem', failure: { status: 403 } })
    expect(JSON.parse(localStorage.getItem('listiapp-outbox:u1')!)).toHaveLength(1)
  })

  it('recupera rechazos al volver a la misma cuenta sin reenviarlos automáticamente', async () => {
    results.push({ error: { message: 'dato inválido' }, status: 400 })
    outbox.setOutboxUser('u1')
    outbox.enqueue('crear lista', { kind: 'upsert', table: 'lists', values: { id: 'list', name: 'Compra' } })
    await outbox.whenOutboxIdle()
    const id = outbox.getFailedChanges()[0].id
    expect(outbox.saveOutbox()).toBe(true)
    outbox.setOutboxUser(null)
    outbox.setOutboxUser('u2')
    expect(outbox.getFailedCount()).toBe(0)
    outbox.setOutboxUser('u1')
    expect(outbox.getFailedChanges()[0].id).toBe(id)
    expect(calls).toHaveLength(1)
    const recovered = vi.fn()
    const stop = outbox.onOutboxRecovery(recovered)
    outbox.retryFailedChanges([id])
    await outbox.whenOutboxIdle()
    stop()
    expect(calls).toHaveLength(2)
    expect(outbox.getFailedCount()).toBe(0)
    expect(recovered).toHaveBeenCalledTimes(1)
  })

  it('solo descarta rechazos, nunca borra un cambio que ya está en reintento', async () => {
    results.push({ error: { message: 'rechazado' }, status: 403 })
    outbox.setOutboxUser('u1')
    outbox.enqueue('crear', { kind: 'upsert', table: 'lists', values: { id: '1' } })
    await outbox.whenOutboxIdle()
    const id = outbox.getFailedChanges()[0].id
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    outbox.retryFailedChanges([id])
    outbox.discardFailedChange(id)
    expect(outbox.getPendingCount()).toBe(1)
    expect(JSON.parse(localStorage.getItem('listiapp-outbox:u1')!)).toHaveLength(1)
  })

  it('lee las colas guardadas por versiones anteriores sin identificadores', async () => {
    localStorage.setItem('listiapp-outbox:u1', JSON.stringify([{ label: 'anterior', attempts: 0,
      op: { kind: 'upsert', table: 'lists', values: { id: 'old' } } }]))
    outbox.setOutboxUser('u1')
    await outbox.whenOutboxIdle()
    expect(calls).toEqual(['upsert lists'])
  })

  it('no mezcla los cambios de usuarios distintos', async () => {
    results.push({ error: { message: 'Failed to fetch' }, status: 0 })
    outbox.setOutboxUser('u1')
    outbox.enqueue('crear', { kind: 'upsert', table: 'lists', values: { id: '1' } })
    await vi.waitFor(() => expect(calls).toHaveLength(1))
    outbox.setOutboxUser('u2')
    expect(outbox.getPendingCount()).toBe(0)
  })
})

describe('sesión caducada', () => {
  it('renueva la sesión tras un 401 y reenvía el cambio sin avisar', async () => {
    results.push({ error: { message: 'JWT expired' }, status: 401 })
    auth.refresh.mockResolvedValue({ data: { session: {} }, error: null })
    outbox.setOutboxUser('u1')
    outbox.enqueue('crear', { kind: 'upsert', table: 'lists', values: { id: '1' } })
    await outbox.whenOutboxIdle()
    expect(calls).toEqual(['upsert lists', 'upsert lists'])
    expect(auth.refresh).toHaveBeenCalledTimes(1)
    expect(outbox.getSyncIssue()).toBeNull(); expect(outbox.getSessionExpired()).toBe(false)
  })
  it('pide volver a entrar si la sesión no se puede renovar y conserva la cola', async () => {
    results.push({ error: { message: 'JWT expired' }, status: 401 })
    auth.refresh.mockResolvedValue({ data: { session: null }, error: { name: 'AuthApiError', message: 'Invalid Refresh Token', status: 400 } })
    outbox.setOutboxUser('u1')
    outbox.enqueue('crear', { kind: 'upsert', table: 'lists', values: { id: '1' } })
    await vi.waitFor(() => expect(outbox.getSessionExpired()).toBe(true))
    expect(outbox.getSyncIssue()).toMatch(/sesión caducó/)
    await outbox.flush(); await outbox.flush()
    expect(calls).toHaveLength(1); expect(auth.refresh).toHaveBeenCalledTimes(1)
    expect(JSON.parse(localStorage.getItem('listiapp-outbox:u1')!)).toHaveLength(1)
    expect(await outbox.signOutKeepingChanges()).toBe(true)
    expect(auth.signOut).toHaveBeenCalledWith({ scope: 'local' })
    expect(localStorage.getItem('listiapp-outbox:u1')).not.toBeNull()
  })
  it('reintentar manualmente vuelve a probar la sesión', async () => {
    results.push({ error: { message: 'JWT expired' }, status: 401 })
    auth.refresh.mockResolvedValueOnce({ data: { session: null }, error: { name: 'AuthSessionMissingError', message: 'Auth session missing!', status: 400 } })
    outbox.setOutboxUser('u1')
    outbox.enqueue('crear', { kind: 'upsert', table: 'lists', values: { id: '1' } })
    await vi.waitFor(() => expect(outbox.getSessionExpired()).toBe(true))
    outbox.retryPendingChanges()
    await outbox.whenOutboxIdle()
    expect(outbox.getSessionExpired()).toBe(false); expect(outbox.getPendingCount()).toBe(0)
  })
  it('no confunde una caída de red al renovar con una sesión caducada', async () => {
    results.push({ error: { message: 'JWT expired' }, status: 401 })
    outbox.setOutboxUser('u1')
    outbox.enqueue('crear', { kind: 'upsert', table: 'lists', values: { id: '1' } })
    await vi.waitFor(() => expect(outbox.getSyncIssue()).not.toBeNull())
    expect(outbox.getSessionExpired()).toBe(false); expect(outbox.getPendingCount()).toBe(1)
  })
  it('no guarda la sesión como cerrada si no se pudo guardar la cola', async () => {
    results.push({ error: { message: 'caído' }, status: 500 })
    outbox.setOutboxUser('u1')
    outbox.enqueue('crear', { kind: 'upsert', table: 'lists', values: { id: '1' } })
    await vi.waitFor(() => expect(outbox.getSyncIssue()).not.toBeNull())
    const storage = vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw new Error('lleno') })
    expect(await outbox.signOutKeepingChanges()).toBe(false)
    expect(auth.signOut).not.toHaveBeenCalled()
    storage.mockRestore()
  })
})

describe('compactación de la cola', () => {
  // El primer cambio queda en vuelo mientras se encolan los siguientes.
  async function withBlockedHead(enqueueMore: () => void) {
    let release!: () => void
    results.push(new Promise<Result>((resolve) => { release = () => resolve({ error: null, status: 200 }) }) as unknown as Result)
    outbox.setOutboxUser('u1')
    outbox.enqueue('bloqueo', { kind: 'upsert', table: 'categories', values: { id: 'c0' } })
    enqueueMore()
    release()
    await outbox.whenOutboxIdle()
  }
  it('fusiona cambios consecutivos sobre la misma fila, sin tocar el que está en vuelo', async () => {
    await withBlockedHead(() => {
      outbox.enqueue('marcar', { kind: 'update', table: 'items', values: { done: true }, match: { id: 'i1' } })
      outbox.enqueue('desmarcar', { kind: 'update', table: 'items', values: { done: false }, match: { id: 'i1' } })
      outbox.enqueue('renombrar', { kind: 'update', table: 'items', values: { name: 'Pan' }, match: { id: 'i1' } })
      expect(outbox.getPendingCount()).toBe(2)
    })
    expect(calls).toEqual(['upsert categories', 'update items'])
  })
  it('no fusiona con una entrada en vuelo ni con filas distintas', async () => {
    await withBlockedHead(() => {
      outbox.enqueue('otro', { kind: 'upsert', table: 'categories', values: { id: 'c0' } })
      outbox.enqueue('a', { kind: 'update', table: 'items', values: { done: true }, match: { id: 'i1' } })
      outbox.enqueue('b', { kind: 'update', table: 'items', values: { done: true }, match: { id: 'i2' } })
      expect(outbox.getPendingCount()).toBe(4)
    })
    expect(calls).toHaveLength(4)
  })
  it('incorpora ediciones al alta pendiente y deja solo el borrado si se elimina', async () => {
    await withBlockedHead(() => {
      outbox.enqueue('crear', { kind: 'upsert', table: 'items', values: { id: 'i1', name: 'Pan' } })
      outbox.enqueue('editar', { kind: 'update', table: 'items', values: { name: 'Pan integral' }, match: { id: 'i1' } })
      expect(JSON.parse(localStorage.getItem('listiapp-outbox:u1')!)[1].op.values).toEqual({ id: 'i1', name: 'Pan integral' })
      outbox.enqueue('eliminar', { kind: 'delete', table: 'items', match: { id: 'i1' } })
      expect(outbox.getPendingCount()).toBe(2)
    })
    expect(calls).toEqual(['upsert categories', 'delete items'])
  })
  it('no fusiona un alta de varias filas ni un cambio de otra tabla', async () => {
    await withBlockedHead(() => {
      outbox.enqueue('crear', { kind: 'upsert', table: 'items', values: [{ id: 'i1' }, { id: 'i2' }] })
      outbox.enqueue('editar', { kind: 'update', table: 'items', values: { name: 'X' }, match: { id: 'i1' } })
      outbox.enqueue('lista', { kind: 'update', table: 'lists', values: { name: 'X' }, match: { id: 'i1' } })
      expect(outbox.getPendingCount()).toBe(4)
    })
  })
  it('conserva el último orden de una misma lista y no mezcla listas ni confunde con finalizar', async () => {
    await withBlockedHead(() => {
      outbox.enqueue('orden', { kind: 'rpc', fn: 'reorder_items', args: { p_list_id: 'l1', p_ids: ['a', 'b'] } })
      outbox.enqueue('orden', { kind: 'rpc', fn: 'reorder_items', args: { p_list_id: 'l1', p_ids: ['b', 'a'] } })
      expect(outbox.isFinishQueued('l1')).toBe(false)
      outbox.enqueue('orden', { kind: 'rpc', fn: 'reorder_items', args: { p_list_id: 'l2', p_ids: ['c'] } })
      expect(outbox.getPendingCount()).toBe(3)
      expect(JSON.parse(localStorage.getItem('listiapp-outbox:u1')!)[1].op.args.p_ids).toEqual(['b', 'a'])
    })
    expect(calls).toEqual(['upsert categories', 'rpc reorder_items', 'rpc reorder_items'])
  })
  it('un reordenado no dispara la recarga de recuperación ni se bloquea por rechazos previos', async () => {
    const refresh = vi.fn(); const off = outbox.onOutboxRecovery(refresh)
    results.push({ error: { message: 'rechazado' }, status: 403 })
    outbox.setOutboxUser('u1')
    outbox.enqueue('marcar', { kind: 'update', table: 'items', values: { done: true }, match: { id: 'i1' } })
    outbox.enqueue('orden', { kind: 'rpc', fn: 'reorder_items', args: { p_list_id: 'l1', p_ids: ['a'] } })
    await outbox.whenOutboxIdle()
    expect(calls).toEqual(['update items', 'rpc reorder_items'])
    expect(refresh).not.toHaveBeenCalled(); off()
  })
})
