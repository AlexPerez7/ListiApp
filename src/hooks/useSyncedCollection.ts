import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js'
import { supabase } from '../lib/supabaseClient'
import { readCache, writeCache } from '../lib/cache'
import { getOutboxUser, getOutboxVersion, getPendingCount, onOutboxError, onOutboxRecovery, subscribeOutbox, whenOutboxIdle } from '../lib/outbox'

type DbRow = Record<string, unknown>
export type RealtimePayload = RealtimePostgresChangesPayload<DbRow>

interface RealtimeSource<T> {
  table: string
  /** La tabla tiene `user_id`: Realtime solo envía los cambios de esta cuenta. */
  byUser?: boolean
  apply: (prev: T[], payload: RealtimePayload) => T[]
  /** El aviso no trae los datos necesarios: hay que volver a leer del servidor. */
  refetchOn?: (payload: RealtimePayload) => boolean
}

interface Options<T> {
  userId: string
  /** Nombre de la copia local (y del canal de Realtime). */
  name: string
  /** Lee todo desde el servidor. Devuelve null si falla. */
  fetchAll: () => Promise<T[] | null>
  realtime: RealtimeSource<T>[]
  /** Corre tras la primera lectura exitosa (ej: sembrar datos iniciales). Devuelve los datos a usar. */
  afterFirstFetch?: (rows: T[]) => Promise<T[]>
}

const REFRESH_THROTTLE_MS = 15000
// Esperas antes de repetir una lectura fallida (p. ej. un rechazo pasajero del
// servidor). Agotadas, se vuelve a intentar al reconectar o al volver a la app.
const RETRY_DELAYS_MS = [2000, 5000, 15000]

// Colección sincronizada con Supabase: abre con la copia local, se actualiza
// desde el servidor y por Realtime, y se vuelve a leer al recuperar la
// conexión o al volver a la app. Mientras hay cambios locales sin enviar
// (ver lib/outbox.ts) no pisa la pantalla con datos viejos del servidor.
export function useSyncedCollection<T>(options: Options<T>) {
  const { userId, name } = options
  const optionsRef = useRef(options)
  useEffect(() => {
    optionsRef.current = options
  })

  const [initial] = useState(() => readCache<T[]>(userId, name))
  const [data, setData] = useState<T[]>(initial ?? [])
  const [loading, setLoading] = useState(initial === null)

  const firstFetchDoneRef = useRef(false)
  const missedEventsRef = useRef(false)
  const lastFetchRef = useRef(0)
  const activeRef = useRef(true)
  const retriesRef = useRef(0)
  const retryTimerRef = useRef<number | undefined>(undefined)
  const refetchRef = useRef<() => Promise<void>>(undefined)

  useEffect(() => {
    writeCache(userId, name, data)
  }, [userId, name, data])

  const inFlightRef = useRef<Promise<void> | null>(null)

  const runFetch = useCallback(async () => {
    for (let attempt = 0; attempt < 3; attempt++) {
      await whenOutboxIdle()
      if (!activeRef.current || getOutboxUser() !== userId) return
      const versionAtStart = getOutboxVersion()
      let rows = await optionsRef.current.fetchAll()
      if (!activeRef.current || getOutboxUser() !== userId) return
      if (rows === null) {
        // Sin conexión no se insiste: el evento `online` ya vuelve a leer.
        const delay = navigator.onLine ? RETRY_DELAYS_MS[retriesRef.current] : undefined
        if (delay !== undefined) {
          retriesRef.current++
          window.clearTimeout(retryTimerRef.current)
          retryTimerRef.current = window.setTimeout(() => void refetchRef.current?.(), delay)
        }
        return
      }
      // Hubo cambios locales mientras leíamos: esta lectura ya está obsoleta.
      if (versionAtStart !== getOutboxVersion() || getPendingCount() > 0) continue

      if (!firstFetchDoneRef.current) {
        firstFetchDoneRef.current = true
        if (optionsRef.current.afterFirstFetch) {
          rows = await optionsRef.current.afterFirstFetch(rows)
          if (!activeRef.current || getOutboxUser() !== userId) return
        }
      }
      missedEventsRef.current = false
      retriesRef.current = 0
      window.clearTimeout(retryTimerRef.current)
      lastFetchRef.current = Date.now()
      setData(rows)
      return
    }
  }, [userId])

  // Las lecturas simultáneas comparten una sola petición.
  const refetch = useCallback((): Promise<void> => {
    inFlightRef.current ??= runFetch().finally(() => {
      inFlightRef.current = null
    })
    return inFlightRef.current
  }, [runFetch])

  useEffect(() => {
    activeRef.current = true
    refetchRef.current = refetch
    void refetch().finally(() => {
      if (activeRef.current) setLoading(false)
    })

    let debounce: number | undefined
    const refetchSoon = () => {
      window.clearTimeout(debounce)
      retriesRef.current = 0
      debounce = window.setTimeout(() => void refetch(), 400)
    }

    let channel = supabase.channel(`sync-${name}-${userId}`)
    for (const source of optionsRef.current.realtime) {
      const receive = (payload: RealtimePayload) => {
        if (getOutboxUser() !== userId) return
        // Con cambios propios en vuelo, el eco del servidor puede llegar
        // desordenado y revertir lo que se ve: lo saltamos y releemos al terminar.
        if (getPendingCount() > 0) {
          missedEventsRef.current = true
          return
        }
        setData((prev) => source.apply(prev, payload))
        if (source.refetchOn?.(payload)) refetchSoon()
      }
      const target = { schema: 'public', table: source.table }
      if (source.byUser) {
        const filter = `user_id=eq.${userId}`
        // Los borrados no admiten filtro en Realtime: van aparte, sin él.
        channel = channel
          .on<DbRow>('postgres_changes', { ...target, event: 'INSERT', filter }, receive)
          .on<DbRow>('postgres_changes', { ...target, event: 'UPDATE', filter }, receive)
          .on<DbRow>('postgres_changes', { ...target, event: 'DELETE' }, receive)
      } else {
        channel = channel.on<DbRow>('postgres_changes', { ...target, event: '*' }, receive)
      }
    }
    channel.subscribe()

    const unsubscribeOutbox = subscribeOutbox(() => {
      if (getPendingCount() === 0 && missedEventsRef.current) refetchSoon()
    })
    const unsubscribeErrors = onOutboxError(refetchSoon)
    const unsubscribeRecovery = onOutboxRecovery(refetchSoon)

    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastFetchRef.current > REFRESH_THROTTLE_MS) {
        refetchSoon()
      }
    }
    window.addEventListener('online', refetchSoon)
    document.addEventListener('visibilitychange', onVisible)

    return () => {
      activeRef.current = false
      window.clearTimeout(debounce)
      window.clearTimeout(retryTimerRef.current)
      unsubscribeOutbox()
      unsubscribeErrors()
      unsubscribeRecovery()
      window.removeEventListener('online', refetchSoon)
      document.removeEventListener('visibilitychange', onVisible)
      void supabase.removeChannel(channel)
    }
  }, [name, refetch, userId])

  return { data, setData: setData as Dispatch<SetStateAction<T[]>>, loading, refetch }
}
