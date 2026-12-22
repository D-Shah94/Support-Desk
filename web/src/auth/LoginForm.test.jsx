import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import { LoginForm } from './LoginForm.jsx'
import { RegisterForm } from './RegisterForm.jsx'
import { AuthContext } from './authContext.js'

function renderWithAuth(ui, overrides = {}) {
  const value = {
    token: null,
    user: null,
    loading: false,
    signIn: vi.fn(),
    signUp: vi.fn(),
    signOut: vi.fn(),
    ...overrides,
  }
  return { ...render(<AuthContext.Provider value={value}>{ui}</AuthContext.Provider>), auth: value }
}

describe('LoginForm', () => {
  it('renders email and password fields with a submit button', () => {
    renderWithAuth(<LoginForm />)

    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Log in' })).toBeInTheDocument()
  })

  it('calls signIn with the typed email and password on submit', async () => {
    const signIn = vi.fn().mockResolvedValue(undefined)
    renderWithAuth(<LoginForm />, { signIn })

    await userEvent.type(screen.getByLabelText('Email'), 'alice@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'password123')
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))

    expect(signIn).toHaveBeenCalledWith('alice@example.com', 'password123')
  })

  it('shows the error message verbatim when signIn rejects, without rewriting it', async () => {
    const signIn = vi.fn().mockRejectedValue(new Error('Invalid email or password'))
    renderWithAuth(<LoginForm />, { signIn })

    await userEvent.type(screen.getByLabelText('Email'), 'alice@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'wrong')
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password')
  })

  it('disables the submit button and shows submitting text while signIn is pending', async () => {
    let resolveSignIn
    const signIn = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveSignIn = resolve
        }),
    )
    renderWithAuth(<LoginForm />, { signIn })

    await userEvent.type(screen.getByLabelText('Email'), 'alice@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'password123')
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))

    expect(screen.getByRole('button', { name: 'Logging in…' })).toBeDisabled()

    resolveSignIn(undefined)
  })

  it('switches to the register form when Register is clicked', async () => {
    renderWithAuth(<LoginForm />)

    await userEvent.click(screen.getByRole('button', { name: 'Register' }))

    expect(screen.getByRole('button', { name: 'Create account' })).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toBeInTheDocument()
  })

  it('shows the demo credentials hint', () => {
    renderWithAuth(<LoginForm />)

    expect(screen.getByText(/alice@example.com/)).toBeInTheDocument()
  })

  it('toggles password visibility when Show/Hide is clicked', async () => {
    renderWithAuth(<LoginForm />)
    const passwordInput = screen.getByLabelText('Password')
    expect(passwordInput).toHaveAttribute('type', 'password')

    await userEvent.click(screen.getByRole('button', { name: 'Show' }))
    expect(passwordInput).toHaveAttribute('type', 'text')

    await userEvent.click(screen.getByRole('button', { name: 'Hide' }))
    expect(passwordInput).toHaveAttribute('type', 'password')
  })

  it('signs in with one click using a quick demo button', async () => {
    const signIn = vi.fn().mockResolvedValue(undefined)
    renderWithAuth(<LoginForm />, { signIn })

    await userEvent.click(screen.getByRole('button', { name: 'Try as Alice (Customer)' }))

    expect(signIn).toHaveBeenCalledWith('alice@example.com', 'password123')
  })

  it('displays a session-expired notice when provided by auth context', () => {
    renderWithAuth(<LoginForm />, {
      sessionNotice: 'Your session expired. Please sign in again to continue.',
    })

    expect(screen.getByRole('status')).toHaveTextContent(
      'Your session expired. Please sign in again to continue.',
    )
  })
})

describe('RegisterForm', () => {
  it('calls signUp with the typed email, name, and password on submit', async () => {
    const signUp = vi.fn().mockResolvedValue(undefined)
    renderWithAuth(<RegisterForm onSwitchToLogin={vi.fn()} />, { signUp })

    await userEvent.type(screen.getByLabelText('Email'), 'carol@example.com')
    await userEvent.type(screen.getByLabelText('Name'), 'Carol Diaz')
    await userEvent.type(screen.getByLabelText('Password'), 'password123')
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }))

    expect(signUp).toHaveBeenCalledWith('carol@example.com', 'Carol Diaz', 'password123')
  })

  it('shows the error message verbatim when signUp rejects', async () => {
    const signUp = vi.fn().mockRejectedValue(new Error('Email is already registered.'))
    renderWithAuth(<RegisterForm onSwitchToLogin={vi.fn()} />, { signUp })

    await userEvent.type(screen.getByLabelText('Email'), 'carol@example.com')
    await userEvent.type(screen.getByLabelText('Name'), 'Carol Diaz')
    await userEvent.type(screen.getByLabelText('Password'), 'password123')
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Email is already registered.')
  })

  it('calls onSwitchToLogin when "Log in" is clicked', async () => {
    const onSwitchToLogin = vi.fn()
    renderWithAuth(<RegisterForm onSwitchToLogin={onSwitchToLogin} />)

    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))

    expect(onSwitchToLogin).toHaveBeenCalledOnce()
  })
})
