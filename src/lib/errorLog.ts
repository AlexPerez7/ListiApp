// Registro mínimo de errores de la app en Supabase. No pasa por la cola: no son
// datos de la persona y, si no se pueden enviar, simplemente se descartan.
import { supabase } from './supabaseClient'

const MAX_PER_SESSION = 5
const seen = new Set<string>()

/** Quita datos que puedan identificar a alguien antes de enviar el texto. */
export function sanitize(text: string, limit: number): string {
  return text
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '<correo>')
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '<id>')
    .replace(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g, '<token>')
    // Parámetros y fragmentos de las URL (pueden llevar tokens de acceso).
    .replace(/(https?:\/\/[^\s?#)]+)[?#][^\s):]*/g, '$1')
    .slice(0, limit)
}

export function reportError(error: unknown): void {
  const message = sanitize(error instanceof Error ? `${error.name}: ${error.message}` : String(error), 500)
  if (!navigator.onLine || seen.has(message) || seen.size >= MAX_PER_SESSION) return
  seen.add(message)
  const stack = error instanceof Error && error.stack ? sanitize(error.stack, 2000) : null
  void (async () => {
    try {
      const { data } = await supabase.auth.getSession()
      if (data.session) await supabase.from('client_errors').insert({ version: __APP_VERSION__, message, stack })
    } catch {
      // Informar un error nunca debe provocar otro.
    }
  })()
}

export function initErrorLog(): void {
  window.addEventListener('error', (event) => reportError(event.error ?? event.message))
  window.addEventListener('unhandledrejection', (event) => reportError(event.reason))
}
