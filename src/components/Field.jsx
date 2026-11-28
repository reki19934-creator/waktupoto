// Field formulir dengan label eksplisit, petunjuk, dan pesan kesalahan opsional.
// Elemen bawaan `<p>` dipertahankan agar selector `.field > label` yang lama tetap bekerja.
export default function Field({
  as: Tag = 'p',
  id,
  htmlFor,
  label,
  hint,
  error,
  full = false,
  className = '',
  children,
}) {
  const classes = ['field', full ? 'field--full' : '', className].filter(Boolean).join(' ')
  return (
    <Tag className={classes}>
      {label && <label htmlFor={htmlFor ?? id}>{label}</label>}
      {children}
      {hint && <span className="field__label">{hint}</span>}
      {error && (
        <span className="field__error" role="alert">
          {error}
        </span>
      )}
    </Tag>
  )
}
