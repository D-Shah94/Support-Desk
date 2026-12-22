import { useEffect, useState } from 'react'

const STORAGE_KEY = 'supportdesk.color-scheme'

function getSystemScheme() {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function getStoredScheme() {
  try {
    const val = localStorage.getItem(STORAGE_KEY)
    return val === 'light' || val === 'dark' ? val : null
  } catch {
    return null
  }
}

function syncMetaColorScheme(stored) {
  const meta = document.querySelector('meta[name="color-scheme"]')
  if (meta) {
    meta.content = stored ?? 'light dark'
  }
}

export function ThemeToggle() {
  const [stored, setStored] = useState(() => getStoredScheme())
  const [system, setSystem] = useState(() => getSystemScheme())

  useEffect(() => {
    syncMetaColorScheme(stored)
  }, [stored])

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')

    function handleChange(event) {
      setSystem(event.matches ? 'dark' : 'light')
    }

    function handleStorage(event) {
      if (event.key === STORAGE_KEY) {
        setStored(getStoredScheme())
      }
    }

    mq.addEventListener?.('change', handleChange)
    window.addEventListener('storage', handleStorage)
    return () => {
      mq.removeEventListener?.('change', handleChange)
      window.removeEventListener('storage', handleStorage)
    }
  }, [])

  const effective = stored ?? system
  const nextLabel = effective === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'

  function handleToggle() {
    const target = effective === 'dark' ? 'light' : 'dark'
    if (target === system) {
      // Returning to match the OS preference removes the override so future OS changes take effect.
      try {
        localStorage.removeItem(STORAGE_KEY)
      } catch {
        // ignore
      }
      setStored(null)
    } else {
      try {
        localStorage.setItem(STORAGE_KEY, target)
      } catch {
        // ignore
      }
      setStored(target)
    }
  }

  return (
    <button
      type="button"
      className="btn btn--subtle btn--icon"
      onClick={handleToggle}
      aria-label={nextLabel}
      title={nextLabel}
    >
      {effective === 'dark' ? (
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2" />
          <path d="M12 20v2" />
          <path d="m4.93 4.93 1.41 1.41" />
          <path d="m17.66 17.66 1.41 1.41" />
          <path d="M2 12h2" />
          <path d="M20 12h2" />
          <path d="m6.34 17.66-1.41 1.41" />
          <path d="m19.07 4.93-1.41 1.41" />
        </svg>
      ) : (
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
      )}
    </button>
  )
}
