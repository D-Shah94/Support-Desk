import { useCallback, useEffect, useState } from 'react'
import { fetchTickets } from '../lib/api.js'
import { useAuth } from '../auth/authContext.js'
import { emailsEqual, formatTicketNumber } from '../lib/format.js'
import { parseTicketPath, pushTicketPath, replaceTicketPath } from '../lib/navigation.js'
import TicketList from '../components/TicketList.jsx'
import ErrorMessage from '../components/ErrorMessage.jsx'
import TicketDetailPage from './TicketDetailPage.jsx'
import CreateTicketPage from './CreateTicketPage.jsx'

const UNASSIGNED_VIEW_MS = 2000
const RETURNING_MESSAGE_MS = 1500

function TicketsPage({ onSessionExpired, onTicketsChanged }) {
  const initialRoute =
    typeof window !== 'undefined' ? parseTicketPath(window.location.pathname) : { mode: 'list', ticketId: null }

  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [retryCount, setRetryCount] = useState(0)
  const [selectedId, setSelectedId] = useState(() =>
    initialRoute.mode === 'detail' ? initialRoute.ticketId : null,
  )
  const [creating, setCreating] = useState(() => initialRoute.mode === 'create')
  // null (not leaving) -> 'viewing' (show the just-updated ticket a beat
  // longer) -> 'message' (show a "returning to list" notice) -> back to null,
  // with selectedId cleared, once the timers below run out.
  const [returnStage, setReturnStage] = useState(null)
  const { token, user } = useAuth()

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)

    fetchTickets(token)
      .then((data) => {
        if (!cancelled) setTickets(data)
      })
      .catch((err) => {
        if (cancelled) return
        // A 401 triggers refresh/sign-out in the parent, so no local error UI needed.
        if (err.status === 401) onSessionExpired?.()
        else setError(err)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [token, retryCount, onSessionExpired])

  // Sync browser Back/Forward buttons and mobile swipe-back with view state
  useEffect(() => {
    function handlePopState() {
      const next = parseTicketPath(window.location.pathname)
      setReturnStage(null)
      setCreating(next.mode === 'create')
      setSelectedId(next.mode === 'detail' ? next.ticketId : null)
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  // Keep document title meaningful for browser tabs, history, and screen readers
  useEffect(() => {
    if (creating) {
      document.title = 'New Ticket | Support Desk'
      return
    }
    if (selectedId != null) {
      const match = tickets.find((t) => t.id === selectedId)
      const num = match ? formatTicketNumber(match) : ''
      document.title = num ? `Ticket ${num} | Support Desk` : 'Ticket | Support Desk'
      return
    }
    document.title = 'Support Desk'
  }, [creating, selectedId, tickets])

  const openList = useCallback(() => {
    setReturnStage(null)
    setCreating(false)
    setSelectedId(null)
    pushTicketPath('list')
  }, [])

  const openCreate = useCallback(() => {
    setReturnStage(null)
    setSelectedId(null)
    setCreating(true)
    pushTicketPath('create')
  }, [])

  const openTicket = useCallback((id) => {
    setReturnStage(null)
    setCreating(false)
    setSelectedId(id)
    pushTicketPath('detail', id)
  }, [])

  // Once a self-triggered edit removes the viewer's own visibility (e.g.
  // unassigning yourself from a ticket you don't request), give them a beat
  // to see the ticket's new state before swapping to a "returning" message
  // and only then leaving the detail view — an instant jump back reads as a
  // glitch rather than a deliberate consequence of the edit they just made.
  useEffect(() => {
    if (returnStage === 'viewing') {
      const timer = setTimeout(() => setReturnStage('message'), UNASSIGNED_VIEW_MS)
      return () => clearTimeout(timer)
    }
    if (returnStage === 'message') {
      const timer = setTimeout(() => {
        setSelectedId(null)
        setReturnStage(null)
        replaceTicketPath('list')
      }, RETURNING_MESSAGE_MS)
      return () => clearTimeout(timer)
    }
  }, [returnStage])

  if (creating) {
    return (
      <CreateTicketPage
        onCreated={(ticket) => {
          setTickets((prev) => [ticket, ...prev])
          setCreating(false)
          setSelectedId(ticket.id)
          replaceTicketPath('detail', ticket.id)
          onTicketsChanged?.()
        }}
        onCancel={openList}
        onSessionExpired={onSessionExpired}
      />
    )
  }

  if (selectedId != null) {
    if (returnStage === 'message') {
      return (
        <div className="status-panel">
          <p role="status">Returning to tickets list…</p>
        </div>
      )
    }
    return (
      <TicketDetailPage
        id={selectedId}
        onBack={openList}
        leavingNotice={
          returnStage === 'viewing'
            ? 'You unassigned yourself from this ticket, so it is no longer in your personal queue. Returning to your list…'
            : null
        }
        onUpdate={(updated) => {
          const stillVisible =
            emailsEqual(updated.requester, user?.email) ||
            emailsEqual(updated.assignee, user?.email)
          if (stillVisible) {
            setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
          } else {
            setTickets((prev) => prev.filter((t) => t.id !== updated.id))
            setReturnStage('viewing')
          }
          onTicketsChanged?.()
        }}
        onSessionExpired={onSessionExpired}
      />
    )
  }

  if (loading) {
    return (
      <div className="status-panel">
        <p role="status">Loading tickets…</p>
      </div>
    )
  }

  if (error) {
    return <ErrorMessage message={error.message} onRetry={() => setRetryCount((n) => n + 1)} />
  }

  return (
    <>
      <div className="tickets-topbar">
        <button type="button" className="btn btn--primary" onClick={openCreate}>
          + New ticket
        </button>
      </div>
      <TicketList tickets={tickets} onSelect={openTicket} onCreate={openCreate} />
    </>
  )
}

export default TicketsPage
