// Vinculación del widget de Android (carpeta android-widget/). El widget no usa
// la sesión: recibe un código que solo permite leer las listas (ver widget_lists).
import { supabase } from './supabaseClient'

export const WIDGET_APK_URL = 'https://github.com/AlexPerez7/ListiApp/releases/latest/download/listiapp-widget.apk'
export const WIDGET_PACKAGE = 'io.github.alexperez7.listiapp.widget'

/** Enlace que solo puede abrir la app del widget: el paquete va fijado en el intent. */
export function widgetIntentUrl(token: string, config: { supabaseUrl: string; key: string; appUrl: string }): string {
  const params = new URLSearchParams({ token, api: config.supabaseUrl, key: config.key, app: config.appUrl })
  return `intent://vincular?${params}#Intent;scheme=listiapp-widget;package=${WIDGET_PACKAGE};end`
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
    appUrl: new URL(import.meta.env.BASE_URL, window.location.origin).href,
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
