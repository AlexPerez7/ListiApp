// App de Android (carpeta android/) y vinculación de su widget. El widget no puede
// usar la sesión de la web: recibe un código que solo permite leer las listas.
import { supabase } from './supabaseClient'

export const ANDROID_APK_URL = 'https://github.com/AlexPerez7/ListiApp/releases/latest/download/listiapp.apk'
export const ANDROID_PACKAGE = 'io.github.alexperez7.listiapp'

const APP_KEY = 'listiapp-android'

/** La app de Android se identifica como origen solo en la primera carga: se recuerda al abrir. */
export function detectAndroidApp(): void {
  if (!document.referrer.startsWith(`android-app://${ANDROID_PACKAGE}`)) return
  try {
    sessionStorage.setItem(APP_KEY, '1')
  } catch {
    // sin almacenamiento solo se muestra un paso de más al vincular el widget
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
