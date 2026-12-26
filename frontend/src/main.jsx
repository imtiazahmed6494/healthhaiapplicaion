import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from './App.jsx'
import { AuthProvider } from './context/AuthProvider.jsx'
import './features/install/install-prompt.js'
import './i18n/validation-messages.js'
import './index.css'

// After an update, an open page can ask for a file that no longer exists. Loading the page again
// gets the new version. At most once a minute, so a lost connection never causes a loop.
window.addEventListener('vite:preloadError', () => {
  const lastReload = Number(sessionStorage.getItem('reloaded-at'))
  if (Date.now() - lastReload < 60_000) return
  sessionStorage.setItem('reloaded-at', Date.now())
  window.location.reload()
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
