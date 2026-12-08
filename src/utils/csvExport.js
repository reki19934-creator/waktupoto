/**
 * Export tabular rows to a UTF-8 CSV file (with BOM for Excel compatibility).
 */
export function downloadCsv(filename, headers, rows) {
  const escapeCell = (value) => {
    const text = String(value ?? '').replace(/\r?\n/g, ' ')
    return /[",;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
  }

  const lines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ]
  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
