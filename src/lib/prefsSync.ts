// Sincroniza tema y moneda con la cuenta. La copia local sigue siendo la que se
// usa al abrir; los cambios se envían por la cola, como el resto de los datos.
import { enqueue, getOutboxUser, whenOutboxIdle } from './outbox'
import { CURRENCIES, getPrefs, setCurrency, setTheme, subscribePrefs, type Prefs, type ThemePref } from './prefs'
import { supabase } from './supabaseClient'

const same = (a: Prefs, b: Prefs) => a.theme === b.theme && a.currency === b.currency

export function startPrefsSync(userId: string): () => void {
  let synced = getPrefs()
  let active = true
  let pulled = false
  let applying = false

  const push = (prefs: Prefs) => {
    synced = prefs
    enqueue('guardar tus preferencias', { kind: 'upsert', table: 'user_prefs', onConflict: 'user_id',
      values: { theme: prefs.theme, currency: prefs.currency } })
  }

  const unsubscribe = subscribePrefs(() => {
    if (!applying && getOutboxUser() === userId && !same(getPrefs(), synced)) push(getPrefs())
  })

  async function pull() {
    if (pulled || !navigator.onLine) return
    const before = synced
    await whenOutboxIdle()
    const { data, error } = await supabase.from('user_prefs').select('theme,currency').maybeSingle()
    // Con error se reintenta al reconectar. Si cambiaste algo mientras, manda lo tuyo.
    if (!active || getOutboxUser() !== userId || error || pulled || synced !== before) return
    pulled = true
    const saved = data as { theme: ThemePref; currency: string } | null
    if (!saved) {
      push(getPrefs())
      return
    }
    applying = true
    setTheme(saved.theme)
    if (CURRENCIES.some((entry) => entry.code === saved.currency)) setCurrency(saved.currency)
    applying = false
    synced = getPrefs()
  }

  const retry = () => void pull().catch(() => {})
  window.addEventListener('online', retry)
  retry()

  return () => {
    active = false
    unsubscribe()
    window.removeEventListener('online', retry)
  }
}
