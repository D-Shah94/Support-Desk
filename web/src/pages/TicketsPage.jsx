import { useEffect, useState } from 'react'
import { fetchTickets } from '../lib/api.js'
import { useAuth } from '../auth/authContext.js'
import TicketList from '../components/TicketList.jsx'
import ErrorMessage from '../components/ErrorMessage.jsx'
import TicketDetailPage from './TicketDetailPage.jsx'
import CreateTicketPage from './CreateTicketPage.jsx'

function TicketsPage({ onSessionExpired, onTicketsChanged }) {
  const [tickets, setTickets] = useState([])
  const [error, setError] = useState(null)
  const [selectedId, setSelectedId] = useState(null)
  const [creating, setCreating] = useState(false)
  const { token, user } = useAuth()

  useEffect(() => {
    fetchTickets(token)
      .then(setTickets)
      .catch((err) => {
        // A 401 flips `authed` in the parent, which redirects to /login
        // before this component renders again, so no local error UI needed.
        if (err.status === 401) onSessionExpired?.()
        else setError(err)
      })
  }, [token])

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
            setSelectedId(null)
          }
          onTicketsChanged?.()
        }}
        onSessionExpired={onSessionExpired}
      />
    )
  }

  if (error) {
    return <ErrorMessage message={error.message} />
  }

  return (
    <>
      <button type="button" onClick={() => setCreating(true)}>
        New ticket
      </button>
      <TicketList tickets={tickets} onSelect={setSelectedId} />
    </>
  )
}

export default TicketsPage
