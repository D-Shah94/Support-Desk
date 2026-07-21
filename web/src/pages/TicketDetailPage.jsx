import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { fetchTicketById } from '../services/ticketsApi.js'
import ErrorMessage from '../components/ErrorMessage.jsx'

function TicketDetailPage() {
  const { id } = useParams()
  const [ticket, setTicket] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    setTicket(null)
    setError(null)
    fetchTicketById(id)
      .then(setTicket)
      .catch((err) => setError(err.message))
  }, [id])

  if (error) return <ErrorMessage message={error} />
  if (!ticket) return null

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
