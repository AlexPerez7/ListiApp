// Cola de cambios pendientes de enviar a Supabase.
//
// Cada cambio se aplica primero en pantalla (optimista) y se encola acá. La
// cola se guarda en localStorage y se envía en orden: si no hay conexión los
// cambios esperan y se reintentan al volver a estar en línea, en vez de
// perderse. Los rechazos quedan en la misma cola persistente, separados de
// los envíos automáticos, para revisarlos sin bloquear cambios posteriores.
import { supabase } from './supabaseClient'

type Row = Record<string, unknown>
type Match = Record<string, string | boolean>

export type OutboxOp =
  | { kind: 'upsert'; table: string; values: Row | Row[]; onConflict?: string; ignoreDuplicates?: boolean }
  | { kind: 'update'; table: string; values: Row; match: Match }
  | { kind: 'delete'; table: string; match: Match }
  | { kind: 'rpc'; fn: 'finish_purchase' | 'reorder_items' | 'reorder_categories'; args: Row }

interface QueuedOp {
  id: string
  label: string
  op: OutboxOp
  attempts: number
  failure?: { status: number; message: string; at: number }
  retryingFailure?: boolean
}

export type FailedChange = QueuedOp & { failure: NonNullable<QueuedOp['failure']> }

const STORAGE_PREFIX = 'listiapp-outbox'
const RETRY_MIN_MS = 3000
const RETRY_MAX_MS = 30000

let userId: string | null = null
let queue: QueuedOp[] = []
let version = 0
let flushing = false
let retryDelay = RETRY_MIN_MS
let retryTimer: number | undefined
let storageIssue: string | null = null
let syncIssue: string | null = null
let sessionExpired = false
let inFlightId: string | null = null

const SESSION_EXPIRED_MESSAGE = 'Tu sesión caducó. Tus cambios siguen guardados en este dispositivo: vuelve a entrar para sincronizarlos.'

const listeners = new Set<() => void>()
const errorListeners = new Set<(label: string, message: string) => void>()
const recoveryListeners = new Set<() => void>()
let idleWaiters: (() => void)[] = []

function storageKey(id: string): string {
  return `${STORAGE_PREFIX}:${id}`
}

function persist() {
  if (!userId) return true
  try {
    if (queue.length === 0) localStorage.removeItem(storageKey(userId))
    else localStorage.setItem(storageKey(userId), JSON.stringify(queue))
    storageIssue = null
    return true
  } catch {
    storageIssue = 'No se pudieron guardar los cambios en este dispositivo. Mantén la app abierta hasta sincronizar.'
    return false
  }
}

export function saveOutbox(): boolean {
  const saved = persist()
  notify()
  return saved
}

export function getOutboxUser(): string | null { return userId }

function notify() {
  for (const listener of listeners) listener()
  if (getPendingCount() === 0 && idleWaiters.length > 0) {
    const waiters = idleWaiters
    idleWaiters = []
    for (const resolve of waiters) resolve()
  }
}

/** Activa la cola para un usuario (o la desactiva con null al cerrar sesión). */
export function setOutboxUser(nextUserId: string | null) {
  if (nextUserId === userId) return
  window.clearTimeout(retryTimer)
  retryDelay = RETRY_MIN_MS
  storageIssue = null
  syncIssue = null
  sessionExpired = false
  inFlightId = null
  userId = nextUserId
  queue = []
  if (userId) {
    try {
      const raw = localStorage.getItem(storageKey(userId))
      const parsed: unknown = raw ? JSON.parse(raw) : []
      if (Array.isArray(parsed)) queue = (parsed as QueuedOp[]).map((entry) => ({ ...entry, id: entry.id ?? crypto.randomUUID() }))
    } catch {
      queue = []
    }
  }
  version++
  notify()
  void flush()
}

export function clearOutbox(id: string) {
  if (id === userId) queue = []
  try {
    localStorage.removeItem(storageKey(id))
  } catch {
    // nada que limpiar
  }
  notify()
}

const sameRow = (a: Match, b: Match) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort())
const onlyId = (match: Match) => Object.keys(match).length === 1 && typeof match.id === 'string'
const singleRow = (values: Row | Row[]): values is Row => !Array.isArray(values)

/**
 * Fusiona el cambio nuevo con el último de la cola cuando es seguro: solo con el
 * último (así no se altera el orden respecto de otras filas, p. ej. claves
 * foráneas) y solo si todavía no se envió, no está en vuelo, no fue rechazado
 * ni se está reintentando. Devuelve true si el cambio ya quedó absorbido.
 */
