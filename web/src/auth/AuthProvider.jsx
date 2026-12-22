import { useCallback, useEffect, useRef, useState } from 'react'
import { AuthContext } from './authContext.js'
import {
  login as apiLogin,
  register as apiRegister,
  refreshAuthToken,
  fetchCurrentUser,
} from '../lib/api.js'

const TOKEN_KEY = 'supportdesk.token'
const REFRESH_TOKEN_KEY = 'supportdesk.refreshToken'
const REFRESH_MARGIN_MS = 60_000

function safeGetStorage(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function safeSetStorage(key, value) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // ignore storage quota / private-mode restrictions
  }
}

function safeRemoveStorage(key) {
  try {
    localStorage.removeItem(key)
  } catch {
    // ignore
  }
}

function getTokenExpiryMs(jwtToken) {
  if (!jwtToken || typeof jwtToken !== 'string') return null
  const parts = jwtToken.split('.')
  if (parts.length !== 3) return null
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const payload = JSON.parse(atob(base64))
    return typeof payload.exp === 'number' ? payload.exp * 1000 : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => safeGetStorage(TOKEN_KEY))
  const [refreshToken, setRefreshToken] = useState(() => safeGetStorage(REFRESH_TOKEN_KEY))
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [sessionNotice, setSessionNotice] = useState(null)
  const refreshInFlightRef = useRef(null)

  const clearAuth = useCallback((notice = null) => {
    safeRemoveStorage(TOKEN_KEY)
    safeRemoveStorage(REFRESH_TOKEN_KEY)
    setToken(null)
    setRefreshToken(null)
    setUser(null)
    setSessionNotice(notice)
  }, [])

  const applySession = useCallback((data) => {
    if (data.token) {
      safeSetStorage(TOKEN_KEY, data.token)
      setToken(data.token)
    }
    if (data.refreshToken) {
      safeSetStorage(REFRESH_TOKEN_KEY, data.refreshToken)
      setRefreshToken(data.refreshToken)
    }
    if (data.user) {
      setUser(data.user)
    }
    setSessionNotice(null)
  }, [])

  const renewSession = useCallback(async () => {
    const storedRefresh = refreshToken || safeGetStorage(REFRESH_TOKEN_KEY)
    if (!storedRefresh) return false

    if (!refreshInFlightRef.current) {
      refreshInFlightRef.current = refreshAuthToken(storedRefresh)
        .then((data) => {
          applySession(data)
          return true
        })
        .catch(() => false)
        .finally(() => {
          refreshInFlightRef.current = null
        })
    }

    return refreshInFlightRef.current
  }, [refreshToken, applySession])

  // Initial session validation on mount or token change
  useEffect(() => {
    let cancelled = false

    async function hydrate() {
      if (!token) {
        const refreshed = await renewSession()
        if (!cancelled && !refreshed) {
          setUser(null)
        }
        if (!cancelled) setLoading(false)
        return
      }

      try {
        const { user: currentUser } = await fetchCurrentUser(token)
        if (!cancelled) setUser(currentUser)
      } catch (err) {
        if (cancelled) return
        if (err.status === 401) {
          const refreshed = await renewSession()
          if (!cancelled && !refreshed) {
            clearAuth('Your session expired. Please sign in again to continue.')
          }
        } else {
          // Transient network/server error — keep stored token so user can retry
          clearAuth(null)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    hydrate()
    return () => {
      cancelled = true
    }
  }, [token, renewSession, clearAuth])

  // Proactively refresh the short-lived access token before it expires, and when
  // returning to the tab/app on mobile devices so users aren't kicked out mid-task.
  useEffect(() => {
    if (!token || !refreshToken) return

    const expiryMs = getTokenExpiryMs(token)
    let timerId = null

    if (expiryMs) {
      const delay = Math.max(5_000, expiryMs - Date.now() - REFRESH_MARGIN_MS)
      timerId = setTimeout(() => {
        renewSession()
      }, delay)
    }

    function handleVisibilityChange() {
      if (document.visibilityState !== 'visible') return
      const exp = getTokenExpiryMs(token)
      if (!exp || exp - Date.now() <= REFRESH_MARGIN_MS * 2) {
        renewSession()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      if (timerId) clearTimeout(timerId)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [token, refreshToken, renewSession])

  async function signIn(email, password) {
    const data = await apiLogin(email, password)
    applySession(data)
  }

  async function signUp(email, name, password) {
    const data = await apiRegister(email, name, password)
    applySession(data)
  }

  const signOut = useCallback(
    (options) => {
      // No server call: JWTs are stateless signed claims; signing out clears
      // the browser's stored access & refresh tokens immediately.
      const expired = options && typeof options === 'object' && options.expired === true
      clearAuth(expired ? 'Your session expired. Please sign in again to continue.' : null)
    },
    [clearAuth],
  )

  const handleSessionExpired = useCallback(async () => {
    const refreshed = await renewSession()
    if (!refreshed) {
      signOut({ expired: true })
    }
    return refreshed
  }, [renewSession, signOut])

  const value = {
    user,
    token,
    loading,
    sessionNotice,
    clearSessionNotice: () => setSessionNotice(null),
    signIn,
    signUp,
    signOut,
    handleSessionExpired,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
