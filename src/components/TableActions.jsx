// Kumpulan tombol pada kolom aksi tabel, termasuk tombol Detail bersama.
export default function TableActions({ children, className = '' }) {
  return <div className={`table-actions ${className}`.trim()}>{children}</div>
}
