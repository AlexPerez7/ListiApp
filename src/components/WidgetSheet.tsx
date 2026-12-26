import { useEffect, useState } from 'react'
import { inAndroidApp, countWidgetLinks, createWidgetLink, removeWidgetLinks, ANDROID_APK_URL } from '../lib/widgetLink'
import { pluralize } from '../lib/format'
import { showToast } from '../lib/toast'
import { useOnlineStatus } from '../hooks/useOnlineStatus'
import { BottomSheet } from './BottomSheet'
import { Icon } from './Icon'
import styles from './ShareSheet.module.css'

export function WidgetSheet({ userId, onClose }: { userId: string; onClose: () => void }) {
  const [link, setLink] = useState<string | null>(null)
  const [linked, setLinked] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const online = useOnlineStatus()
  const installed = inAndroidApp()

  useEffect(() => {
    if (!online) return
    let active = true
    // Si falla solo se deja de mostrar la opción de desvincular.
    countWidgetLinks(userId).then((count) => { if (active) setLinked(count) }).catch(() => {})
    return () => { active = false }
  }, [userId, online])

  async function run(action: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Algo salió mal. Intenta de nuevo.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <BottomSheet title={installed ? 'Widget' : 'App y widget para Android'} onClose={onClose}>
      <div className={styles.content}>
        <p className={styles.hint}>{installed
          ? 'Muestra una lista en la pantalla de inicio de este teléfono:'
          : 'La app para Android incluye un widget que muestra una lista en la pantalla de inicio. Haz estos pasos en el teléfono donde quieras usarla:'}</p>
        <ol className={styles.steps}>
          {!installed && (
            <li>
              <p>Descarga e instala ListiApp. Android te pedirá permiso para instalar apps desde el navegador.</p>
              <a className="btn btn-block" href={ANDROID_APK_URL}><Icon name="download" size={18} />Descargar</a>
            </li>
          )}
          <li>
            <p>Vincula el widget con tu cuenta.</p>
            {link
              ? <a className="btn btn-accent btn-block" href={link}>Continuar en la app</a>
              : <button type="button" className="btn btn-accent btn-block" disabled={busy || !online} onClick={() => void run(async () => {
                  setLink(await createWidgetLink())
                  setLinked((prev) => Math.min(prev + 1, 5))
                })}>{busy ? 'Preparando…' : 'Vincular'}</button>}
          </li>
          <li><p>Mantén presionada la pantalla de inicio, toca «Widgets», busca ListiApp y elige la lista.</p></li>
        </ol>
        {!online && <p role="status">Necesitas conexión para vincular el widget.</p>}
        {error && <p className={styles.error} role="alert">{error}</p>}
        <p className={styles.hint}>El widget solo puede leer los nombres de tus listas y sus ítems pendientes. Se actualiza cada media hora aproximadamente, o al tocar su botón de actualizar.</p>
        {linked > 0 && (
          <button type="button" className="btn btn-danger-soft btn-block" disabled={busy || !online} onClick={() => void run(async () => {
            await removeWidgetLinks(userId)
            setLinked(0)
            setLink(null)
            showToast({ kind: 'success', message: 'Widgets desvinculados' })
          })}>
            Desvincular {pluralize(linked, 'widget', 'widgets')}
          </button>
        )}
      </div>
    </BottomSheet>
  )
}
