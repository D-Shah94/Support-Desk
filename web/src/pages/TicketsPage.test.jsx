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
  window.history.replaceState({}, '', '/')
  localStorage.clear()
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

  it('filters tickets by search query and status pill, with clear-filters recovery', async () => {
    api.fetchTickets.mockResolvedValue([
      {
        id: 't1',
        ticket_number: 1001,
        subject: 'Cannot log in',
        status: 'open',
        priority: 'high',
        requester: user.email,
        requester_name: 'Alice Nguyen',
      },
      {
        id: 't2',
        ticket_number: 1002,
        subject: 'Billing invoice question',
        status: 'closed',
        priority: 'low',
        requester: user.email,
        requester_name: 'Alice Nguyen',
      },
    ])

    renderTicketsPage()
    expect(await screen.findByText('Cannot log in')).toBeInTheDocument()
    expect(screen.getByText('Billing invoice question')).toBeInTheDocument()

    // Status pill filter
    await userEvent.click(screen.getByRole('button', { name: /Closed \(1\)/ }))
    expect(screen.queryByText('Cannot log in')).not.toBeInTheDocument()
    expect(screen.getByText('Billing invoice question')).toBeInTheDocument()

    // Search with no match shows contextual empty state + clear button
    await userEvent.type(screen.getByLabelText('Search'), 'nonexistent')
    expect(screen.getByText('No tickets match your current search or filters.')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(screen.getByText('Cannot log in')).toBeInTheDocument()
    expect(screen.getByText('Billing invoice question')).toBeInTheDocument()
  })

  it('syncs detail navigation with browser history so Back returns to the list', async () => {
    api.fetchTickets.mockResolvedValue([
      { id: 't1', ticket_number: 1001, subject: 'Cannot log in', status: 'open', priority: 'high', requester: user.email },
    ])
    api.fetchTicket.mockResolvedValue({
      id: 't1',
      ticket_number: 1001,
      subject: 'Cannot log in',
      status: 'open',
      priority: 'high',
      requester: user.email,
      assignee: null,
      description: 'Need help',
    })

    renderTicketsPage()
    await userEvent.click(await screen.findByRole('button', { name: /Cannot log in/ }))
    expect(await screen.findByText('Need help')).toBeInTheDocument()
    expect(window.location.pathname).toBe('/tickets/t1')

    act(() => {
      window.history.replaceState({}, '', '/')
      window.dispatchEvent(new PopStateEvent('popstate'))
    })

    expect(await screen.findByRole('button', { name: /Cannot log in/ })).toBeInTheDocument()
  })

  it('auto-saves and restores new ticket drafts across view switches', async () => {
    api.fetchTickets.mockResolvedValue([])

    renderTicketsPage()
    await userEvent.click(await screen.findByRole('button', { name: /\+ New ticket/ }))

    await userEvent.type(screen.getByLabelText('Subject'), 'Printer offline')
    await userEvent.type(screen.getByLabelText('Description'), 'Second floor printer is blinking red')

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    await userEvent.click(await screen.findByRole('button', { name: /\+ New ticket/ }))

    expect(screen.getByText(/Draft restored/)).toBeInTheDocument()
    expect(screen.getByLabelText('Subject')).toHaveValue('Printer offline')
    expect(screen.getByLabelText('Description')).toHaveValue('Second floor printer is blinking red')
  })

  it('loads comments and teammates on detail view and lets users post replies and reassign', async () => {
    api.fetchTickets.mockResolvedValue([
      { id: 't1', ticket_number: 1001, subject: 'VPN timeout', status: 'open', priority: 'high', requester: user.email },
    ])
    api.fetchTicket.mockResolvedValue({
      id: 't1',
      ticket_number: 1001,
      subject: 'VPN timeout',
      status: 'open',
      priority: 'high',
      requester: user.email,
      assignee: null,
      description: 'Drops every 10 minutes',
    })
    api.fetchComments.mockResolvedValue([
      {
        id: 'c1',
        body: 'Looking into this now.',
        author_id: 'u2',
        author_name: 'Dana Okafor',
        author_email: 'dev@supportdesk.local',
        created_at: new Date().toISOString(),
      },
    ])
    api.fetchAttachments.mockResolvedValue([])
    api.fetchUsers.mockResolvedValue([
      { id: 'u1', name: 'Alice Nguyen', email: 'alice@example.com' },
      { id: 'u2', name: 'Dana Okafor', email: 'dev@supportdesk.local' },
    ])
    api.createComment.mockResolvedValue({
      id: 'c2',
      body: 'Thanks Dana!',
      author_id: 'u1',
      author_name: 'Alice Nguyen',
      author_email: 'alice@example.com',
      created_at: new Date().toISOString(),
    })
    api.updateTicket.mockResolvedValue({
      id: 't1',
      ticket_number: 1001,
      subject: 'VPN timeout',
      status: 'open',
      priority: 'high',
      requester: user.email,
      assignee: 'dev@supportdesk.local',
      assignee_name: 'Dana Okafor',
      description: 'Drops every 10 minutes',
    })

    renderTicketsPage()
    await userEvent.click(await screen.findByRole('button', { name: /VPN timeout/ }))

    expect(await screen.findByText('Looking into this now.')).toBeInTheDocument()

    // Reassign via teammate dropdown
    const assigneeSelect = await screen.findByLabelText('Assignee')
    await userEvent.selectOptions(assigneeSelect, 'u2')
    expect(api.updateTicket).toHaveBeenCalledWith('t1', { assigneeId: 'u2' }, 'test-token')

    // Post a reply
    await userEvent.type(screen.getByLabelText('Add a reply'), 'Thanks Dana!')
    await userEvent.click(screen.getByRole('button', { name: 'Send reply' }))

    expect(api.createComment).toHaveBeenCalledWith('t1', 'Thanks Dana!', 'test-token')
    expect(await screen.findByText('Thanks Dana!')).toBeInTheDocument()
  })
})
