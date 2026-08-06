import { useAuth } from '../auth/authContext.js'
import TicketCard from './TicketCard.jsx'

function TicketList({ tickets, onSelect }) {
  const { user } = useAuth()

  return (
    <div className="ticket-list">
      <h2>{user?.name ? `${user.name}'s Tickets` : 'My Tickets'}</h2>
      {tickets.length === 0 ? (
        <p className="ticket-list__empty">No tickets yet. Create one to get started.</p>
      ) : (
        <div className="ticket-grid">
          {tickets.map((ticket) => (
            <TicketCard key={ticket.id} ticket={ticket} onSelect={onSelect} />
          ))}
        </div>
      )}
    </div>
  )
}

export default TicketList
