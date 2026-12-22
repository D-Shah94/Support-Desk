// Support Desk Companion — Manifest V3 Service Worker
// Ephemeral by design: all state lives in chrome.storage.local, never in globals.

const BADGE_ALARM = 'supportdesk-badge-sync'
const DEFAULT_SERVER_URL = 'http://localhost:4000'
const STORAGE_KEYS = ['serverUrl', 'token', 'refreshToken', 'user']

async function configureSidePanel() {
  try {
    await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })
  } catch (err) {
    console.error('Could not set side panel behavior:', err)
  }
}

async function ensureAlarm() {
  const existing = await chrome.alarms.get(BADGE_ALARM)
  if (!existing) {
    chrome.alarms.create(BADGE_ALARM, { periodInMinutes: 5 })
  }
}

async function normalizeServerUrl(raw) {
  const value = (raw || DEFAULT_SERVER_URL).trim().replace(/\/+$/, '')
  return value || DEFAULT_SERVER_URL
}

async function tryRefreshSession(serverUrl, refreshToken) {
  if (!refreshToken) return null
  try {
    const res = await fetch(`${serverUrl}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
    if (!res.ok) return null
    const data = await res.json()
    await chrome.storage.local.set({
      token: data.token,
      refreshToken: data.refreshToken,
      user: data.user,
    })
    return data.token
  } catch {
    return null
  }
}

async function syncBadgeCount() {
  const stored = await chrome.storage.local.get(STORAGE_KEYS)
  if (!stored.token && !stored.refreshToken) {
    await chrome.action.setBadgeText({ text: '' })
    return { count: null }
  }

  const serverUrl = await normalizeServerUrl(stored.serverUrl)
  let token = stored.token

  const fetchCount = async (accessToken) =>
    fetch(`${serverUrl}/api/tickets/count`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })

  try {
    let res = token ? await fetchCount(token) : { status: 401, ok: false }
    if (res.status === 401 && stored.refreshToken) {
      token = await tryRefreshSession(serverUrl, stored.refreshToken)
      if (token) {
        res = await fetchCount(token)
      }
    }

    if (!res.ok) {
      if (res.status === 401) {
        await chrome.action.setBadgeText({ text: '' })
      }
      return { count: null }
    }

    const { count } = await res.json()
    const text = count > 0 ? (count > 99 ? '99+' : String(count)) : ''
    await chrome.action.setBadgeBackgroundColor({ color: '#0284c7' })
    await chrome.action.setBadgeText({ text })
    return { count }
  } catch {
    return { count: null }
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  await configureSidePanel()
  await ensureAlarm()
  await syncBadgeCount()
})

chrome.runtime.onStartup.addListener(async () => {
  await configureSidePanel()
  await ensureAlarm()
  await syncBadgeCount()
})

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === BADGE_ALARM) {
    await syncBadgeCount()
  }
})

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'SYNC_BADGE') {
    ;(async () => {
      const result = await syncBadgeCount()
      sendResponse(result)
    })()
    return true
  }

  if (message?.type === 'CLEAR_BADGE') {
    ;(async () => {
      await chrome.action.setBadgeText({ text: '' })
      sendResponse({ ok: true })
    })()
    return true
  }
})
