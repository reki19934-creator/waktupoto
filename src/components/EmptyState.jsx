// Satu pola untuk kondisi tanpa data: judul singkat, petunjuk opsional, dan aksi opsional.
export default function EmptyState({ title, description, action }) {
  return (
    <div className="empty-state" role="status">
      <p className="empty-state__title">{title}</p>
      {description && <p className="empty-state__desc">{description}</p>}
      {action && <div className="empty-state__action">{action}</div>}
    </div>
  )
}
