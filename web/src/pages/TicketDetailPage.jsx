import { useEffect, useState } from 'react'
import { fetchTicket, updateTicket } from '../lib/api.js'
import { useAuth } from '../auth/authContext.js'
import ErrorMessage from '../components/ErrorMessage.jsx'

function TicketDetailPage({ id, onBack, onUpdate, onSessionExpired }) {
  const [ticket, setTicket] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)
  const [retryCount, setRetryCount] = useState(0)
  const [actionError, setActionError] = useState(null)
  const [updating, setUpdating] = useState(false)
  const { token, user } = useAuth()

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    setActionError(null)
    setTicket(null)

    fetchTicket(id, token)
      .then((data) => {
        if (!cancelled) setTicket(data)
      })
      .catch((err) => {
        if (!cancelled) {
          if (err.status === 401) onSessionExpired?.()
          else setError(err)
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [id, retryCount, token])

  async function applyUpdate(patch) {
    setUpdating(true)
    setActionError(null)
    try {
      const updated = await updateTicket(id, patch, token)
      setTicket(updated)
      onUpdate?.(updated)
    } catch (err) {
      if (err.status === 401) onSessionExpired?.()
      else setActionError(err.message)
    } finally {
      setUpdating(false)
    }
  }

  if (loading) return <p role="status">Loading ticket…</p>

  if (error) {
    if (error.status === 404) {
      return (
        <div>
          <ErrorMessage message={error.message} />
          <button type="button" onClick={onBack}>
            &larr; Back to tickets
          </button>
        </div>
      )
    }
    return (
      <div>
        <ErrorMessage
          message={error.message}
          onRetry={() => setRetryCount((n) => n + 1)}
        />
        <button type="button" onClick={onBack}>
          &larr; Back to tickets
        </button>
      </div>
    )
  }

  return (
    <article className="ticket-card" aria-label={`Ticket #${ticket.id}: ${ticket.subject}`}>
      <p>
        <button type="button" onClick={onBack}>
          &larr; Back to tickets
        </button>
      </p>
      <p className="ticket-card__id">#{ticket.id}</p>
      <h2>{ticket.subject}</h2>
      <p className="ticket-card__meta">
        <span className={`badge badge--status-${ticket.status}`}>{ticket.status}</span>
        <span className={`badge badge--priority-${ticket.priority}`}>{ticket.priority}</span>
      </p>
      <p className="ticket-card__requester">
        Requested by: {ticket.requester_name ?? ticket.requester}
      </p>
      <p className="ticket-card__assignee">
        Assigned to: {ticket.assignee_name ?? ticket.assignee ?? 'Unassigned'}
      </p>
      <p className="ticket-card__created">Created {new Date(ticket.created_at).toLocaleDateString()}</p>
      <p className="ticket-card__description">{ticket.description}</p>
      <label>
        Status
        <select
          value={ticket.status}
          onChange={(event) => applyUpdate({ status: event.target.value })}
          disabled={updating}
        >
          <option value="open">Open</option>
          <option value="pending">Pending</option>
          <option value="closed">Closed</option>
        </select>
      </label>
      <label>
        Priority
        <select
          value={ticket.priority}
          onChange={(event) => applyUpdate({ priority: event.target.value })}
          disabled={updating}
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
      </label>
      <p>
        <button
          type="button"
          onClick={() => applyUpdate({ assigneeId: user?.id })}
          disabled={updating}
        >
          Assign to me
        </button>
        <button
          type="button"
          onClick={() => applyUpdate({ assigneeId: null })}
          disabled={updating}
        >
          Unassign
        </button>
      </p>
      {actionError && <ErrorMessage message={actionError} />}
    </article>
  )
}

export default TicketDetailPage
