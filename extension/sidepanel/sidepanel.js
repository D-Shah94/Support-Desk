const DEFAULT_SERVER_URL = 'http://localhost:4000'

const state = {
  serverUrl: DEFAULT_SERVER_URL,
  token: null,
  refreshToken: null,
  user: null,
  tickets: [],
  capturedScreenshot: null,
}

const els = {
  userSubtitle: document.getElementById('user-subtitle'),
  openWebBtn: document.getElementById('open-web-btn'),
  logoutBtn: document.getElementById('logout-btn'),
  statusBanner: document.getElementById('status-banner'),
  errorBanner: document.getElementById('error-banner'),
  authView: document.getElementById('auth-view'),
  appView: document.getElementById('app-view'),
  loginForm: document.getElementById('login-form'),
  serverUrl: document.getElementById('server-url'),
  loginEmail: document.getElementById('login-email'),
  loginPassword: document.getElementById('login-password'),
  loginSubmit: document.getElementById('login-submit'),
  demoAliceBtn: document.getElementById('demo-alice-btn'),
  demoDanaBtn: document.getElementById('demo-dana-btn'),
  tabReport: document.getElementById('tab-report'),
  tabTickets: document.getElementById('tab-tickets'),
  panelReport: document.getElementById('panel-report'),
  panelTickets: document.getElementById('panel-tickets'),
  ticketCountLabel: document.getElementById('ticket-count-label'),
  attachTabBtn: document.getElementById('attach-tab-btn'),
  captureBtn: document.getElementById('capture-btn'),
  screenshotWrap: document.getElementById('screenshot-preview-wrap'),
  screenshotPreview: document.getElementById('screenshot-preview'),
  clearScreenshotBtn: document.getElementById('clear-screenshot-btn'),
  ticketForm: document.getElementById('ticket-form'),
  ticketSubject: document.getElementById('ticket-subject'),
  ticketDescription: document.getElementById('ticket-description'),
  ticketPriority: document.getElementById('ticket-priority'),
  createTicketBtn: document.getElementById('create-ticket-btn'),
  ticketSearch: document.getElementById('ticket-search'),
  refreshTicketsBtn: document.getElementById('refresh-tickets-btn'),
  ticketsList: document.getElementById('tickets-list'),
}

function normalizeUrl(raw) {
  return (raw || DEFAULT_SERVER_URL).trim().replace(/\/+$/, '') || DEFAULT_SERVER_URL
}

function showStatus(message) {
  els.errorBanner.hidden = true
  els.statusBanner.textContent = message
  els.statusBanner.hidden = !message
}

function showError(message) {
  els.statusBanner.hidden = true
  els.errorBanner.textContent = message
  els.errorBanner.hidden = !message
}

function clearBanners() {
  els.statusBanner.hidden = true
  els.errorBanner.hidden = true
}

async function saveSession(patch) {
  Object.assign(state, patch)
  await chrome.storage.local.set({
    serverUrl: state.serverUrl,
    token: state.token,
    refreshToken: state.refreshToken,
    user: state.user,
  })
}

async function clearSession() {
  state.token = null
  state.refreshToken = null
  state.user = null
  state.tickets = []
  await chrome.storage.local.remove(['token', 'refreshToken', 'user'])
  try {
    await chrome.runtime.sendMessage({ type: 'CLEAR_BADGE' })
  } catch {
    // service worker may be inactive
  }
  renderView()
}

