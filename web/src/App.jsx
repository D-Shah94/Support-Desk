import { useCallback, useEffect, useState } from 'react'
import TicketsPage from './pages/TicketsPage.jsx'
import { LoginForm } from './auth/LoginForm.jsx'
import { InstallAppPrompt } from './components/InstallAppPrompt.jsx'
import { ThemeToggle } from './components/ThemeToggle.jsx'
import { fetchTicketCount } from './lib/api.js'
import { useAuth } from './auth/authContext.js'
import './App.css'

function App() {
  const [count, setCount] = useState(null)
  const { user, token, loading, signOut, handleSessionExpired } = useAuth()

  const refreshCount = useCallback(() => {
    if (!token || !user) return
    fetchTicketCount(token)
      .then(({ count }) => setCount(count))
      .catch(() => {})
  }, [token, user])

  useEffect(() => {
    refreshCount()
  }, [refreshCount])

  // This three-way check is a UX convenience, not a security boundary - it only
  // controls what renders in the browser. It has no bearing on whether the API
  // will actually return data; that's enforced entirely server-side by
  // requireAuth and per-user scoped queries, regardless of what's on screen here.
  if (loading) {
    return (
      <div className="status-panel">
        <p role="status">Loading…</p>
      </div>
    )
  }

  if (!user) {
    return (
      <main id="main-content">
        <LoginForm />
      </main>
    )
  }

  const onSessionExpired = handleSessionExpired ?? signOut

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <header className="app-header">
        <div className="app-header__brand">
          <img src="/favicon.svg" alt="" width="36" height="36" className="app-header__logo" />
          <div className="app-header__title-group">
            <h1>Support Desk</h1>
            {user?.last_login_at && (
              <p className="last-login">
                Last login: {new Date(user.last_login_at).toLocaleString()}
              </p>
            )}
          </div>
        </div>

        <div className="app-header__actions">
          <InstallAppPrompt />
          <ThemeToggle />
          <button type="button" className="btn btn--subtle btn--compact" onClick={() => signOut()}>
            Log out ({user?.name ?? user?.email})
          </button>
        </div>
      </header>

      <main id="main-content" className="app-container">
        <TicketsPage onSessionExpired={onSessionExpired} onTicketsChanged={refreshCount} />
      </main>

      {count != null && (
        <footer className="app-footer">
          {count} {count === 1 ? 'open ticket' : 'open tickets'}
        </footer>
      )}
    </div>
  )
}

export default App
