import { useEffect, useId, useRef, useState } from 'react'
import {
  deleteAttachment,
  fetchAttachmentBlobUrl,
  uploadAttachment,
} from '../lib/api.js'
import {
  formatFileSize,
  MAX_ATTACHMENTS_PER_TICKET,
  prepareImageAttachment,
} from '../lib/images.js'
import ErrorMessage from './ErrorMessage.jsx'
import { useToast } from './toastContext.js'

function AttachmentThumb({ ticketId, attachment, token, onOpen, onRemove, removing }) {
  const [src, setSrc] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    let objectUrl = null

    fetchAttachmentBlobUrl(ticketId, attachment.id, token)
      .then((url) => {
        if (!active) {
          URL.revokeObjectURL(url)
          return
        }
        objectUrl = url
        setSrc(url)
      })
      .catch(() => {
        if (active) setFailed(true)
      })

    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [ticketId, attachment.id, token])

  return (
    <div className="attachment-card">
      <button
        type="button"
        className="attachment-card__preview"
        onClick={() => src && onOpen({ ...attachment, src })}
        disabled={!src}
        aria-label={`View screenshot ${attachment.filename}`}
      >
        {src ? (
          <img src={src} alt={attachment.filename} loading="lazy" />
        ) : (
          <span className="attachment-card__placeholder">
            {failed ? 'Preview unavailable' : 'Loading…'}
          </span>
        )}
      </button>
      <div className="attachment-card__meta">
        <span className="attachment-card__name" title={attachment.filename}>
          {attachment.filename}
        </span>
        <span className="attachment-card__size">{formatFileSize(attachment.size_bytes)}</span>
      </div>
      <button
        type="button"
        className="btn btn--ghost btn--compact attachment-card__remove"
        onClick={() => onRemove(attachment.id)}
        disabled={removing}
        aria-label={`Remove ${attachment.filename}`}
      >
        Remove
      </button>
    </div>
  )
}

export function AttachmentGallery({
  ticketId,
  attachments,
  token,
  onAdded,
  onRemoved,
  onSessionExpired,
}) {
  const [uploading, setUploading] = useState(false)
  const [removingId, setRemovingId] = useState(null)
  const [error, setError] = useState(null)
  const [lightbox, setLightbox] = useState(null)
  const dialogRef = useRef(null)
  const fileInputRef = useRef(null)
  const inputId = useId()
  const { showToast } = useToast()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (lightbox && !dialog.open && typeof dialog.showModal === 'function') {
      dialog.showModal()
    } else if (!lightbox && dialog.open) {
      dialog.close()
    }
  }, [lightbox])

  const remaining = Math.max(0, MAX_ATTACHMENTS_PER_TICKET - attachments.length)

  async function handleFiles(fileList) {
    const files = Array.from(fileList || []).filter(Boolean)
    if (files.length === 0) return

    if (files.length > remaining) {
      setError(
        remaining === 0
          ? `Maximum of ${MAX_ATTACHMENTS_PER_TICKET} screenshots per ticket reached.`
          : `You can add up to ${remaining} more screenshot${remaining === 1 ? '' : 's'}.`,
      )
      return
    }

    setError(null)
    setUploading(true)
    try {
      for (const file of files) {
        const prepared = await prepareImageAttachment(file)
        const saved = await uploadAttachment(
          ticketId,
          {
            filename: prepared.filename,
            mimeType: prepared.mimeType,
            dataBase64: prepared.dataBase64,
          },
          token,
        )
        onAdded?.(saved)
      }
      showToast(files.length === 1 ? 'Screenshot added' : `${files.length} screenshots added`, {
        tone: 'success',
      })
    } catch (err) {
      if (err.status === 401) onSessionExpired?.()
      else setError(err.message)
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  async function handleRemove(attachmentId) {
    setError(null)
    setRemovingId(attachmentId)
    try {
      await deleteAttachment(ticketId, attachmentId, token)
      onRemoved?.(attachmentId)
      showToast('Screenshot removed', { tone: 'info' })
    } catch (err) {
      if (err.status === 401) onSessionExpired?.()
      else setError(err.message)
    } finally {
      setRemovingId(null)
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
      handleFiles(images)
    }
  }

  return (
    <section
      className="detail-section"
      aria-labelledby="attachments-heading"
      onPaste={handlePaste}
    >
      <div className="detail-section__header">
        <h3 id="attachments-heading">
          Screenshots &amp; photos ({attachments.length}/{MAX_ATTACHMENTS_PER_TICKET})
        </h3>
        {remaining > 0 && (
          <label htmlFor={inputId} className="btn btn--subtle btn--compact upload-label">
            <input
              ref={fileInputRef}
              id={inputId}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              multiple
              className="visually-hidden"
              disabled={uploading}
              onChange={(event) => handleFiles(event.target.files)}
            />
            {uploading ? 'Uploading…' : '+ Add screenshot'}
          </label>
        )}
      </div>

      {error && <ErrorMessage message={error} />}

      {attachments.length === 0 ? (
        <p className="detail-section__empty">
          No screenshots attached yet. Tap <strong>+ Add screenshot</strong> or paste an image from your clipboard.
        </p>
      ) : (
        <div className="attachment-grid">
          {attachments.map((attachment) => (
            <AttachmentThumb
              key={attachment.id}
              ticketId={ticketId}
              attachment={attachment}
              token={token}
              onOpen={setLightbox}
              onRemove={handleRemove}
              removing={removingId === attachment.id}
            />
          ))}
        </div>
      )}

      <dialog
        ref={dialogRef}
        className="lightbox-dialog"
        aria-label={lightbox ? `Preview of ${lightbox.filename}` : 'Screenshot preview'}
        onCancel={() => setLightbox(null)}
        onClick={(event) => {
          if (event.target === dialogRef.current) setLightbox(null)
        }}
      >
        {lightbox && (
          <div className="lightbox-dialog__body">
            <div className="lightbox-dialog__header">
              <strong>{lightbox.filename}</strong>
              <button
                type="button"
                className="btn btn--subtle btn--compact"
                onClick={() => setLightbox(null)}
              >
                Close
              </button>
            </div>
            <img src={lightbox.src} alt={lightbox.filename} className="lightbox-dialog__img" />
          </div>
        )}
      </dialog>
    </section>
  )
}
