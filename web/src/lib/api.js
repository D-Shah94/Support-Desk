import { API_BASE } from '../config.js'

export async function fetchTickets() {
  const res = await fetch(`${API_BASE}/api/tickets`)
  if (!res.ok) {
    const error = new Error(`Failed to fetch tickets: ${res.status}`)
    error.status = res.status
    throw error
  }
  return res.json()
}

export async function fetchTicketById(id) {
  const res = await fetch(`${API_BASE}/api/tickets/${id}`)
  if (!res.ok) {
    const error = new Error(`Failed to fetch ticket ${id}: ${res.status}`)
    error.status = res.status
    throw error
  }
  return res.json()
}

export async function fetchOpenTicketCount() {
  const res = await fetch(`${API_BASE}/api/tickets/count`)
  if (!res.ok) {
    const error = new Error(`Failed to fetch open ticket count: ${res.status}`)
    error.status = res.status
    throw error
  }
  return res.json()
}
