import { useEffect, useState } from 'react'
import { fetchTickets } from '../lib/api.js'
import { useAuth } from '../auth/authContext.js'
import TicketList from '../components/TicketList.jsx'
import ErrorMessage from '../components/ErrorMessage.jsx'
import TicketDetailPage from './TicketDetailPage.jsx'
import CreateTicketPage from './CreateTicketPage.jsx'

const UNASSIGNED_VIEW_MS = 2000
const RETURNING_MESSAGE_MS = 1500

function TicketsPage({ onSessionExpired, onTicketsChanged }) {
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedId, setSelectedId] = useState(null)
  const [creating, setCreating] = useState(false)
  // null (not leaving) -> 'viewing' (show the just-updated ticket a beat
  // longer) -> 'message' (show a "returning to list" notice) -> back to null,
  // with selectedId cleared, once the timers below run out.
  const [returnStage, setReturnStage] = useState(null)
  const { token, user } = useAuth()

  useEffect(() => {
    setLoading(true)
    fetchTickets(token)
      .then(setTickets)
      .catch((err) => {
        // A 401 flips `authed` in the parent, which redirects to /login
        // before this component renders again, so no local error UI needed.
        if (err.status === 401) onSessionExpired?.()
        else setError(err)
      })
      .finally(() => setLoading(false))
  }, [token])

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
          onTicketsChanged?.()
        }}
        onCancel={() => setCreating(false)}
        onSessionExpired={onSessionExpired}
      />
    )
  }

  if (selectedId != null) {
    if (returnStage === 'message') {
      return <p role="status">Returning to tickets list…</p>
    }
    return (
      <TicketDetailPage
        id={selectedId}
        onBack={() => setSelectedId(null)}
        onUpdate={(updated) => {
          const stillVisible = updated.requester === user?.email || updated.assignee === user?.email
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
    return <p role="status">Loading tickets…</p>
  }

  if (error) {
    return <ErrorMessage message={error.message} />
  }

  const statusCounts = tickets.reduce((counts, ticket) => {
    counts[ticket.status] = (counts[ticket.status] ?? 0) + 1
    return counts
  }, {})

  return (
    <>
      <button type="button" onClick={() => setCreating(true)}>
        New ticket
      </button>
      <p className="ticket-status-counts">
        Open: {statusCounts.open ?? 0} · Pending: {statusCounts.pending ?? 0} · Closed: {statusCounts.closed ?? 0}
      </p>
      <TicketList tickets={tickets} onSelect={setSelectedId} />
    </>
  )
}

export default TicketsPage
