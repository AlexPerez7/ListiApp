// Copia local de los datos del usuario, para que la app abra al instante y siga
// siendo usable sin conexión. Vive en IndexedDB (localStorage se queda corto) y
// se carga a memoria antes de mostrar la app, así la lectura es inmediata.
import { showToast } from './toast'

const PREFIX = 'listiapp-cache'
const DB_NAME = 'listiapp'
const STORE = 'cache'
const LOAD_TIMEOUT_MS = 4000

// `local`: sin IndexedDB, se usa localStorage. `off`: no se pudo leer la copia,
// así que no se escribe nada para no pisarla con datos vacíos.
type Mode = 'idb' | 'local' | 'off'
const modes = new Map<string, Mode>()
const memory = new Map<string, unknown>()
let connection: Promise<IDBDatabase> | null = null
let warned = false

const userPrefix = (userId: string) => `${PREFIX}:${userId}:`
const keyFor = (userId: string, name: string) => userPrefix(userId) + name

function open(): Promise<IDBDatabase> {
  connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE)
    request.onsuccess = () => {
      const db = request.result
      db.onversionchange = () => db.close()
      db.onclose = () => { connection = null }
      resolve(db)
    }
    request.onerror = () => reject(request.error)
  }).catch((error: unknown) => {
    connection = null
    throw error
  })
  return connection
}

/** Ejecuta una operación y espera a que la transacción quede confirmada. */
async function transaction<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => () => T): Promise<T> {
  const db = await open()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode)
    const result = run(tx.objectStore(STORE))
    tx.oncomplete = () => resolve(result())
    tx.onerror = tx.onabort = () => reject(tx.error)
  })
}

const rangeFor = (userId: string) => IDBKeyRange.bound(userPrefix(userId), `${userPrefix(userId)}\uffff`)

function legacyKeys(userId: string): string[] {
  try {
    return Object.keys(localStorage).filter((key) => key.startsWith(userPrefix(userId)))
  } catch {
    return []
  }
}

function readLegacy(key: string): unknown {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as unknown) : null
  } catch {
    return null
  }
}

function removeLegacy(key: string) {
  try {
    localStorage.removeItem(key)
  } catch {
    // nada que limpiar
  }
}

async function save(key: string, value: unknown): Promise<void> {
  try {
    await transaction('readwrite', (store) => {
      store.put(value, key)
      return () => undefined
    })
    removeLegacy(key)
  } catch (error) {
    console.error('No se pudo guardar la copia local:', error)
    if (warned) return
    warned = true
    showToast({ kind: 'error', message: 'No se pudo guardar la copia para usar sin conexión. Revisa el espacio libre del dispositivo.' })
  }
}

async function load(userId: string, cancelled: () => boolean): Promise<void> {
  const stored = await transaction('readonly', (store) => {
    const keys = store.getAllKeys(rangeFor(userId))
    const values = store.getAll(rangeFor(userId))
    return () => keys.result.map((key, index) => [String(key), values.result[index] as unknown] as const)
  })
  if (cancelled()) return
  for (const [key, value] of stored) memory.set(key, value)
  // Copia de versiones anteriores (o escrita sin IndexedDB): es la más reciente.
  // Solo se borra de localStorage cuando ya quedó guardada en IndexedDB.
  for (const key of legacyKeys(userId)) {
    const value = readLegacy(key)
    if (value === null) continue
    memory.set(key, value)
    void save(key, value)
  }
  modes.set(userId, 'idb')
}

/** Carga la copia del usuario en memoria. Llamar antes de `readCache`. */
export async function preloadCache(userId: string): Promise<void> {
  if (typeof indexedDB === 'undefined') {
    modes.set(userId, 'local')
    return
  }
  // Pide al navegador que no borre los datos si le falta espacio.
  void navigator.storage?.persist?.().catch(() => {})
  let timedOut = false
  let timer: number | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = window.setTimeout(() => { timedOut = true; reject(new Error('IndexedDB no respondió')) }, LOAD_TIMEOUT_MS)
  })
  try {
    await Promise.race([load(userId, () => timedOut), timeout])
  } catch (error) {
    console.error('No se pudo leer la copia local:', error)
    modes.set(userId, 'off')
  } finally {
    window.clearTimeout(timer)
  }
}

export function readCache<T>(userId: string, name: string): T | null {
  const key = keyFor(userId, name)
  if ((modes.get(userId) ?? 'local') === 'local') return readLegacy(key) as T | null
  return (memory.get(key) as T | undefined) ?? null
}

export function writeCache(userId: string, name: string, value: unknown): void {
  const key = keyFor(userId, name)
  const mode = modes.get(userId) ?? 'local'
  if (mode === 'off') return
  if (mode === 'idb') {
    memory.set(key, value)
    void save(key, value)
    return
  }
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Sin espacio o localStorage bloqueado: la app sigue funcionando sin caché.
  }
}

export async function clearCache(userId: string): Promise<void> {
  for (const key of legacyKeys(userId)) removeLegacy(key)
  for (const key of memory.keys()) if (key.startsWith(userPrefix(userId))) memory.delete(key)
  // Nada más se escribe hasta que se vuelva a cargar la cuenta.
  if (modes.get(userId) === 'idb') modes.set(userId, 'off')
  if (typeof indexedDB === 'undefined') return
  try {
    await transaction('readwrite', (store) => {
      store.delete(rangeFor(userId))
      return () => undefined
    })
  } catch (error) {
    console.error('No se pudo borrar la copia local:', error)
  }
}
