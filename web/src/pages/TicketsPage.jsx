import { useEffect, useState } from 'react'
import { fetchTickets } from '../services/ticketsApi.js'
import TicketList from '../components/TicketList.jsx'
import ErrorMessage from '../components/ErrorMessage.jsx'

function TicketsPage() {
  const [tickets, setTickets] = useState([])
  const [error, setError] = useState(null)

  useEffect(() => {
    fetchTickets()
      .then(setTickets)
      .catch((err) => setError(err.message))
  }, [])

  return error ? <ErrorMessage message={error} /> : <TicketList tickets={tickets} />
}

export default TicketsPage
