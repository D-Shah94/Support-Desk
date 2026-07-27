function TicketList({ tickets }) {
  return (
    <ul>
      {tickets.map((ticket) => (
        <li key={ticket.id}>
          {ticket.subject} — {ticket.status} ({ticket.priority})
        </li>
      ))}
    </ul>
  )
}

export default TicketList
