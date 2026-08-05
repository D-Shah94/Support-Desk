import { useEffect, useState } from 'react'
import { fetchTicket } from '../lib/api.js'
import { getToken } from '../lib/auth.js'
import ErrorMessage from '../components/ErrorMessage.jsx'

function TicketDetailPage({ id, onBack }) {
  const [ticket, setTicket] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    setTicket(null)

    fetchTicket(id, getToken())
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
      return (
        <div>
          <ErrorMessage message="Ticket not found." />
          <button type="button" onClick={onBack}>
            &larr; Back to tickets
          </button>
        </div>
      )
    }
    return (
      <div>
        <ErrorMessage
          message="Something went wrong loading this ticket."
          onRetry={() => setRetryCount((n) => n + 1)}
        />
        <button type="button" onClick={onBack}>
          &larr; Back to tickets
        </button>
      </div>
    )
  }

  return (
    <article className="ticket-card" aria-label={`Ticket #${ticket.id}: ${ticket.subject}`}>
      <p>
        <button type="button" onClick={onBack}>
          &larr; Back to tickets
        </button>
      </p>
      <p className="ticket-card__id">#{ticket.id}</p>
      <h2>{ticket.subject}</h2>
      <p className="ticket-card__meta">
        <span className={`badge badge--status-${ticket.status}`}>{ticket.status}</span>
        <span className={`badge badge--priority-${ticket.priority}`}>{ticket.priority}</span>
      </p>
      <p className="ticket-card__requester">{ticket.requester}</p>
      <p className="ticket-card__description">{ticket.description}</p>
    </article>
  )
}

export default TicketDetailPage
