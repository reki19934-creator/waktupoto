// Kepala halaman seragam: eyebrow, judul, subjudul, dan slot aksi.
// `actions` ditempatkan apa adanya agar pola `.row-actions` yang lama tetap berfungsi.
export default function PageHead({
  eyebrow,
  title,
  subtitle,
  actions,
  children,
  className = '',
  titleAs: Title = 'h1',
  titleClassName = 'page-title',
  titleId,
}) {
  return (
    <header className={`page-head ${className}`.trim()}>
      <div>
        {eyebrow && <p className="pd-eyebrow">{eyebrow}</p>}
        {title && (
          <Title id={titleId} className={titleClassName}>
            {title}
          </Title>
        )}
        {subtitle && <p className="page-sub">{subtitle}</p>}
      </div>
      {actions ?? children}
    </header>
  )
}
