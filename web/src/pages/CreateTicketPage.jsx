import { useEffect, useId, useState } from 'react'
import { createTicket } from '../lib/api.js'
import { useAuth } from '../auth/authContext.js'
import ErrorMessage from '../components/ErrorMessage.jsx'
import { useToast } from '../components/toastContext.js'

// Mirrors MAX_TICKET_SUBJECT/MAX_TICKET_DESCRIPTION in server/src/constants/index.js
const MAX_SUBJECT = 200
const MAX_DESCRIPTION = 5000
const DRAFT_KEY = 'supportdesk.ticket-draft'

const PRIORITIES = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
]

function loadDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed && (parsed.subject || parsed.description)) {
      return {
        subject: typeof parsed.subject === 'string' ? parsed.subject : '',
        description: typeof parsed.description === 'string' ? parsed.description : '',
        priority: ['low', 'medium', 'high'].includes(parsed.priority) ? parsed.priority : 'medium',
      }
    }
  } catch {
    // ignore storage issues
  }
  return null
}

function clearDraftStorage() {
  try {
    localStorage.removeItem(DRAFT_KEY)
  } catch {
    // ignore
  }
}

function CreateTicketPage({ onCreated, onCancel, onSessionExpired }) {
  const initialDraft = loadDraft()
  const [subject, setSubject] = useState(() => initialDraft?.subject ?? '')
  const [description, setDescription] = useState(() => initialDraft?.description ?? '')
  const [priority, setPriority] = useState(() => initialDraft?.priority ?? 'medium')
  const [draftRestored, setDraftRestored] = useState(() => Boolean(initialDraft))
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const { token } = useAuth()
  const { showToast } = useToast()

  const headingId = useId()
  const subjectId = useId()
  const descriptionId = useId()
  const priorityBaseId = useId()

  useEffect(() => {
    try {
      if (subject.trim() || description.trim()) {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ subject, description, priority }))
      } else {
        localStorage.removeItem(DRAFT_KEY)
      }
    } catch {
      // ignore storage restrictions
    }
  }, [subject, description, priority])

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      const ticket = await createTicket({ subject, description, priority }, token)
      clearDraftStorage()
      showToast('Ticket created', { tone: 'success' })
      onCreated?.(ticket)
    } catch (err) {
      if (err.status === 401) onSessionExpired?.()
      else setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  function handleDiscardDraft() {
    clearDraftStorage()
    setSubject('')
    setDescription('')
    setPriority('medium')
    setDraftRestored(false)
  }

  return (
    <form className="panel create-panel" onSubmit={handleSubmit} aria-labelledby={headingId}>
      <div className="create-panel__header">
        <div>
          <h2 id={headingId} className="create-panel__title">
            New support ticket
          </h2>
          <p className="create-panel__subtitle">
            Tell us what happened and how urgent it is. Your draft saves automatically.
          </p>
        </div>
        <button type="button" className="btn btn--ghost btn--compact" onClick={onCancel}>
          &larr; Back to tickets
        </button>
      </div>

      {draftRestored && (
        <div className="notice-banner" role="status">
          Draft restored from your previous session.{' '}
          <button type="button" className="btn-link" onClick={handleDiscardDraft}>
            Discard draft
          </button>
        </div>
      )}

      <div className="form-field">
        <label htmlFor={subjectId}>Subject</label>
        <input
          id={subjectId}
          name="subject"
          type="text"
          value={subject}
          onChange={(event) => setSubject(event.target.value)}
          placeholder="Short summary of the issue"
          enterKeyHint="next"
          autoFocus
          required
          maxLength={MAX_SUBJECT}
        />
        <p className="char-counter">
          {subject.length}/{MAX_SUBJECT}
        </p>
      </div>

      <div className="form-field">
        <label htmlFor={descriptionId}>Description</label>
        <span className="field-hint">
          Include any error messages or steps that help us reproduce the issue.
        </span>
        <textarea
          id={descriptionId}
          name="description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Describe what you were trying to do and what happened…"
          maxLength={MAX_DESCRIPTION}
        />
        <p className="char-counter">
          {description.length}/{MAX_DESCRIPTION}
        </p>
      </div>

      <fieldset className="priority-fieldset">
        <legend>Priority</legend>
        <div className="priority-options">
          {PRIORITIES.map((option) => {
            const inputId = `${priorityBaseId}-${option.value}`
            return (
              <div key={option.value} className="priority-option">
                <input
                  id={inputId}
                  type="radio"
                  name="priority"
                  value={option.value}
                  checked={priority === option.value}
                  onChange={() => setPriority(option.value)}
                />
                <label htmlFor={inputId}>{option.label}</label>
              </div>
            )
          })}
        </div>
      </fieldset>

      {error && <ErrorMessage message={error} />}

      <div className="form-actions">
        <button type="submit" className="btn btn--primary" disabled={submitting}>
          {submitting ? 'Creating…' : 'Create ticket'}
        </button>
        <button type="button" className="btn btn--subtle" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}

export default CreateTicketPage
