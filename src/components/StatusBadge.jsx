// Satu tampilan status untuk seluruh dashboard: pesanan, ringkasan, dan detail.
export default function StatusBadge({ status }) {
  const value = status || '—'
  return <span className={`badge badge--${String(value).toLowerCase()}`}>{value}</span>
}
