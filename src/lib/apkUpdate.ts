// Aviso de APK nuevo. La web de la app se actualiza sola (ver appUpdate.ts);
// esto solo cubre la parte nativa: se compara la versión instalada con la
// última publicada en GitHub. Fuera de la app para Android no consulta nada.
import { useSyncExternalStore } from 'react'
import { ANDROID_PACKAGE, installedApkVersion } from './widgetLink'

export const LATEST_RELEASE_API = 'https://api.github.com/repos/AlexPerez7/ListiApp/releases/latest'
const CACHE_KEY = 'listiapp-apk-latest'
const DISMISSED_KEY = 'listiapp-apk-dismissed'
// GitHub limita las consultas sin cuenta (60 por hora y por IP).
const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000

let available: string | null = null
let notice: string | null = null
const listeners = new Set<() => void>()

export function isNewerVersion(candidate: string, current: string): boolean {
  const a = candidate.split('.').map(Number)
  const b = current.split('.').map(Number)
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const difference = (a[i] ?? 0) - (b[i] ?? 0)
    if (difference !== 0) return difference > 0
  }
  return false
}

export function releaseVersion(release: unknown): string | null {
  const tag = (release as { tag_name?: unknown } | null)?.tag_name
  return typeof tag === 'string' ? (/^android-v(\d+(?:\.\d+)*)$/.exec(tag)?.[1] ?? null) : null
}

function readCache(): { version: string; at: number } | null {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null') as { version: string; at: number } | null
  } catch {
    return null
  }
}

function dismissedVersion(): string | null {
  try {
    return localStorage.getItem(DISMISSED_KEY)
  } catch {
    return null
  }
}

function update(next: string | null) {
  const nextNotice = next === dismissedVersion() ? null : next
  if (next === available && nextNotice === notice) return
  available = next
  notice = nextNotice
  for (const listener of listeners) listener()
}

function publish(latest: string, installed: string) {
  update(isNewerVersion(latest, installed) ? latest : null)
}

/** No volver a mostrar la franja para esta versión; Ajustes sigue ofreciendo la descarga. */
export function dismissApkNotice(): void {
  if (!available) return
  try {
    localStorage.setItem(DISMISSED_KEY, available)
  } catch {
    // sin almacenamiento el aviso vuelve al abrir la app
  }
  notice = null
  for (const listener of listeners) listener()
}

type RelatedAppsNavigator = Navigator & {
  getInstalledRelatedApps?: () => Promise<{ id?: string; version?: string }[]>
}

/**
 * Versión que Android dice tener instalada ahora. La que llega en la dirección
 * queda vieja si, tras instalar, el teléfono retoma la página ya abierta.
 * Requiere `related_applications` en el manifiesto web (ver vite.config.ts).
 */
async function deviceApkVersion(): Promise<string | null> {
  try {
    const apps = await (navigator as RelatedAppsNavigator).getInstalledRelatedApps?.()
    return apps?.find((app) => app.id === ANDROID_PACKAGE)?.version || null
  } catch {
    return null
  }
}

/** `force` ignora la última consulta guardada (botón «Buscar actualización»). */
export async function checkApkUpdate(force = false): Promise<void> {
  const reported = installedApkVersion()
  if (!reported) return
  const installed = (await deviceApkVersion()) ?? reported
  const cached = readCache()
  if (cached) publish(cached.version, installed)
  if (!force && cached && Date.now() - cached.at < CHECK_INTERVAL_MS) return
  try {
    const response = await fetch(LATEST_RELEASE_API, { headers: { accept: 'application/vnd.github+json' } })
    if (!response.ok) return
    const version = releaseVersion(await response.json())
    if (!version) return
    publish(version, installed)
    localStorage.setItem(CACHE_KEY, JSON.stringify({ version, at: Date.now() }))
  } catch {
    // Sin conexión o sin almacenamiento: se vuelve a intentar al abrir la app.
  }
}

/** Comprueba al abrir y al volver a la app (p. ej. después de instalar). */
export function initApkUpdate(): void {
  void checkApkUpdate()
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void checkApkUpdate()
  })
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Versión del APK que falta instalar, o null. */
export function useApkUpdate(): string | null {
  return useSyncExternalStore(subscribe, () => available)
}

/** Igual, pero null si la persona ya cerró el aviso de esa versión. */
export function useApkNotice(): string | null {
  return useSyncExternalStore(subscribe, () => notice)
}
