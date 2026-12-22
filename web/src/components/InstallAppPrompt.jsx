import { useEffect, useState } from 'react'

const DISMISSED_KEY = 'supportdesk.install-dismissed'

function isStandaloneMode() {
  if (typeof window === 'undefined') return false
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator?.standalone === true
  )
}

function isIosSafari() {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent || ''
  const isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua)
  return isIos && isSafari
}

export function InstallAppPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState(null)
  const [installed, setInstalled] = useState(() => isStandaloneMode())
  const [showIosGuide, setShowIosGuide] = useState(false)
  const [iosEligible, setIosEligible] = useState(false)
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(DISMISSED_KEY) === '1'
    } catch {
      return false
    }
  })

  useEffect(() => {
    if (installed) return

    if (isIosSafari()) {
      setIosEligible(true)
    }

    function handleBeforeInstallPrompt(event) {
      event.preventDefault()
      setDeferredPrompt(event)
    }

    function handleAppInstalled() {
      setInstalled(true)
      setDeferredPrompt(null)
      setShowIosGuide(false)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [installed])

  if (installed) return null

  async function handleInstallClick() {
    if (deferredPrompt) {
      deferredPrompt.prompt()
      const choice = await deferredPrompt.userChoice.catch(() => null)
      if (choice?.outcome === 'accepted') {
        setInstalled(true)
      }
      setDeferredPrompt(null)
      return
    }
    if (iosEligible) {
      setShowIosGuide((open) => !open)
    }
  }

  function handleDismiss() {
    setDismissed(true)
    setShowIosGuide(false)
    try {
      localStorage.setItem(DISMISSED_KEY, '1')
    } catch {
      // ignore storage errors
    }
  }

  if (!deferredPrompt && (!iosEligible || dismissed)) {
    return null
  }

  return (
    <div className="install-prompt">
      <button
        type="button"
        className="btn btn--subtle btn--compact"
        onClick={handleInstallClick}
        aria-expanded={iosEligible ? showIosGuide : undefined}
      >
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3v12" />
          <path d="m7 10 5 5 5-5" />
          <path d="M5 20h14" />
        </svg>
        <span>Install app</span>
      </button>

      {showIosGuide && (
        <div className="install-guide" role="region" aria-label="Install instructions for iPhone and iPad">
          <p className="install-guide__text">
            Add Support Desk to your Home Screen: tap the <strong>Share</strong> icon in Safari, then tap{' '}
            <strong>Add to Home Screen</strong>.
          </p>
          <button type="button" className="btn btn--ghost btn--compact" onClick={handleDismiss}>
            Got it
          </button>
        </div>
      )}
    </div>
  )
}
