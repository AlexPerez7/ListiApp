/**
 * Política de seguridad de contenido del sitio publicado. GitHub Pages no permite
 * cabeceras, así que se inserta como `<meta>` al compilar (ver vite.config.ts).
 */
export function buildCsp(supabaseUrl: string | undefined, scriptHashes: string[]): string {
  let origin = ''
  try {
    origin = supabaseUrl ? new URL(supabaseUrl).origin : ''
  } catch {
    // Sin URL válida la app muestra el aviso de configuración y no se conecta.
  }
  const realtime = origin.replace(/^http/, 'ws')
  const directives: Record<string, string[]> = {
    'default-src': ["'self'"],
    'script-src': ["'self'", ...scriptHashes.map((hash) => `'sha256-${hash}'`)],
    // React aplica estilos en línea (posición al arrastrar, colores por producto).
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': ["'self'", 'data:', 'blob:', origin],
    // api.github.com: solo para saber si hay un APK más nuevo (ver apkUpdate.ts).
    'connect-src': ["'self'", 'data:', 'blob:', origin, realtime, 'https://api.github.com'],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
  }
  return Object.entries(directives).map(([name, values]) => `${name} ${values.filter(Boolean).join(' ')}`).join('; ')
}
