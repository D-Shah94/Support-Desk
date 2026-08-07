function TicketCard({ ticket, onSelect }) {
  return (
    <button
      type="button"
      className="ticket-card"
      aria-label={`Ticket #${ticket.id}: ${ticket.subject}`}
      onClick={() => onSelect(ticket.id)}
    >
      <p className="ticket-card__id">#{ticket.id}</p>
      <h2>{ticket.subject}</h2>
      <p className="ticket-card__meta">
        <span className={`badge badge--status-${ticket.status}`}>{ticket.status}</span>
        <span className={`badge badge--priority-${ticket.priority}`}>{ticket.priority}</span>
      </p>
      <p className="ticket-card__requester">{ticket.requester}</p>
      <p className="ticket-card__assignee">Assigned to: {ticket.assignee_name ?? ticket.assignee ?? 'Unassigned'}</p>
      <p className="ticket-card__updated">Updated {new Date(ticket.updated_at).toLocaleDateString()}</p>
    </button>
  )
}

export default TicketCard
