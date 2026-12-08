// Toolbar filter ringkas: pencarian, rentang tanggal, dan filter halaman
// digabung dalam satu baris agar tidak memakan tinggi halaman dashboard.
export default function FilterToolbar({ label = 'Filter halaman', className = '', children }) {
  return (
    <div className={`filter-toolbar ${className}`.trim()} role="group" aria-label={label}>
      {children}
    </div>
  )
}
