import { useId, useState } from 'react'
import { createComment } from '../lib/api.js'
import { emailsEqual, formatShortDate } from '../lib/format.js'
import ErrorMessage from './ErrorMessage.jsx'
import { useToast } from './toastContext.js'

const MAX_COMMENT = 5000

function initialsFor(nameOrEmail) {
  const parts = String(nameOrEmail || '?')
    .trim()
    .split(/\s+/)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return String(parts[0] || '?').slice(0, 2).toUpperCase()
}

function formatCommentTime(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const day = formatShortDate(iso)
  const time = date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  return day ? `${day}, ${time}` : time
}

export function CommentThread({
  ticketId,
  comments,
  currentUser,
  token,
  onCommentAdded,
  onSessionExpired,
}) {
  const [body, setBody] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const replyId = useId()
  const { showToast } = useToast()

  async function submitReply() {
    const trimmed = body.trim()
    if (!trimmed || submitting) return

    setSubmitting(true)
    setError(null)
    try {
      const created = await createComment(ticketId, trimmed, token)
      setBody('')
      onCommentAdded?.(created)
      showToast('Reply posted', { tone: 'success' })
    } catch (err) {
      if (err.status === 401) onSessionExpired?.()
      else setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    submitReply()
  }

  function handleKeyDown(event) {
    if (event.nativeEvent?.isComposing) return
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault()
      submitReply()
    }
  }

  return (
    <section className="detail-section" aria-labelledby="comments-heading">
      <div className="detail-section__header">
        <h3 id="comments-heading">
          Conversation ({comments.length})
        </h3>
      </div>

      {comments.length === 0 ? (
        <p className="detail-section__empty">
          No replies yet. Add an update or ask a follow-up question below.
        </p>
      ) : (
        <ol className="comment-list">
          {comments.map((comment) => {
            const isMine =
              comment.author_id === currentUser?.id ||
              emailsEqual(comment.author_email, currentUser?.email)
            const authorLabel = comment.author_name || comment.author_email || 'Unknown user'

            return (
              <li key={comment.id} className={`comment-item ${isMine ? 'comment-item--mine' : ''}`}>
                <div className="comment-item__header">
                  <span className="comment-avatar" aria-hidden="true">
                    {initialsFor(authorLabel)}
                  </span>
                  <div className="comment-item__author">
                    <strong>{authorLabel}</strong>
                    {isMine && <span className="comment-badge">You</span>}
                  </div>
                  <time className="comment-item__time" dateTime={comment.created_at}>
                    {formatCommentTime(comment.created_at)}
                  </time>
                </div>
                <p className="comment-item__body">{comment.body}</p>
              </li>
            )
          })}
        </ol>
      )}

      <form className="comment-composer" onSubmit={handleSubmit}>
        <div className="form-field">
          <label htmlFor={replyId}>Add a reply</label>
          <textarea
            id={replyId}
            name="comment"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Write a helpful update or question…"
            maxLength={MAX_COMMENT}
            rows={3}
          />
          <p className="char-counter">
            {body.length}/{MAX_COMMENT}
          </p>
        </div>

        {error && <ErrorMessage message={error} />}

        <div className="comment-composer__footer">
          <span className="field-hint">Tip: press Ctrl+Enter (or ⌘+Enter) to send</span>
          <button
            type="submit"
            className="btn btn--primary"
            disabled={submitting || !body.trim()}
          >
            {submitting ? 'Sending…' : 'Send reply'}
          </button>
        </div>
      </form>
    </section>
  )
}
