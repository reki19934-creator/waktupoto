// Baris filter bersama. `variant="single"` memberi satu kolom penuh (pola pencarian),
// `variant="tabs"` dipakai untuk tab, dan `role` diteruskan bila diminta (a11y).
export default function FilterBar({ variant, label, role, children, className = '' }) {
  const variantClass = variant ? ` filter-bar--${variant}` : ''
  return (
    <div className={`filter-bar${variantClass} ${className}`.trim()} role={role} aria-label={label}>
      {children}
    </div>
  )
}
