// Pembantu filter tanggal dan filter pilihan untuk halaman dashboard.
export function todayISO() {
  return new Date().toISOString().slice(0, 10)
}

export function dateOf(item, fallback = todayISO()) {
  if (!item) return fallback
  return item.date || item.updatedAt || item.createdAt || fallback
}

export function inDateRange(value, { from, to }) {
  if (!from && !to) return true
  const day = String(value || '').slice(0, 10)
  if (!day) return false
  if (from && day < from) return false
  if (to && day > to) return false
  return true
}

export function shiftISO(days) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date.toISOString().slice(0, 10)
}

export function monthStartISO() {
  return `${todayISO().slice(0, 7)}-01`
}
