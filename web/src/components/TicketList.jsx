import { useId, useState } from 'react'
import { useAuth } from '../auth/authContext.js'
import { emailsEqual, formatTicketNumber } from '../lib/format.js'
import TicketCard from './TicketCard.jsx'

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 }

const STATUS_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'open', label: 'Open' },
  { value: 'pending', label: 'Pending' },
  { value: 'closed', label: 'Closed' },
]

function TicketList({ tickets, onSelect, onCreate }) {
  const { user } = useAuth()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [filter, setFilter] = useState('all')
  const [sort, setSort] = useState('newest')

  const searchId = useId()
  const showId = useId()
  const sortId = useId()

  const statusCounts = tickets.reduce(
    (counts, ticket) => {
      counts[ticket.status] = (counts[ticket.status] ?? 0) + 1
      return counts
    },
    { open: 0, pending: 0, closed: 0 },
  )

  const trimmedQuery = query.trim().toLowerCase()

  const visible = tickets
    .filter((ticket) => {
      if (statusFilter !== 'all' && ticket.status !== statusFilter) return false
      if (filter === 'requested' && !emailsEqual(ticket.requester, user?.email)) return false
      if (filter === 'assigned' && !emailsEqual(ticket.assignee, user?.email)) return false
      if (trimmedQuery) {
        const haystack = [
          formatTicketNumber(ticket),
          ticket.subject,
          ticket.description,
          ticket.requester_name,
          ticket.requester,
          ticket.assignee_name,
          ticket.assignee,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(trimmedQuery)) return false
      }
      return true
    })
    .sort((a, b) => {
      if (sort === 'oldest') return new Date(a.created_at || 0) - new Date(b.created_at || 0)
      if (sort === 'priority') return (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9)
      return new Date(b.created_at || 0) - new Date(a.created_at || 0)
    })

  const hasActiveFilters = Boolean(trimmedQuery) || statusFilter !== 'all' || filter !== 'all'

  function clearFilters() {
    setQuery('')
    setStatusFilter('all')
    setFilter('all')
  }

  return (
    <section className="ticket-list" aria-labelledby="ticket-list-heading">
      <div className="ticket-list__header">
        <h2 id="ticket-list-heading">{user?.name ? `${user.name}'s Tickets` : 'My Tickets'}</h2>
        <p className="ticket-status-counts">
          Open: {statusCounts.open} · Pending: {statusCounts.pending} · Closed: {statusCounts.closed}
        </p>
      </div>

      <div className="status-pills" role="group" aria-label="Filter by status">
        {STATUS_OPTIONS.map((option) => {
          const count = option.value === 'all' ? tickets.length : statusCounts[option.value]
          return (
            <button
              key={option.value}
              type="button"
              className="status-pill"
              aria-pressed={statusFilter === option.value}
              onClick={() => setStatusFilter(option.value)}
            >
              {option.label} ({count})
            </button>
          )
        })}
      </div>

      <search className="ticket-controls" aria-label="Search and filter tickets">
        <div className="ticket-controls__field ticket-controls__search">
          <label htmlFor={searchId}>Search</label>
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search tickets, #number, or name…"
            autoCorrect="off"
            spellCheck={false}
          />
        </div>

        <div className="ticket-controls__field">
          <label htmlFor={showId}>Show</label>
          <select id={showId} value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="all">All</option>
            <option value="requested">Requested by me</option>
            <option value="assigned">Assigned to me</option>
          </select>
        </div>

        <div className="ticket-controls__field">
          <label htmlFor={sortId}>Sort by</label>
          <select id={sortId} value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="priority">Priority</option>
          </select>
        </div>
      </search>

      {tickets.length === 0 ? (
        <div className="ticket-list__empty-box">
          <p className="ticket-list__empty">No tickets yet. Create one to get started.</p>
          {onCreate && (
            <button type="button" className="btn btn--primary" onClick={onCreate}>
              Create your first ticket
            </button>
          )}
        </div>
      ) : visible.length === 0 ? (
        <div className="ticket-list__empty-box">
          <p className="ticket-list__empty">No tickets match your current search or filters.</p>
          {hasActiveFilters && (
            <button type="button" className="btn btn--subtle" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="ticket-grid">
          {visible.map((ticket) => (
            <TicketCard key={ticket.id} ticket={ticket} onSelect={onSelect} />
          ))}
        </div>
      )}
    </section>
  )
}

export default TicketList
