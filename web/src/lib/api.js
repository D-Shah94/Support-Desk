import { API_BASE } from '../config.js'
import { getToken, clearSession } from './auth.js'

async function apiFetch(path, label) {
  const token = getToken()
  const headers = token ? { Authorization: `Bearer ${token}` } : {}

  const res = await fetch(`${API_BASE}${path}`, { headers })
  if (!res.ok) {
    if (res.status === 401) clearSession()
    const error = new Error(`${label}: ${res.status}`)
    error.status = res.status
    throw error
  }
  return res.json()
}

export async function login(email, password) {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  if (!res.ok) {
    const error = new Error('Invalid email or password')
    error.status = res.status
    throw error
  }
  return res.json()
}

export function fetchTickets() {
  return apiFetch('/api/tickets', 'Failed to fetch tickets')
}

export function fetchTicketById(id) {
  return apiFetch(`/api/tickets/${id}`, `Failed to fetch ticket ${id}`)
}

export function fetchOpenTicketCount() {
  return apiFetch('/api/tickets/count', 'Failed to fetch open ticket count')
}
