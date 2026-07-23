import TicketCard from './TicketCard.jsx'

function TicketList({ tickets, onSelect }) {
  return (
    <div className="ticket-grid">
      {tickets.map((ticket) => (
        <TicketCard key={ticket.id} ticket={ticket} onSelect={onSelect} />
      ))}
    </div>
  )
}

export default TicketList
