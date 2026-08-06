import { useState } from 'react'
import { useAuth } from './authContext.js'
import { RegisterForm } from './RegisterForm.jsx'

export function LoginForm() {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const { signIn } = useAuth()

  if (mode === 'register') {
    return <RegisterForm onSwitchToLogin={() => setMode('login')} />
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await signIn(email, password)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="login-form" onSubmit={handleSubmit}>
      <label>
        Email
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="username"
          autoFocus
          required
        />
      </label>
      <label>
        Password
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          required
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={submitting}>
        {submitting ? 'Logging in…' : 'Log in'}
      </button>
      <p className="demo-hint">
        Demo: alice@example.com or dev@supportdesk.local, password password123
      </p>
      <p>
        Don't have an account?{' '}
        <button type="button" onClick={() => setMode('register')}>
          Register
        </button>
      </p>
    </form>
  )
}
