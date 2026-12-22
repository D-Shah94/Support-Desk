import { API_BASE } from '../config.js'

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

function messageFrom(body, status) {
  if (typeof body?.error === 'string') return body.error
  if (typeof body?.error?.message === 'string') return body.error.message
  return `Request failed (${status})`
}

async function apiFetch(path, { method = 'GET', body, token } = {}) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let res
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(
      0,
      'Unable to reach Support Desk right now. Check your internet connection and try again.',
    )
  }

  const text = await res.text()
  let data = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      throw new ApiError(res.status, `Received an unparseable response (${res.status})`)
    }
  }

  if (!res.ok) {
    throw new ApiError(res.status, messageFrom(data, res.status))
  }
  return data
}

export function login(email, password) {
  return apiFetch('/api/auth/login', { method: 'POST', body: { email, password } })
}

export function register(email, name, password) {
  return apiFetch('/api/auth/register', { method: 'POST', body: { email, name, password } })
}

export function refreshAuthToken(refreshToken) {
  return apiFetch('/api/auth/refresh', { method: 'POST', body: { refreshToken } })
}

export function fetchCurrentUser(token) {
  return apiFetch('/api/auth/me', { token })
}

export function fetchTickets(token) {
  return apiFetch('/api/tickets', { token })
}

export function fetchTicket(id, token) {
  return apiFetch(`/api/tickets/${id}`, { token })
}

export function fetchTicketCount(token) {
  return apiFetch('/api/tickets/count', { token })
}

export function createTicket(payload, token) {
  return apiFetch('/api/tickets', { method: 'POST', body: payload, token })
}

export function updateTicket(id, patch, token) {
  return apiFetch(`/api/tickets/${id}`, { method: 'PATCH', body: patch, token })
}
