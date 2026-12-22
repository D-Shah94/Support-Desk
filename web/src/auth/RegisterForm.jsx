import { useId, useState } from 'react'
import { useAuth } from './authContext.js'

export function RegisterForm({ onSwitchToLogin }) {
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const { signUp } = useAuth()

  const emailId = useId()
  const nameId = useId()
  const passwordId = useId()
  const passwordHintId = useId()
  const warningId = useId()

  async function handleSubmit(event) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await signUp(email, name, password)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-brand">
        <img src="/favicon.svg" alt="" width="44" height="44" className="auth-brand__icon" />
        <div>
          <h1 className="auth-brand__title">Support Desk</h1>
          <p className="auth-brand__subtitle">Create a free account to submit and follow tickets</p>
        </div>
      </div>

      <form className="panel auth-card login-form" onSubmit={handleSubmit} aria-labelledby="register-heading">
        <h2 id="register-heading" className="auth-card__heading">
          Create your account
        </h2>

        <div className="form-field">
          <label htmlFor={emailId}>Email</label>
          <input
            id={emailId}
            name="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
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
          <label htmlFor={nameId}>Name</label>
          <input
            id={nameId}
            name="name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="name"
            enterKeyHint="next"
            placeholder="Your full name"
            maxLength={200}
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
          <span id={passwordHintId} className="field-hint">
            Must be at least 8 characters.
          </span>
          <span id={warningId} className="visually-hidden">
            Warning: showing your password will display it on the screen.
          </span>
          <input
            id={passwordId}
            name="password"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
            aria-describedby={passwordHintId}
            enterKeyHint="done"
            minLength={8}
            required
          />
        </div>

        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="btn btn--primary btn--full" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>

        <p className="auth-card__footer">
          Already have an account?{' '}
          <button type="button" className="btn-link" onClick={onSwitchToLogin}>
            Log in
          </button>
        </p>
      </form>
    </div>
  )
}
