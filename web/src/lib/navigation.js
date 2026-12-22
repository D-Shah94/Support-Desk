export function parseTicketPath(pathname = '/') {
  if (pathname === '/tickets/new') {
    return { mode: 'create', ticketId: null }
  }
  const match = /^\/tickets\/([^/]+)$/.exec(pathname)
  if (match && match[1]) {
    return { mode: 'detail', ticketId: decodeURIComponent(match[1]) }
  }
  return { mode: 'list', ticketId: null }
}

export function pathForView(mode, ticketId = null) {
  if (mode === 'create') return '/tickets/new'
  if (mode === 'detail' && ticketId != null) {
    return `/tickets/${encodeURIComponent(ticketId)}`
  }
  return '/'
}

export function pushTicketPath(mode, ticketId = null) {
  if (typeof window === 'undefined' || !window.history?.pushState) return
  const nextPath = pathForView(mode, ticketId)
  if (window.location.pathname !== nextPath) {
    window.history.pushState({ mode, ticketId }, '', nextPath)
  }
}

export function replaceTicketPath(mode, ticketId = null) {
  if (typeof window === 'undefined' || !window.history?.replaceState) return
  const nextPath = pathForView(mode, ticketId)
  if (window.location.pathname !== nextPath) {
    window.history.replaceState({ mode, ticketId }, '', nextPath)
  }
}
