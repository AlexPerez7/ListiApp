// Texto compartido desde otra app («Compartir → ListiApp», ver share_target en
// vite.config.ts). Se guarda al abrir para no perderlo si hay que iniciar sesión.
/** Acceso directo «Nueva lista» de la app instalada (ver vite.config.ts). */
export const NEW_LIST_HASH = '#/nueva'

const KEY = 'listiapp-shared'
const MAX_ITEMS = 100
const MAX_NAME = 120

export function captureSharedText(): void {
  const params = new URLSearchParams(window.location.search)
  if (!params.has('text') && !params.has('title')) return
  const text = params.get('text') || params.get('title') || ''
  try {
    if (text.trim()) sessionStorage.setItem(KEY, text.slice(0, 10000))
  } catch {
    // sin almacenamiento no se conserva
  }
  window.history.replaceState(null, '', window.location.pathname + window.location.hash)
}

export function readSharedText(): string | null {
  try {
    return sessionStorage.getItem(KEY)
  } catch {
    return null
  }
}

export function clearSharedText(): void {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    // nada que limpiar
  }
}

/** Una línea, un ítem. Quita viñetas, casillas, numeración y el título de una lista compartida. */
export function parseItemLines(text: string): { name: string; quantity?: string }[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('🛒') && !/^https?:\/\//i.test(line))
    .map((line) => line.replace(/^(?:\[[ xX]?\]|[☐☑✓✔•·*-]|\d{1,3}[.)](?=\s))\s*/u, '').trim())
    // «Leche (2 l)», como sale de «Compartir lista».
    .map((line) => {
      const match = line.match(/^(.+?)\s+\(([^()]{1,40})\)$/)
      return match && /\d/.test(match[2]) ? { name: match[1], quantity: match[2] } : { name: line }
    })
    .filter((item) => item.name)
    .slice(0, MAX_ITEMS)
    .map((item) => ({ ...item, name: item.name.slice(0, MAX_NAME) }))
}
