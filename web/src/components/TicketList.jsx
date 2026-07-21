import TicketCard from './TicketCard.jsx'

function TicketList({ tickets }) {
  return (
    <div className="ticket-grid">
      {tickets.map((ticket) => (
        <TicketCard key={ticket.id} ticket={ticket} />
      ))}
    </div>
  )
}

export default TicketList
