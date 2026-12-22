import { useId, useState } from 'react'
import { useAuth } from './authContext.js'
import { RegisterForm } from './RegisterForm.jsx'

const DEMO_ACCOUNTS = [
  { label: 'Try as Alice (Customer)', email: 'alice@example.com', password: 'password123' },
  { label: 'Try as Dana (Agent)', email: 'dev@supportdesk.local', password: 'password123' },
]

export function LoginForm() {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const { signIn, sessionNotice, clearSessionNotice } = useAuth()

  const emailId = useId()
  const passwordId = useId()
  const warningId = useId()

  if (mode === 'register') {
    return <RegisterForm onSwitchToLogin={() => setMode('login')} />
  }

  async function submitCredentials(targetEmail, targetPassword) {
    setError(null)
    clearSessionNotice?.()
    setSubmitting(true)
    try {
      await signIn(targetEmail, targetPassword)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    submitCredentials(email, password)
  }

  return (
    <div className="auth-shell">
      <div className="auth-brand">
        <img src="/favicon.svg" alt="" width="44" height="44" className="auth-brand__icon" />
        <div>
          <h1 className="auth-brand__title">Support Desk</h1>
          <p className="auth-brand__subtitle">Track requests and get help fast on any device</p>
        </div>
      </div>

      <form className="panel auth-card login-form" onSubmit={handleSubmit} aria-labelledby="login-heading">
        <h2 id="login-heading" className="auth-card__heading">
          Welcome back
        </h2>

        {sessionNotice && (
          <p className="notice-banner" role="status">
            {sessionNotice}
          </p>
        )}

        <div className="form-field">
          <label htmlFor={emailId}>Email</label>
          <input
            id={emailId}
            name="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="username"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="next"
            placeholder="you@example.com"
            autoFocus
            required
          />
        </div>

        <div className="form-field">
          <div className="form-field__label-row">
            <label htmlFor={passwordId}>Password</label>
            <button
              type="button"
              className="btn-link password-toggle"
              aria-pressed={showPassword}
              aria-describedby={warningId}
              onClick={() => setShowPassword((visible) => !visible)}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
          <span id={warningId} className="visually-hidden">
            Warning: showing your password will display it on the screen.
          </span>
          <input
            id={passwordId}
            name="password"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            enterKeyHint="done"
            required
          />
        </div>

        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="btn btn--primary btn--full" disabled={submitting}>
          {submitting ? 'Logging in…' : 'Log in'}
        </button>

        <div className="demo-box">
          <p className="demo-box__label">Quick demo sign-in</p>
          <div className="demo-box__actions">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.email}
                type="button"
                className="btn btn--subtle btn--compact"
                disabled={submitting}
                onClick={() => {
                  setEmail(account.email)
                  setPassword(account.password)
                  submitCredentials(account.email, account.password)
                }}
              >
                {account.label}
              </button>
            ))}
          </div>
          <p className="demo-hint">
            Demo: alice@example.com or dev@supportdesk.local, password password123
          </p>
        </div>

        <p className="auth-card__footer">
          Don&apos;t have an account?{' '}
          <button
            type="button"
            className="btn-link"
            onClick={() => {
              setError(null)
              setMode('register')
            }}
          >
            Register
          </button>
        </p>
      </form>
    </div>
  )
}