async function apiRequest(path, { method = 'GET', body, auth = true, retried = false } = {}) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (auth && state.token) headers.Authorization = `Bearer ${state.token}`

  let res
  try {
    res = await fetch(`${state.serverUrl}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error(`Could not connect to ${state.serverUrl}. Check that Support Desk is running.`)
  }

  if (res.status === 401 && auth && !retried && state.refreshToken) {
    const refreshed = await tryRefresh()
    if (refreshed) {
      return apiRequest(path, { method, body, auth, retried: true })
    }
    await clearSession()
    throw new Error('Your session expired. Please sign in again.')
  }

  const text = await res.text()
  const data = text ? JSON.parse(text) : null
  if (!res.ok) {
    const message = data?.error?.message || data?.error || `Request failed (${res.status})`
    throw new Error(message)
  }
  return data
}

async function tryRefresh() {
  if (!state.refreshToken) return false
  try {
    const res = await fetch(`${state.serverUrl}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: state.refreshToken }),
    })
    if (!res.ok) return false
    const data = await res.json()
    await saveSession({
      token: data.token,
      refreshToken: data.refreshToken,
      user: data.user,
    })
    return true
  } catch {
    return false
  }
}

function renderView() {
  const signedIn = Boolean(state.token && state.user)
  els.authView.hidden = signedIn
  els.appView.hidden = !signedIn
  els.logoutBtn.hidden = !signedIn
  els.userSubtitle.textContent = signedIn
    ? `${state.user.name || state.user.email}`
    : 'Quick ticket & screenshot capture'
}

function selectTab(tab) {
  const isReport = tab === 'report'
  els.tabReport.setAttribute('aria-selected', String(isReport))
  els.tabTickets.setAttribute('aria-selected', String(!isReport))
  els.panelReport.hidden = !isReport
  els.panelTickets.hidden = isReport
}

function renderTickets() {
  const query = els.ticketSearch.value.trim().toLowerCase()
  const filtered = state.tickets.filter((t) => {
    if (!query) return true
    const num = t.ticket_number ? `#${t.ticket_number}` : ''
    return `${num} ${t.subject} ${t.status} ${t.priority}`.toLowerCase().includes(query)
  })

  els.ticketCountLabel.textContent = String(state.tickets.length)
  els.ticketsList.textContent = ''

  if (filtered.length === 0) {
    const empty = document.createElement('p')
    empty.className = 'ext-subtitle'
    empty.textContent = state.tickets.length === 0 ? 'No tickets yet.' : 'No matching tickets.'
    els.ticketsList.appendChild(empty)
    return
  }

  for (const ticket of filtered) {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'ticket-row'

    const top = document.createElement('div')
    top.className = 'ticket-row__top'
    const num = document.createElement('span')
    num.textContent = ticket.ticket_number ? `#${ticket.ticket_number}` : `#${ticket.id.slice(0, 8)}`
    const badge = document.createElement('span')
    badge.className = `badge badge--${ticket.status}`
    badge.textContent = ticket.status
    top.append(num, badge)

    const subject = document.createElement('span')
    subject.className = 'ticket-row__subject'
    subject.textContent = ticket.subject

    btn.append(top, subject)
    btn.addEventListener('click', async () => {
      await chrome.tabs.create({ url: `${state.serverUrl}/tickets/${encodeURIComponent(ticket.id)}` })
    })
    els.ticketsList.appendChild(btn)
  }
}

async function loadTickets() {
  try {
    state.tickets = await apiRequest('/api/tickets')
    renderTickets()
    try {
      await chrome.runtime.sendMessage({ type: 'SYNC_BADGE' })
    } catch {
      // service worker may be inactive
    }
  } catch (err) {
    showError(err.message)
  }
}

async function performLogin(email, password) {
  clearBanners()
  const serverUrl = normalizeUrl(els.serverUrl.value)
  state.serverUrl = serverUrl
  els.loginSubmit.disabled = true
  try {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email, password },
      auth: false,
    })
    await saveSession({
      serverUrl,
      token: data.token,
      refreshToken: data.refreshToken,
      user: data.user,
    })
    renderView()
    showStatus(`Signed in as ${data.user.name || data.user.email}`)
    await loadTickets()
  } catch (err) {
    showError(err.message)
  } finally {
    els.loginSubmit.disabled = false
  }
}

els.loginForm.addEventListener('submit', async (event) => {
  event.preventDefault()
  await performLogin(els.loginEmail.value.trim(), els.loginPassword.value)
})

