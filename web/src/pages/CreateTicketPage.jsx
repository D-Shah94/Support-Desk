import { useEffect, useId, useRef, useState } from 'react'
import { createTicket, uploadAttachment } from '../lib/api.js'
import { useAuth } from '../auth/authContext.js'
import ErrorMessage from '../components/ErrorMessage.jsx'
import { useToast } from '../components/toastContext.js'
import {
  formatFileSize,
  MAX_ATTACHMENTS_PER_TICKET,
  prepareImageAttachment,
} from '../lib/images.js'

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
  const [pendingImages, setPendingImages] = useState([])
  const [draftRestored, setDraftRestored] = useState(() => Boolean(initialDraft))
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const fileInputRef = useRef(null)
  const { token } = useAuth()
  const { showToast } = useToast()

  const headingId = useId()
  const subjectId = useId()
  const descriptionId = useId()
  const priorityBaseId = useId()
  const uploadId = useId()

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

  async function addFiles(fileList) {
    const files = Array.from(fileList || []).filter(Boolean)
    if (files.length === 0) return

    const remaining = MAX_ATTACHMENTS_PER_TICKET - pendingImages.length
    if (files.length > remaining) {
      setError(`You can attach up to ${MAX_ATTACHMENTS_PER_TICKET} screenshots per ticket.`)
      return
    }

    setError(null)
    try {
      const prepared = []
      for (const file of files) {
        prepared.push(await prepareImageAttachment(file))
      }
      setPendingImages((prev) => [...prev, ...prepared])
    } catch (err) {
      setError(err.message)
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  function handlePaste(event) {
    const items = Array.from(event.clipboardData?.items || [])
    const images = items
      .filter((item) => item.type.startsWith('image/'))
      .map((item) => item.getAsFile())
      .filter(Boolean)
    if (images.length > 0) {
      event.preventDefault()
      addFiles(images)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      const ticket = await createTicket({ subject, description, priority }, token)
      let uploadedCount = 0
      for (const image of pendingImages) {
        try {
          await uploadAttachment(
            ticket.id,
            {
              filename: image.filename,
              mimeType: image.mimeType,
              dataBase64: image.dataBase64,
            },
            token,
          )
          uploadedCount += 1
        } catch {
          // Ticket is already created; user can retry failed screenshot uploads on detail page
        }
      }
      clearDraftStorage()
      showToast(
        uploadedCount > 0
          ? `Ticket created with ${uploadedCount} screenshot${uploadedCount === 1 ? '' : 's'}`
          : 'Ticket created',
        { tone: 'success' },
      )
      onCreated?.({ ...ticket, attachment_count: uploadedCount })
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
    setPendingImages([])
    setDraftRestored(false)
  }

  return (
    <form
      className="panel create-panel"
      onSubmit={handleSubmit}
      onPaste={handlePaste}
      aria-labelledby={headingId}
    >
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

      <div className="form-field">
        <span className="upload-heading">
          Screenshots or photos (optional, up to {MAX_ATTACHMENTS_PER_TICKET})
        </span>
        <label htmlFor={uploadId} className="upload-dropzone">
          <input
            ref={fileInputRef}
            id={uploadId}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            multiple
            className="visually-hidden"
            disabled={submitting || pendingImages.length >= MAX_ATTACHMENTS_PER_TICKET}
            onChange={(event) => addFiles(event.target.files)}
          />
          <span>
            Tap to choose from camera/photos, or paste a screenshot (Ctrl+V / ⌘+V)
          </span>
        </label>

        {pendingImages.length > 0 && (
          <div className="attachment-grid">
            {pendingImages.map((image, idx) => (
              <div key={`${image.filename}-${idx}`} className="attachment-card">
                <div className="attachment-card__preview">
                  <img src={image.previewUrl} alt={image.filename} />
                </div>
                <div className="attachment-card__meta">
                  <span className="attachment-card__name" title={image.filename}>
                    {image.filename}
                  </span>
                  <span className="attachment-card__size">{formatFileSize(image.sizeBytes)}</span>
                </div>
                <button
                  type="button"
                  className="btn btn--ghost btn--compact attachment-card__remove"
                  onClick={() =>
                    setPendingImages((prev) => prev.filter((_, itemIdx) => itemIdx !== idx))
                  }
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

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
