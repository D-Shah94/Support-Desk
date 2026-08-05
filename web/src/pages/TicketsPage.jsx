import { useEffect, useState } from 'react'
import { fetchTickets } from '../lib/api.js'
import { getToken } from '../lib/auth.js'
import TicketList from '../components/TicketList.jsx'
import ErrorMessage from '../components/ErrorMessage.jsx'
import TicketDetailPage from './TicketDetailPage.jsx'

function TicketsPage({ onSessionExpired }) {
  const [tickets, setTickets] = useState([])
  const [error, setError] = useState(null)
  const [selectedId, setSelectedId] = useState(null)

  useEffect(() => {
    fetchTickets(getToken())
      .then(setTickets)
      .catch((err) => {
        // A 401 flips `authed` in the parent, which redirects to /login
        // before this component renders again, so no local error UI needed.
        if (err.status === 401) onSessionExpired?.()
        else setError(err)
      })
  }, [])

  if (selectedId != null) {
    return <TicketDetailPage id={selectedId} onBack={() => setSelectedId(null)} />
  }

  if (error) {
    return <ErrorMessage message={error.message} />
  }

  return <TicketList tickets={tickets} onSelect={setSelectedId} />
}

export default TicketsPage
