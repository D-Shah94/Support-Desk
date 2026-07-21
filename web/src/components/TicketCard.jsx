import { Link } from 'react-router-dom'

function TicketCard({ ticket }) {
  return (
    <article className="ticket-card" aria-label={`Ticket #${ticket.id}: ${ticket.subject}`}>
      <p className="ticket-card__id">#{ticket.id}</p>
      <h2>
        <Link to={`/tickets/${ticket.id}`}>{ticket.subject}</Link>
      </h2>
      <p className="ticket-card__meta">
        <span className={`badge badge--status-${ticket.status}`}>{ticket.status}</span>
        <span className={`badge badge--priority-${ticket.priority}`}>{ticket.priority}</span>
      </p>
      <p className="ticket-card__requester">{ticket.requester}</p>
    </article>
  )
}

export default TicketCard
