import { useState } from 'react'
import { useAuth } from '../auth/authContext.js'
import TicketCard from './TicketCard.jsx'

function TicketList({ tickets, onSelect }) {
  const { user } = useAuth()
  const [filter, setFilter] = useState('all')

  const visible = tickets.filter((ticket) => {
    if (filter === 'requested') return ticket.requester === user?.email
    if (filter === 'assigned') return ticket.assignee === user?.email
    return true
  })

  return (
    <div className="ticket-list">
      <h2>{user?.name ? `${user.name}'s Tickets` : 'My Tickets'}</h2>
      <label>
        Show
        <select value={filter} onChange={(event) => setFilter(event.target.value)}>
          <option value="all">All</option>
          <option value="requested">Requested by me</option>
          <option value="assigned">Assigned to me</option>
        </select>
      </label>
      {visible.length === 0 ? (
        <p className="ticket-list__empty">No tickets yet. Create one to get started.</p>
      ) : (
        <div className="ticket-grid">
          {visible.map((ticket) => (
            <TicketCard key={ticket.id} ticket={ticket} onSelect={onSelect} />
          ))}
        </div>
      )}
    </div>
  )
}

export default TicketList
