import { useState } from 'react'
import { createTicket } from '../lib/api.js'
import { useAuth } from '../auth/authContext.js'
import ErrorMessage from '../components/ErrorMessage.jsx'

// Mirrors MAX_TICKET_SUBJECT/MAX_TICKET_DESCRIPTION in server/src/constants/index.js
const MAX_SUBJECT = 200
const MAX_DESCRIPTION = 5000

function CreateTicketPage({ onCreated, onCancel, onSessionExpired }) {
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState('medium')
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const { token } = useAuth()

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      const ticket = await createTicket({ subject, description, priority }, token)
      onCreated?.(ticket)
    } catch (err) {
      if (err.status === 401) onSessionExpired?.()
      else setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="login-form" onSubmit={handleSubmit}>
      <label>
        Subject
        <input
          type="text"
          value={subject}
          onChange={(event) => setSubject(event.target.value)}
          autoFocus
          required
          maxLength={MAX_SUBJECT}
        />
      </label>
      <p className="char-counter">{subject.length}/{MAX_SUBJECT}</p>
      <label>
        Description
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={MAX_DESCRIPTION}
        />
      </label>
      <p className="char-counter">{description.length}/{MAX_DESCRIPTION}</p>
      <label>
        Priority
        <select value={priority} onChange={(event) => setPriority(event.target.value)}>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
      </label>
      {error && <ErrorMessage message={error} />}
      <button type="submit" disabled={submitting}>
        {submitting ? 'Creating…' : 'Create ticket'}
      </button>
      <button type="button" onClick={onCancel}>
        Cancel
      </button>
    </form>
  )
}

export default CreateTicketPage
