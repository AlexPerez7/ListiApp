import { useEffect, useState } from 'react'

export const wakeLockSupported = typeof navigator !== 'undefined' && 'wakeLock' in navigator

/**
 * Mantiene la pantalla encendida mientras `enabled` sea true. El navegador
 * suelta el bloqueo al ocultar la app, así que se vuelve a pedir al regresar.
 * Devuelve true solo mientras el bloqueo está realmente activo.
 */
export function useWakeLock(enabled: boolean): boolean {
  const [held, setHeld] = useState(false)
  useEffect(() => {
    if (!enabled || !wakeLockSupported) return
    let sentinel: WakeLockSentinel | null = null
    let cancelled = false
    async function acquire() {
      if (cancelled || document.visibilityState !== 'visible' || (sentinel && !sentinel.released)) return
      try {
        const next = await navigator.wakeLock.request('screen')
        if (cancelled) { void next.release(); return }
        sentinel = next
        next.addEventListener('release', () => { if (!cancelled) setHeld(false) })
        setHeld(true)
      } catch {
        // Ahorro de batería o permiso denegado: se reintenta al volver a la app.
        setHeld(false)
      }
    }
    const onVisible = () => { if (document.visibilityState === 'visible') void acquire() }
    void acquire()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisible)
      void sentinel?.release()
      setHeld(false)
    }
  }, [enabled])
  return enabled && held
}
