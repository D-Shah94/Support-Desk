import { useCallback, useEffect, useRef, useState } from 'react'
import { ToastContext } from './toastContext.js'

const AUTO_DISMISS_MS = 4000

let nextToastId = 1

function ToastItem({ toast, onDismiss }) {
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (paused) return
    const timer = setTimeout(() => onDismiss(toast.id), toast.duration ?? AUTO_DISMISS_MS)
    return () => clearTimeout(timer)
  }, [paused, toast.id, toast.duration, onDismiss])

  return (
    <div
      className={`toast toast--${toast.tone || 'info'}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <span className="toast__message">{toast.message}</span>
      {toast.actionLabel && toast.onAction && (
        <button
          type="button"
          className="btn-link toast__action"
          onClick={() => {
            toast.onAction()
            onDismiss(toast.id)
          }}
        >
          {toast.actionLabel}
        </button>
      )}
      <button
        type="button"
        className="toast__close"
        aria-label="Dismiss notification"
        onClick={() => onDismiss(toast.id)}
      >
        ×
      </button>
    </div>
  )
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const [announcement, setAnnouncement] = useState('')
  const announceTimerRef = useRef(null)

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const showToast = useCallback((message, options = {}) => {
    const id = nextToastId++
    setToasts((prev) => [...prev.slice(-2), { id, message, ...options }])

    const spoken = options.actionLabel ? `${message}. Actions available.` : message
    if (typeof document !== 'undefined' && typeof document.ariaNotify === 'function') {
      try {
        document.ariaNotify(spoken)
      } catch {
        // Fallback below
      }
    }

    if (announceTimerRef.current) clearTimeout(announceTimerRef.current)
    setAnnouncement('')
    announceTimerRef.current = setTimeout(() => {
      setAnnouncement(spoken)
    }, 30)
  }, [])

  useEffect(() => {
    return () => {
      if (announceTimerRef.current) clearTimeout(announceTimerRef.current)
    }
  }, [])

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="visually-hidden" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
      {toasts.length > 0 && (
        <div className="toast-region" role="region" aria-label="Notifications">
          {toasts.map((toast) => (
            <ToastItem key={toast.id} toast={toast} onDismiss={dismissToast} />
          ))}
        </div>
      )}
    </ToastContext.Provider>
  )
}
