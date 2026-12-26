import { defineConfig, devices } from '@playwright/test'
import { SUPABASE_URL } from './e2e/fakeSupabase.ts'

const PORT = 4173

export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.e2e.ts',
  forbidOnly: Boolean(process.env.CI),
  use: { ...devices['Pixel 7'], baseURL: `http://localhost:${PORT}/`, locale: 'es-CL' },
  // Prueba la compilación real (con service worker y CSP) en un directorio aparte.
  webServer: {
    command: `npx vite build --outDir dist-e2e && npx vite preview --outDir dist-e2e --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/`,
    timeout: 120_000,
    env: { VITE_SUPABASE_URL: SUPABASE_URL, VITE_SUPABASE_ANON_KEY: 'sb_publishable_e2e', BASE_PATH: '/' },
  },
})
