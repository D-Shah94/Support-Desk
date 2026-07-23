import { useEffect, useState } from 'react'
import { fetchTickets } from '../services/ticketsApi.js'
import TicketList from '../components/TicketList.jsx'
import ErrorMessage from '../components/ErrorMessage.jsx'
import TicketDetailPage from './TicketDetailPage.jsx'

function TicketsPage() {
  const [tickets, setTickets] = useState([])
  const [error, setError] = useState(null)
  const [selectedId, setSelectedId] = useState(null)

  useEffect(() => {
    fetchTickets()
      .then(setTickets)
      .catch((err) => setError(err.message))
  }, [])

  if (selectedId != null) {
    return <TicketDetailPage id={selectedId} onBack={() => setSelectedId(null)} />
  }

  return error ? (
    <ErrorMessage message={error} />
  ) : (
    <TicketList tickets={tickets} onSelect={setSelectedId} />
  )
}

export default TicketsPage
