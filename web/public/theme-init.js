// Apply any stored color-scheme override before first paint to prevent FOUC.
// Loaded synchronously as an external script so strict CSP (no unsafe-inline) stays intact.
(() => {
  try {
    const stored = localStorage.getItem('supportdesk.color-scheme')
    const meta = document.querySelector('meta[name="color-scheme"]')
    if (meta && (stored === 'light' || stored === 'dark')) {
      meta.content = stored
    }
  } catch {
    // Storage may be unavailable in restricted contexts; fall back to system preference.
  }
})()
