import { render, screen, act, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import TicketsPage from './TicketsPage.jsx'
import * as api from '../lib/api.js'
import { AuthContext } from '../auth/authContext.js'

vi.mock('../lib/api.js')

const user = { id: 'u1', name: 'Alice Nguyen', email: 'alice@example.com' }

function renderTicketsPage(props = {}) {
  return render(
    <AuthContext.Provider
      value={{ token: 'test-token', user, loading: false, signIn: vi.fn(), signUp: vi.fn(), signOut: vi.fn() }}
    >
      <TicketsPage onSessionExpired={vi.fn()} onTicketsChanged={vi.fn()} {...props} />
    </AuthContext.Provider>,
  )
}

beforeEach(() => {
  vi.resetAllMocks()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('TicketsPage', () => {
  it('shows a loading state before the ticket list resolves', async () => {
    let resolveFetch
    api.fetchTickets.mockReturnValue(
      new Promise((resolve) => {
        resolveFetch = resolve
      }),
    )

    renderTicketsPage()

    expect(screen.getByRole('status')).toHaveTextContent('Loading tickets…')

    await act(async () => resolveFetch([]))
  })

  it('shows the empty state when there are no tickets', async () => {
    api.fetchTickets.mockResolvedValue([])

    renderTicketsPage()

    expect(await screen.findByText('No tickets yet. Create one to get started.')).toBeInTheDocument()
  })

  it('renders fetched tickets', async () => {
    api.fetchTickets.mockResolvedValue([
      { id: 't1', subject: 'Cannot log in', status: 'open', priority: 'high', requester: 'bob@example.com' },
    ])

    renderTicketsPage()

    expect(await screen.findByText('Cannot log in')).toBeInTheDocument()
  })

  it('opens a ticket detail view on click and fetches it by id', async () => {
    api.fetchTickets.mockResolvedValue([
      { id: 't1', subject: 'Cannot log in', status: 'open', priority: 'high', requester: 'bob@example.com' },
    ])
    api.fetchTicket.mockResolvedValue({
      id: 't1',
      subject: 'Cannot log in',
      status: 'open',
      priority: 'high',
      requester: 'bob@example.com',
      assignee: user.email,
      assignee_name: user.name,
      description: 'help me',
    })

    renderTicketsPage()
    const card = await screen.findByRole('button', { name: /Cannot log in/ })
    await userEvent.click(card)

    expect(await screen.findByText('help me')).toBeInTheDocument()
    expect(api.fetchTicket).toHaveBeenCalledWith('t1', 'test-token')
  })

  it('removes a ticket from the list and runs the delayed return-to-list flow when the viewer loses visibility', async () => {
    api.fetchTickets.mockResolvedValue([
      {
        id: 't1',
        subject: 'Billing issue',
        status: 'open',
        priority: 'medium',
        requester: 'bob@example.com',
        assignee: user.email,
      },
    ])
    api.fetchTicket.mockResolvedValue({
      id: 't1',
      subject: 'Billing issue',
      status: 'open',
      priority: 'medium',
      requester: 'bob@example.com',
      assignee: user.email,
      assignee_name: user.name,
      description: 'x',
    })
    // Unassigning: the viewer is the assignee, not the requester, so they lose visibility.
    api.updateTicket.mockResolvedValue({
      id: 't1',
      subject: 'Billing issue',
      status: 'open',
      priority: 'medium',
      requester: 'bob@example.com',
      assignee: null,
      assignee_name: null,
      description: 'x',
    })

    renderTicketsPage()
    const card = await screen.findByRole('button', { name: /Billing issue/ })
    await userEvent.click(card)
    const unassignButton = await screen.findByRole('button', { name: 'Unassign' })

    vi.useFakeTimers()

    await act(async () => {
      fireEvent.click(unassignButton)
    })
    expect(screen.getByText(/Assigned to: Unassigned/)).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(2000)
    })
    expect(screen.getByRole('status')).toHaveTextContent('Returning to tickets list…')

    act(() => {
      vi.advanceTimersByTime(1500)
    })
    expect(screen.queryByText('Billing issue')).not.toBeInTheDocument()
  })

  it('keeps a ticket in the list when the viewer stays visible after an edit', async () => {
    api.fetchTickets.mockResolvedValue([
      {
        id: 't1',
        subject: 'Cannot log in',
        status: 'open',
        priority: 'high',
        requester: user.email,
        assignee: null,
      },
    ])
    api.fetchTicket.mockResolvedValue({
      id: 't1',
      subject: 'Cannot log in',
      status: 'open',
      priority: 'high',
      requester: user.email,
      assignee: null,
      assignee_name: null,
      description: 'x',
    })
    // requester assigning to themselves - they remain the requester either way.
    api.updateTicket.mockResolvedValue({
      id: 't1',
      subject: 'Cannot log in',
      status: 'open',
      priority: 'high',
      requester: user.email,
      assignee: user.email,
      assignee_name: user.name,
      description: 'x',
    })

    renderTicketsPage()
    const card = await screen.findByRole('button', { name: /Cannot log in/ })
    await userEvent.click(card)
    const assignButton = await screen.findByRole('button', { name: 'Assign to me' })
    await userEvent.click(assignButton)

    expect(await screen.findByText(/Assigned to: Alice Nguyen/)).toBeInTheDocument()

    const backButton = screen.getByRole('button', { name: /Back to tickets/ })
    await userEvent.click(backButton)

    expect(await screen.findByText('Cannot log in')).toBeInTheDocument()
  })
})