function mergeIntoTail(label: string, op: OutboxOp): boolean {
  const tail = queue[queue.length - 1]
  if (!tail || tail.failure || tail.retryingFailure || tail.id === inFlightId) return false
  const previous = tail.op
  if (op.kind === 'update' && previous.kind === 'update' && previous.table === op.table && sameRow(previous.match, op.match)) {
    tail.op = { ...previous, values: { ...previous.values, ...op.values } }
    return true
  }
  if (op.kind === 'update' && previous.kind === 'upsert' && previous.table === op.table && !previous.ignoreDuplicates
    && (previous.onConflict ?? 'id') === 'id' && onlyId(op.match) && singleRow(previous.values) && previous.values.id === op.match.id) {
    tail.op = { ...previous, values: { ...previous.values, ...op.values } }
    return true
  }
  // El borrado deja el mismo resultado final con o sin el alta anterior.
  if (op.kind === 'delete' && previous.kind === 'upsert' && previous.table === op.table && !previous.ignoreDuplicates
    && (previous.onConflict ?? 'id') === 'id' && onlyId(op.match) && singleRow(previous.values) && previous.values.id === op.match.id) {
    tail.op = op
    tail.label = label
    return true
  }
  if (op.kind === 'rpc' && previous.kind === 'rpc' && op.fn === previous.fn && op.fn !== 'finish_purchase'
    && op.args.p_list_id === previous.args.p_list_id) {
    tail.op = op
    return true
  }
  return false
}

export function enqueue(label: string, op: OutboxOp) {
  if (!mergeIntoTail(label, op)) queue.push({ id: crypto.randomUUID(), label, op, attempts: 0 })
  version++
  persist()
  notify()
  void flush()
}