els.demoAliceBtn.addEventListener('click', async () => {
  els.loginEmail.value = 'alice@example.com'
  els.loginPassword.value = 'password123'
  await performLogin('alice@example.com', 'password123')
})

els.demoDanaBtn.addEventListener('click', async () => {
  els.loginEmail.value = 'dev@supportdesk.local'
  els.loginPassword.value = 'password123'
  await performLogin('dev@supportdesk.local', 'password123')
})

els.logoutBtn.addEventListener('click', async () => {
  clearBanners()
  await clearSession()
})

els.openWebBtn.addEventListener('click', async () => {
  await chrome.tabs.create({ url: state.serverUrl })
})

els.tabReport.addEventListener('click', () => selectTab('report'))
els.tabTickets.addEventListener('click', async () => {
  selectTab('tickets')
  await loadTickets()
})

els.attachTabBtn.addEventListener('click', async () => {
  clearBanners()
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    if (!tab?.url) {
      showError('No active webpage URL found to attach.')
      return
    }
    if (!els.ticketSubject.value.trim() && tab.title) {
      els.ticketSubject.value = `Issue on: ${tab.title.slice(0, 150)}`
    }
    const pageContext = `Page: ${tab.title || 'Untitled'}\nURL: ${tab.url}`
    const current = els.ticketDescription.value.trim()
    els.ticketDescription.value = current ? `${current}\n\n${pageContext}` : pageContext
    showStatus('Attached current page link.')
  } catch (err) {
    showError(err.message || 'Could not read the active tab.')
  }
})

els.captureBtn.addEventListener('click', async () => {
  clearBanners()
  try {
    const dataUrl = await chrome.tabs.captureVisibleTab(null, { format: 'jpeg', quality: 85 })
    state.capturedScreenshot = {
      filename: `screenshot-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.jpg`,
      mimeType: 'image/jpeg',
      dataBase64: dataUrl,
    }
    els.screenshotPreview.src = dataUrl
    els.screenshotWrap.hidden = false
    showStatus('Screenshot captured — it will be attached when you submit.')
  } catch (err) {
    showError('Could not capture this tab. Switch to a regular web page and try again.')
  }
})

els.clearScreenshotBtn.addEventListener('click', () => {
  state.capturedScreenshot = null
  els.screenshotPreview.removeAttribute('src')
  els.screenshotWrap.hidden = true
})

els.ticketForm.addEventListener('submit', async (event) => {
  event.preventDefault()
  clearBanners()
  els.createTicketBtn.disabled = true
  try {
    const ticket = await apiRequest('/api/tickets', {
      method: 'POST',
      body: {
        subject: els.ticketSubject.value.trim(),
        description: els.ticketDescription.value,
        priority: els.ticketPriority.value,
      },
    })

    if (state.capturedScreenshot) {
      await apiRequest(`/api/tickets/${ticket.id}/attachments`, {
        method: 'POST',
        body: state.capturedScreenshot,
      })
    }

    els.ticketForm.reset()
    state.capturedScreenshot = null
    els.screenshotPreview.removeAttribute('src')
    els.screenshotWrap.hidden = true

    const label = ticket.ticket_number ? `#${ticket.ticket_number}` : 'Ticket'
    showStatus(`${label} submitted!`)
    await loadTickets()
    selectTab('tickets')
  } catch (err) {
    showError(err.message)
  } finally {
    els.createTicketBtn.disabled = false
  }
})

els.ticketSearch.addEventListener('input', renderTickets)
els.refreshTicketsBtn.addEventListener('click', loadTickets)

async function init() {
  const stored = await chrome.storage.local.get(['serverUrl', 'token', 'refreshToken', 'user'])
  state.serverUrl = normalizeUrl(stored.serverUrl)
  state.token = stored.token || null
  state.refreshToken = stored.refreshToken || null
  state.user = stored.user || null
  els.serverUrl.value = state.serverUrl

  renderView()
  if (state.token && state.user) {
    await loadTickets()
  }
}

init()
