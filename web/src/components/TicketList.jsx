import { useState } from 'react'
import { useAuth } from '../auth/authContext.js'
import TicketCard from './TicketCard.jsx'

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 }

function TicketList({ tickets, onSelect }) {
  const { user } = useAuth()
  const [filter, setFilter] = useState('all')
  const [sort, setSort] = useState('newest')

  const visible = tickets
    .filter((ticket) => {
      if (filter === 'requested') return ticket.requester === user?.email
      if (filter === 'assigned') return ticket.assignee === user?.email
      return true
    })
    .sort((a, b) => {
      if (sort === 'oldest') return new Date(a.created_at) - new Date(b.created_at)
      if (sort === 'priority') return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]
      return new Date(b.created_at) - new Date(a.created_at)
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
      <label>
        Sort by
        <select value={sort} onChange={(event) => setSort(event.target.value)}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="priority">Priority</option>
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
