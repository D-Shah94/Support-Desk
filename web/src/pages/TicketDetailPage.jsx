import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { fetchTicketById } from '../services/ticketsApi.js'
import ErrorMessage from '../components/ErrorMessage.jsx'

function TicketDetailPage() {
  const { id } = useParams()
  const [ticket, setTicket] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    setTicket(null)

    fetchTicketById(id)
      .then((data) => {
        if (!cancelled) setTicket(data)
      })
      .catch((err) => {
        if (!cancelled) setError(err)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [id, retryCount])

  if (loading) return <p>Loading ticket…</p>

  if (error) {
    if (error.status === 404) {
      return <ErrorMessage message="Ticket not found." />
    }
    return (
      <ErrorMessage
        message="Something went wrong loading this ticket."
        onRetry={() => setRetryCount((n) => n + 1)}
      />
    )
  }

  return (
    <article className="ticket-card" aria-label={`Ticket #${ticket.id}: ${ticket.subject}`}>
      <p>
        <Link to="/tickets">&larr; Back to tickets</Link>
      </p>
      <p className="ticket-card__id">#{ticket.id}</p>
      <h2>{ticket.subject}</h2>
      <p className="ticket-card__meta">
        <span className={`badge badge--status-${ticket.status}`}>{ticket.status}</span>
        <span className={`badge badge--priority-${ticket.priority}`}>{ticket.priority}</span>
      </p>
      <p className="ticket-card__requester">{ticket.requester}</p>
    </article>
  )
}

export default TicketDetailPage
