// App de Android (carpeta android/) y vinculación de su widget. El widget no puede
// usar la sesión de la web: recibe un código que solo permite leer las listas.
import { supabase } from './supabaseClient'

export const ANDROID_APK_URL = 'https://github.com/AlexPerez7/ListiApp/releases/latest/download/listiapp.apk'
export const ANDROID_PACKAGE = 'io.github.alexperez7.listiapp'

const APP_KEY = 'listiapp-android'
const VERSION_KEY = 'listiapp-android-version'
/** Los APK anteriores al 1.0.2 no informan su versión. */
const UNREPORTED_VERSION = '1.0.1'

/**
 * La app de Android agrega `?apk=<versión>` al abrir; las antiguas solo se
 * reconocen por el origen de la primera carga. Se recuerda para toda la sesión.
 */
export function detectAndroidApp(): void {
  const url = new URL(window.location.href)
  const version = url.searchParams.get('apk')
  if (version !== null) {
    url.searchParams.delete('apk')
    window.history.replaceState(window.history.state, '', url)
  }
  if (version === null && !document.referrer.startsWith(`android-app://${ANDROID_PACKAGE}`)) return
  try {
    sessionStorage.setItem(APP_KEY, '1')
    if (version && /^\d+(\.\d+)*$/.test(version)) sessionStorage.setItem(VERSION_KEY, version)
  } catch {
    // sin almacenamiento solo se muestra un paso de más al vincular el widget
  }
}

/** Versión del APK que abrió la web, o null fuera de la app. */
export function installedApkVersion(): string | null {
  if (!inAndroidApp()) return null
  try {
    return sessionStorage.getItem(VERSION_KEY) ?? UNREPORTED_VERSION
  } catch {
    return null
  }
}

export function inAndroidApp(): boolean {
  try {
    return sessionStorage.getItem(APP_KEY) === '1'
  } catch {
    return false
  }
}

/** Enlace que solo puede abrir ListiApp para Android: el paquete va fijado en el intent. */
export function widgetIntentUrl(token: string, config: { supabaseUrl: string; key: string }): string {
  const params = new URLSearchParams({ token, api: config.supabaseUrl, key: config.key })
  return `intent://vincular?${params}#Intent;scheme=listiapp-widget;package=${ANDROID_PACKAGE};end`
}

export async function createWidgetLink(): Promise<string> {
  const { data, error } = await supabase.rpc('create_widget_link')
  if (error) {
    console.error('createWidgetLink:', error.message)
    throw new Error('No se pudo preparar el widget. Revisa tu conexión e intenta de nuevo.')
  }
  return widgetIntentUrl(data as string, {
    supabaseUrl: import.meta.env.VITE_SUPABASE_URL,
    key: import.meta.env.VITE_SUPABASE_ANON_KEY,
  })
}

export async function countWidgetLinks(userId: string): Promise<number> {
  const { count, error } = await supabase.from('widget_links').select('id', { count: 'exact', head: true }).eq('user_id', userId)
  if (error) throw new Error('No se pudo revisar si hay widgets vinculados.')
  return count ?? 0
}

export async function removeWidgetLinks(userId: string): Promise<void> {
  const { error } = await supabase.from('widget_links').delete().eq('user_id', userId)
  if (error) throw new Error('No se pudieron desvincular los widgets. Intenta de nuevo.')
}
