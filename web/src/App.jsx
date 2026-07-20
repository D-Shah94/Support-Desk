import { useEffect, useState } from 'react'
import { fetchTickets } from './api.js'
import './App.css'

function App() {
  const [tickets, setTickets] = useState([])
  const [error, setError] = useState(null)

  useEffect(() => {
    fetchTickets()
      .then(setTickets)
      .catch((err) => setError(err.message))
  }, [])

  return (
    <main>
      <h1>Support Desk</h1>
      {error ? (
        <p>{error}</p>
      ) : (
        <ul>
          {tickets.map((ticket) => (
            <li key={ticket.id}>
              {ticket.subject} — {ticket.status} ({ticket.priority})
            </li>
          ))}
        </ul>
      )}
      <footer>{tickets.length} tickets</footer>
    </main>
  )
}

export default App
