import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { ErrorBoundary } from './components/ErrorBoundary'
import { applyTheme } from './lib/prefs'
import { initAppUpdate } from './lib/appUpdate'
import { checkApkUpdate } from './lib/apkUpdate'
import { initErrorLog } from './lib/errorLog'
import { captureSharedText } from './lib/sharedText'
import { captureInvite } from './lib/sharing'
import { detectAndroidApp } from './lib/widgetLink'

initErrorLog()
captureSharedText()
captureInvite()
detectAndroidApp()
initAppUpdate()
void checkApkUpdate()
applyTheme()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
