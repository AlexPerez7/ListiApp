import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { buildCsp } from './src/lib/csp.ts'
import { isPublicSupabaseKey } from './src/lib/publicKey.ts'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8'))

// Ruta desde la que se sirve la app. En GitHub Pages es el nombre del
// repositorio (el workflow de deploy define BASE_PATH=/ListiApp/); en
// desarrollo o con dominio propio es la raíz.
const base = process.env.BASE_PATH ?? '/'

// Inserta la CSP solo en el build: en desarrollo Vite necesita scripts en línea.
function contentSecurityPolicy(supabaseUrl: string | undefined): Plugin {
  return {
    name: 'listiapp-csp',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(source) {
        // El navegador normaliza los saltos de línea antes de calcular el hash.
        const html = source.replace(/\r\n/g, '\n')
        const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
          .map((match) => createHash('sha256').update(match[1]).digest('base64'))
        const meta = `<meta http-equiv="Content-Security-Policy" content="${buildCsp(supabaseUrl, hashes)}" />`
        return html.replace('<meta charset="UTF-8" />', `$&\n    ${meta}`)
      },
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd()), ...process.env }
  const key = env.VITE_SUPABASE_ANON_KEY
  if (key && !isPublicSupabaseKey(key)) {
    throw new Error('VITE_SUPABASE_ANON_KEY debe ser una clave pública publishable o anon. Las claves administrativas no pueden usarse en el frontend.')
  }
  return {
  base,
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  build: {
    // Las fotos de productos (WebP, ~1-5 kB) quedan por debajo del límite de
    // inlining por defecto (4 kB) y terminarían embebidas en base64 dentro
    // del bundle JS: cada deploy obligaría a descargarlas de nuevo aunque no
    // cambien. Como archivos aparte conservan su nombre con hash y el
    // service worker solo baja las que cambiaron.
    assetsInlineLimit: 0,
    // Las librerías cambian poco: en archivos aparte, una versión nueva de la
    // app no obliga a volver a descargarlas.
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: 'supabase', test: /node_modules[\\/]@supabase[\\/]/ },
          ],
        },
      },
    },
  },
  plugins: [
    react(),
    contentSecurityPolicy(env.VITE_SUPABASE_URL),
    VitePWA({
      // 'prompt': la versión nueva se descarga pero no se activa sola; la
      // persona decide cuándo actualizar (ver src/lib/appUpdate.ts).
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'favicon.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'ListiApp',
        short_name: 'ListiApp',
        description: 'Listas de compras simples, rápidas y siempre a mano.',
        theme_color: '#4CAF93',
        background_color: '#F5F7F3',
        lang: 'es',
        // Permite saber qué versión de la app para Android está instalada (ver apkUpdate.ts).
        related_applications: [{ platform: 'play', id: 'io.github.alexperez7.listiapp', url: 'https://github.com/AlexPerez7/ListiApp/releases/latest' }],
        prefer_related_applications: false,
        categories: ['shopping', 'productivity'],
        display: 'standalone',
        id: base,
        start_url: base,
        shortcuts: [
          { name: 'Nueva lista', url: `${base}#/nueva`, icons: [{ src: 'pwa-192x192.png', sizes: '192x192' }] },
          { name: 'Historial', url: `${base}#/historial`, icons: [{ src: 'pwa-192x192.png', sizes: '192x192' }] },
        ],
        share_target: { action: base, method: 'GET', params: { title: 'title', text: 'text' } },
        scope: base,
        orientation: 'portrait',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,ico,woff2}'],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  }
})
