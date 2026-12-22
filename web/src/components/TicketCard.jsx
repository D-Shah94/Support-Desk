import { formatShortDate, formatTicketNumber } from '../lib/format.js'

function TicketCard({ ticket, onSelect }) {
  const displayNumber = formatTicketNumber(ticket)
  const requesterLabel = ticket.requester_name ?? ticket.requester
  const assigneeLabel = ticket.assignee_name ?? ticket.assignee ?? 'Unassigned'
  const updatedLabel = formatShortDate(ticket.updated_at)

  return (
    <button
      type="button"
      className="ticket-card"
      aria-label={`Ticket ${displayNumber}: ${ticket.subject}`}
      onClick={() => onSelect(ticket.id)}
    >
      <div className="ticket-card__top">
        <span className="ticket-card__id">{displayNumber}</span>
        {updatedLabel && <span className="ticket-card__updated">Updated {updatedLabel}</span>}
      </div>

      <span className="ticket-card__title">{ticket.subject}</span>

      <span className="ticket-card__meta">
        <span className={`badge badge--status-${ticket.status}`}>{ticket.status}</span>
        <span className={`badge badge--priority-${ticket.priority}`}>{ticket.priority}</span>
      </span>

      <span className="ticket-card__people">
        {requesterLabel && <span className="ticket-card__requester">From: {requesterLabel}</span>}
        <span className="ticket-card__assignee">Assigned to: {assigneeLabel}</span>
      </span>
    </button>
  )
}

export default TicketCard
