import EmptyState from './EmptyState.jsx'

// Tabel dashboard memakai satu struktur: caption tersembunyi, header melekat,
// dan label data yang dipakai saat tabel berubah menjadi kartu di layar sempit.
// Kolom: { key, label, render?(row), rowHeader? }.
export default function DataTable({
  label,
  columns,
  rows,
  total,
  emptyTitle = 'Belum ada data.',
  emptyDescription,
  emptyAction,
}) {
  if (rows.length === 0) {
    return (
      <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />
    )
  }

  return (
    <>
      {typeof total === 'number' && (
        <p className="table-meta">
          Menampilkan <strong>{rows.length}</strong> dari <strong>{total}</strong>{' '}
          {label.toLowerCase()}
        </p>
      )}
      <div className="table-wrap">
        <table className="table">
          <caption className="visually-hidden">{label}</caption>
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column.key} scope="col">
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.id ?? index}>
                {columns.map((column) => {
                  const content = column.render
                    ? column.render(row)
                    : (row[column.key] ?? '—')
                  return column.rowHeader ? (
                    <th key={column.key} scope="row" data-label={column.label}>
                      {content}
                    </th>
                  ) : (
                    <td key={column.key} data-label={column.label}>
                      {content}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
