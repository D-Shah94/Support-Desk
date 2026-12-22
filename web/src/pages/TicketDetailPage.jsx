import { useEffect, useId, useState } from 'react'
import {
  fetchAttachments,
  fetchComments,
  fetchTicket,
  fetchUsers,
  updateTicket,
} from '../lib/api.js'
import { useAuth } from '../auth/authContext.js'
import ErrorMessage from '../components/ErrorMessage.jsx'
import { AttachmentGallery } from '../components/AttachmentGallery.jsx'
import { CommentThread } from '../components/CommentThread.jsx'
import { useToast } from '../components/toastContext.js'
import { emailsEqual, formatShortDate, formatTicketNumber } from '../lib/format.js'

function TicketDetailPage({ id, onBack, onUpdate, onSessionExpired, leavingNotice }) {
  const [ticket, setTicket] = useState(null)
  const [comments, setComments] = useState([])
  const [attachments, setAttachments] = useState([])
  const [teammates, setTeammates] = useState([])
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)
  const [retryCount, setRetryCount] = useState(0)
  const [actionError, setActionError] = useState(null)
  const [updating, setUpdating] = useState(false)
  const { token, user } = useAuth()
  const { showToast } = useToast()

  const statusId = useId()
  const priorityId = useId()
  const assigneeId = useId()

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    setActionError(null)
    setTicket(null)
    setComments([])
    setAttachments([])

    fetchTicket(id, token)
      .then((data) => {
        if (cancelled) return
        setTicket(data)

        // Load supplemental details in parallel without blocking the main ticket view
        Promise.resolve(fetchComments(id, token))
          .then((list) => {
            if (!cancelled && Array.isArray(list)) setComments(list)
          })
          .catch(() => {})

        Promise.resolve(fetchAttachments(id, token))
          .then((list) => {
            if (!cancelled && Array.isArray(list)) setAttachments(list)
          })
          .catch(() => {})

        Promise.resolve(fetchUsers(token))
          .then((list) => {
            if (!cancelled && Array.isArray(list)) setTeammates(list)
          })
          .catch(() => {})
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
  }, [id, retryCount, token, onSessionExpired])

  async function applyUpdate(patch, successMessage) {
    setUpdating(true)
    setActionError(null)
    try {
      const updated = await updateTicket(id, patch, token)
      setTicket(updated)
      onUpdate?.(updated)
      if (successMessage) {
        showToast(successMessage, { tone: 'success' })
      }
    } catch (err) {
      if (err.status === 401) onSessionExpired?.()
      else setActionError(err.message)
    } finally {
      setUpdating(false)
    }
  }

  async function handleCopyLink() {
    if (typeof window === 'undefined' || !navigator.clipboard?.writeText) {
      showToast('Copy the URL from your browser address bar to share this ticket.', { tone: 'info' })
      return
    }
    try {
      await navigator.clipboard.writeText(window.location.href)
      showToast('Ticket link copied to clipboard', { tone: 'success' })
    } catch {
      showToast('Could not copy automatically. Copy the URL from the address bar.', { tone: 'info' })
    }
  }

  if (loading) {
    return (
      <div className="status-panel">
        <p role="status">Loading ticket…</p>
      </div>
    )
  }

  if (error) {
    if (error.status === 404) {
      return (
        <div>
          <ErrorMessage message={error.message} />
          <button type="button" className="btn btn--subtle" onClick={onBack}>
            &larr; Back to tickets
          </button>
        </div>
      )
    }
    return (
      <div>
        <ErrorMessage message={error.message} onRetry={() => setRetryCount((n) => n + 1)} />
        <button type="button" className="btn btn--subtle" onClick={onBack}>
          &larr; Back to tickets
        </button>
      </div>
    )
  }

  const displayNumber = formatTicketNumber(ticket)
  const createdLabel = formatShortDate(ticket.created_at)
  const updatedLabel = formatShortDate(ticket.updated_at)
  const isAssignedToMe = emailsEqual(ticket.assignee, user?.email)
  const isUnassigned = !ticket.assignee

  const currentAssigneeOption = teammates.find((member) => emailsEqual(member.email, ticket.assignee))
  const currentAssigneeValue = currentAssigneeOption ? currentAssigneeOption.id : ''

  function handleAssigneeSelect(event) {
    const selectedUserId = event.target.value || null
    if (selectedUserId === null) {
      applyUpdate({ assigneeId: null }, 'Ticket unassigned')
      return
    }
    const chosen = teammates.find((member) => member.id === selectedUserId)
    const label = chosen ? `Assigned to ${chosen.name || chosen.email}` : 'Assignee updated'
    applyUpdate({ assigneeId: selectedUserId }, label)
  }

  function handleCommentAdded(comment) {
    setComments((prev) => [...prev, comment])
    if (!ticket) return
    const next = {
      ...ticket,
      comment_count: (ticket.comment_count ?? 0) + 1,
      updated_at: comment.created_at || new Date().toISOString(),
    }
    setTicket(next)
    onUpdate?.(next)
  }

  function handleAttachmentAdded(attachment) {
    setAttachments((prev) => [...prev, attachment])
    if (!ticket) return
    const next = {
      ...ticket,
      attachment_count: (ticket.attachment_count ?? 0) + 1,
      updated_at: attachment.created_at || new Date().toISOString(),
    }
    setTicket(next)
    onUpdate?.(next)
  }

  function handleAttachmentRemoved(attachmentId) {
    setAttachments((prev) => prev.filter((item) => item.id !== attachmentId))
    if (!ticket) return
    const next = {
      ...ticket,
      attachment_count: Math.max(0, (ticket.attachment_count ?? 1) - 1),
    }
    setTicket(next)
    onUpdate?.(next)
  }

  return (
    <article className="ticket-card" aria-label={`Ticket ${displayNumber}: ${ticket.subject}`}>
      <div className="detail-header">
        <button type="button" className="btn btn--subtle btn--compact" onClick={onBack}>
          &larr; Back to tickets
        </button>
        <button type="button" className="btn btn--ghost btn--compact" onClick={handleCopyLink}>
          Copy link
        </button>
      </div>

      {leavingNotice && (
        <p className="notice-banner" role="status">
          {leavingNotice}
        </p>
      )}

      <p className="ticket-card__id">{displayNumber}</p>
      <h2>{ticket.subject}</h2>
      <p className="ticket-card__meta">
        <span className={`badge badge--status-${ticket.status}`}>{ticket.status}</span>
        <span className={`badge badge--priority-${ticket.priority}`}>{ticket.priority}</span>
      </p>

      <div className="detail-facts">
        <p className="detail-facts__value ticket-card__requester">
          Requested by: {ticket.requester_name ?? ticket.requester}
        </p>
        <p className="detail-facts__value ticket-card__assignee">
          Assigned to: {ticket.assignee_name ?? ticket.assignee ?? 'Unassigned'}
        </p>
        {createdLabel && (
          <p className="detail-facts__value ticket-card__created">Created: {createdLabel}</p>
        )}
        {updatedLabel && (
          <p className="detail-facts__value ticket-card__updated">Updated: {updatedLabel}</p>
        )}
      </div>

      {ticket.description ? (
        <p className="ticket-card__description">{ticket.description}</p>
      ) : (
        <p className="ticket-card__description ticket-card__description--empty">
          No description provided.
        </p>
      )}

      <div className="detail-actions">
        <div className="detail-actions__selects">
          <div className="form-field">
            <label htmlFor={statusId}>Status</label>
            <select
              id={statusId}
              value={ticket.status}
              onChange={(event) =>
                applyUpdate({ status: event.target.value }, `Status set to ${event.target.value}`)
              }
              disabled={updating}
            >
              <option value="open">Open</option>
              <option value="pending">Pending</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          <div className="form-field">
            <label htmlFor={priorityId}>Priority</label>
            <select
              id={priorityId}
              value={ticket.priority}
              onChange={(event) =>
                applyUpdate(
                  { priority: event.target.value },
                  `Priority set to ${event.target.value}`,
                )
              }
              disabled={updating}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>

          {teammates.length > 0 && (
            <div className="form-field">
              <label htmlFor={assigneeId}>Assignee</label>
              <select
                id={assigneeId}
                value={currentAssigneeValue}
                onChange={handleAssigneeSelect}
                disabled={updating}
              >
                <option value="">Unassigned</option>
                {teammates.map((member) => {
                  const isSelf = member.id === user?.id || emailsEqual(member.email, user?.email)
                  return (
                    <option key={member.id} value={member.id}>
                      {member.name || member.email}
                      {isSelf ? ' (you)' : ''}
                    </option>
                  )
                })}
              </select>
            </div>
          )}
        </div>

        <div className="detail-actions__buttons">
          <button
            type="button"
            className="btn btn--subtle"
            onClick={() => applyUpdate({ assigneeId: user?.id }, 'Ticket assigned to you')}
            disabled={updating || isAssignedToMe}
          >
            Assign to me
          </button>
          <button
            type="button"
            className="btn btn--subtle"
            onClick={() => applyUpdate({ assigneeId: null }, 'Ticket unassigned')}
            disabled={updating || isUnassigned}
          >
            Unassign
          </button>
        </div>

        {actionError && <ErrorMessage message={actionError} />}
      </div>

      <AttachmentGallery
        ticketId={id}
        attachments={attachments}
        token={token}
        onAdded={handleAttachmentAdded}
        onRemoved={handleAttachmentRemoved}
        onSessionExpired={onSessionExpired}
      />

      <CommentThread
        ticketId={id}
        comments={comments}
        currentUser={user}
        token={token}
        onCommentAdded={handleCommentAdded}
        onSessionExpired={onSessionExpired}
      />
    </article>
  )
}

export default TicketDetailPage
