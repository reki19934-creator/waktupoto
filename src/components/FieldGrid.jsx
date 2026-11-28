// Grid dua kolom untuk field formulir; field dengan `full` mengambil lebar penuh.
export default function FieldGrid({ children, className = '' }) {
  return <div className={`field-grid ${className}`.trim()}>{children}</div>
}