export function subscribeOutbox(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getPendingCount(): number {
  return queue.filter((entry) => !entry.failure).length
}

export function getFailedCount(): number {
  return queue.filter((entry) => entry.failure).length
}

export function getFailedChanges(): FailedChange[] {
  return queue.filter((entry): entry is FailedChange => Boolean(entry.failure))
}

export function isFinishQueued(listId: string): boolean {
  return queue.some((entry) => entry.op.kind === 'rpc' && entry.op.fn === 'finish_purchase' && entry.op.args.p_list_id === listId)
}

/** No envía cambios hasta que la persona pide reintentarlos. */
export function retryFailedChanges(ids: string[]) {
  const selected = new Set(ids)
  queue = queue.map((entry) => entry.failure && selected.has(entry.id)
    ? { ...entry, failure: undefined, attempts: 0, retryingFailure: true } : entry)
  version++
  persist()
  notify()
  retryPendingChanges()
}

export function discardFailedChange(id: string) {
  queue = queue.filter((entry) => entry.id !== id || !entry.failure)
  version++
  persist()
  notify()
}

export function onOutboxRecovery(listener: () => void): () => void {
  recoveryListeners.add(listener)
  return () => recoveryListeners.delete(listener)
}

export function getSyncIssue(): string | null {
  return storageIssue ?? syncIssue
}

/** La sesión ya no se puede renovar: hay que volver a iniciar sesión. */
export function getSessionExpired(): boolean {
  return sessionExpired
}

/** Cierra solo la sesión local conservando la cola y la caché de esta cuenta. */
export async function signOutKeepingChanges(): Promise<boolean> {
  if (!saveOutbox()) return false
  const { error } = await supabase.auth.signOut({ scope: 'local' })
  return !error
}

export function retryPendingChanges() {
  sessionExpired = false
  syncIssue = null
  window.clearTimeout(retryTimer)
  retryDelay = RETRY_MIN_MS
  void flush()
}

/** Cambia con cada cambio encolado: sirve para detectar lecturas obsoletas. */
export function getOutboxVersion(): number {
  return version
}

export function onOutboxError(listener: (label: string, message: string) => void): () => void {
  errorListeners.add(listener)
  return () => errorListeners.delete(listener)
}

/** Se resuelve cuando no quedan cambios por enviar. */
export function whenOutboxIdle(): Promise<void> {
  if (getPendingCount() === 0) return Promise.resolve()
  return new Promise((resolve) => idleWaiters.push(resolve))
}

async function execute(op: OutboxOp): Promise<{ status: number; message: string } | null> {
  try {
    let result: { error: { message: string } | null; status: number; count?: number | null }
    if (op.kind === 'rpc') {
      if (op.fn === 'finish_purchase' && getFailedCount() > 0) return { status: 409, message: 'Revisa los cambios rechazados antes de finalizar la compra.' }
      result = await supabase.rpc(op.fn, op.args)
    } else if (op.kind === 'upsert') {
      result = await supabase.from(op.table).upsert(op.values, { onConflict: op.onConflict ?? 'id', ignoreDuplicates: op.ignoreDuplicates ?? false })
    } else if (op.kind === 'update') {
      let query = supabase.from(op.table).update(op.values, { count: 'exact' })
      for (const [column, value] of Object.entries(op.match)) query = query.eq(column, value)
      result = await query
    } else {
      let query = supabase.from(op.table).delete()
      for (const [column, value] of Object.entries(op.match)) query = query.eq(column, value)
      result = await query
    }
    if (!result.error && op.kind === 'update' && 'id' in op.match && result.count === 0) {
      return { status: 409, message: 'El dato ya no existe o no tienes acceso para modificarlo.' }
    }
    return result.error ? { status: result.status, message: result.error.message } : null
  } catch (err) {
    return { status: 0, message: err instanceof Error ? err.message : String(err) }
  }
}

function isNetworkFailure(status: number, message: string): boolean {
  return status === 0 || /failed to fetch|networkerror|load failed|network request failed/i.test(message)
}

function isTemporaryServerFailure(status: number): boolean {
  return status === 401 || status === 408 || status === 429 || status >= 500
}

type Refresh = 'ok' | 'expired' | 'unavailable'

/** Intenta renovar la sesión tras un 401: distingue una sesión caducada de un fallo de red. */
async function refreshSession(): Promise<Refresh> {
  try {
    const { data, error } = await supabase.auth.refreshSession()
    if (!error) return data.session ? 'ok' : 'expired'
    const status = (error as { status?: number }).status
    const retryable = error.name === 'AuthRetryableFetchError' || !status || status >= 500 || status === 429
    return retryable ? 'unavailable' : 'expired'
  } catch {
    return 'unavailable'
  }
}

function scheduleRetry() {
  window.clearTimeout(retryTimer)
  retryTimer = window.setTimeout(() => void flush(), retryDelay)
  retryDelay = Math.min(retryDelay * 2, RETRY_MAX_MS)
}

export async function flush(): Promise<void> {
  if (flushing || !userId || sessionExpired || getPendingCount() === 0) return
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return

  flushing = true
  const flushingFor = userId
  let interrupted = false
  let refreshed = false
  try {
    while (getPendingCount() > 0 && userId === flushingFor) {
      const head = queue.find((entry) => !entry.failure)!
      inFlightId = head.id
      const failure = await execute(head.op)
      inFlightId = null
      // La cola cambió de usuario mientras esperábamos la respuesta.
      if (userId !== flushingFor || !queue.includes(head)) {
        interrupted = true
        break
      }

      if (failure?.status === 401 && !refreshed) {
        refreshed = true
        const outcome = await refreshSession()
        if (userId !== flushingFor || !queue.includes(head)) {
          interrupted = true
          break
        }
        if (outcome === 'ok') continue
        if (outcome === 'expired') {
          sessionExpired = true
          syncIssue = SESSION_EXPIRED_MESSAGE
          window.clearTimeout(retryTimer)
          persist()
          notify()
          return
        }
      }

      if (failure && (isNetworkFailure(failure.status, failure.message) || isTemporaryServerFailure(failure.status))) {
        head.attempts++
        syncIssue = failure.status === 401
          ? 'No se pudo validar tu sesión. Tus cambios siguen pendientes; reintentaremos la conexión.'
          : 'No se pudo sincronizar. Conservamos tus cambios y volveremos a intentarlo.'
        persist()
        notify()
        scheduleRetry()
        return
      }

      syncIssue = null
      refreshed = false
      retryDelay = RETRY_MIN_MS
      if (failure) {
        head.failure = { ...failure, at: Date.now() }
        version++
        persist()
        console.error(`No se pudo ${head.label}:`, failure.message)
        for (const listener of errorListeners) listener(head.label, failure.message)
      } else {
        queue.splice(queue.indexOf(head), 1)
        persist()
        if (head.retryingFailure || (head.op.kind === 'rpc' ? head.op.fn === 'finish_purchase' : head.op.table === 'purchase_history')) {
          for (const listener of recoveryListeners) listener()
        }
      }
      notify()
    }
  } finally {
    flushing = false
    inFlightId = null
  }
  if (interrupted) void flush()
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    retryDelay = RETRY_MIN_MS
    void flush()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void flush()
  })
}
