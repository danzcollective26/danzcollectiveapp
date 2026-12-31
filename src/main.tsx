// First of all: the other modules read the address as they load.
import './entrada'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { AuthProvider } from './auth/AuthProvider'
import './index.css'
import ErrorBoundary from './ui/ErrorBoundary'
import { rememberNativePhotoLaunch } from './cloud/nativePhoto'
import NativePhotosNotice from './cloud/NativePhotosNotice'
import { startMonitoring } from './monitoring/sentry'
import { startSpeedInsights } from './monitoring/speed'

startMonitoring()
startSpeedInsights()
rememberNativePhotoLaunch()

createRoot(document.getElementById('root')!).render(
  <StrictMode><ErrorBoundary><NativePhotosNotice /><AuthProvider><App /></AuthProvider></ErrorBoundary></StrictMode>,
)
