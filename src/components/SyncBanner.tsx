import { useEffect, useState, useSyncExternalStore } from 'react'
import { getFailedCount, getSessionExpired, getSyncIssue, retryPendingChanges, signOutKeepingChanges, subscribeOutbox } from '../lib/outbox'
import { useOnlineStatus } from '../hooks/useOnlineStatus'
import { usePendingSync } from '../hooks/usePendingSync'
import { pluralize } from '../lib/format'
import { installUpdate, useUpdateStatus } from '../lib/appUpdate'
import { dismissApkNotice, useApkNotice } from '../lib/apkUpdate'
import { ANDROID_APK_URL } from '../lib/widgetLink'
import { Icon } from './Icon'
import styles from '../App.module.css'

const SLOW_SYNC_MS = 2500

// Franja superior que avisa cuando no hay conexión (los cambios quedan
// guardados en el dispositivo) o cuando la sincronización está demorando.
export function SyncBanner({ onReview }: { onReview: () => void }) {
  const online = useOnlineStatus()
  const pending = usePendingSync()
  const syncIssue = useSyncExternalStore(subscribeOutbox, getSyncIssue)
  const failed = useSyncExternalStore(subscribeOutbox, getFailedCount)
  const sessionExpired = useSyncExternalStore(subscribeOutbox, getSessionExpired)
  const [slow, setSlow] = useState(false)
  const updateAvailable = useUpdateStatus() === 'available'
  const [updateDismissed, setUpdateDismissed] = useState(false)
  const apkVersion = useApkNotice()
  const hasPending = pending > 0

  useEffect(() => {
    if (!hasPending) return
    const timer = window.setTimeout(() => setSlow(true), SLOW_SYNC_MS)
    return () => {
      window.clearTimeout(timer)
      setSlow(false)
    }
  }, [hasPending])

  const updateBanner = (updateAvailable || apkVersion) && !updateDismissed && (
    <div className={`${styles.syncBanner} ${styles.updateBanner}`} role="status">
      <Icon name="download" size={15} />
      <span>{updateAvailable ? 'Nueva versión disponible' : `Nueva app para Android (v${apkVersion})`}</span>
      {updateAvailable
        ? <button type="button" className={styles.updateButton} onClick={installUpdate}>Actualizar</button>
        : <a className={styles.updateButton} href={ANDROID_APK_URL} target="_blank" rel="noopener"
          // Después del clic: si el enlace desaparece antes, no se abre.
          onClick={() => window.setTimeout(dismissApkNotice)}>Descargar</a>}
      <button
        type="button"
        className={styles.updateDismiss}
        onClick={() => { if (updateAvailable) setUpdateDismissed(true); else dismissApkNotice() }}
        aria-label="Ahora no"
      >
        <Icon name="close" size={16} />
      </button>
    </div>
  )

  if (syncIssue && (hasPending || failed > 0)) {
    return (
      <div className={styles.syncBanner} role="alert">
        <Icon name="alert" size={15} />
        <span>{syncIssue}</span>
        {sessionExpired && <button type="button" className={styles.updateButton} onClick={() => void signOutKeepingChanges()}>Volver a entrar</button>}
        {online && hasPending && !sessionExpired && <button type="button" className={styles.updateButton} onClick={retryPendingChanges}>Reintentar</button>}
        {failed > 0 && <button type="button" className={styles.updateButton} onClick={onReview}>Revisar</button>}
      </div>
    )
  }

  if (failed > 0) {
    return <div className={styles.syncBanner} role="alert">
      <Icon name="alert" size={15} />
      <span>{!online && 'Sin conexión. '}{pluralize(failed, 'cambio necesita revisión', 'cambios necesitan revisión')}. {hasPending && `${pending} pendientes de enviar.`}</span>
      <button type="button" className={styles.updateButton} onClick={onReview}>Revisar</button>
    </div>
  }

  if (!online) {
    return (
      <div className={styles.syncBanner} role="status">
        <Icon name="wifiOff" size={15} />
        <span>
          Sin conexión.{' '}
          {hasPending
            ? `${pluralize(pending, 'cambio guardado', 'cambios guardados')} en este dispositivo.`
            : 'Puedes seguir usando tus listas.'}
        </span>
      </div>
    )
  }

  if (hasPending && slow) {
    return (
      <div className={`${styles.syncBanner} ${styles.syncBannerSyncing}`} role="status">
        <Icon name="sync" size={14} />
        <span>Sincronizando {pluralize(pending, 'cambio', 'cambios')}…</span>
      </div>
    )
  }

  return updateBanner || null
}
