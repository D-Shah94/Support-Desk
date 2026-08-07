import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import ErrorMessage from './ErrorMessage.jsx'

describe('ErrorMessage', () => {
  it('renders the message with an alert role', () => {
    render(<ErrorMessage message="Something broke" />)
    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('Something broke')
  })

  it('omits the Retry button when onRetry is not provided', () => {
    render(<ErrorMessage message="Something broke" />)
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument()
  })

  it('calls onRetry when the Retry button is clicked', async () => {
    const onRetry = vi.fn()
    const user = userEvent.setup()
    render(<ErrorMessage message="Something broke" onRetry={onRetry} />)

    await user.click(screen.getByRole('button', { name: 'Retry' }))

    expect(onRetry).toHaveBeenCalledOnce()
  })
})
