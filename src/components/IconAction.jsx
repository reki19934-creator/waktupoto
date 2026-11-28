import { Link } from 'react-router-dom'
import Icon from './Icon.jsx'

// Tombol aksi tabel berupa ikon saja. Nama tetap ada di aria-label/title
// untuk pembaca layar dan tooltip, tetapi tidak ditampilkan sebagai teks.
export default function IconAction({
  icon,
  label,
  onClick,
  to,
  target,
  variant = '',
  className = '',
}) {
  const classes = ['icon-action', variant && `icon-action--${variant}`, className]
    .filter(Boolean)
    .join(' ')
  const glyph = <Icon name={icon} size={16} />

  if (to) {
    return (
      <Link
        className={classes}
        to={to}
        target={target}
        rel={target === '_blank' ? 'noopener noreferrer' : undefined}
        aria-label={label}
        title={label}
      >
        {glyph}
      </Link>
    )
  }

  return (
    <button
      type="button"
      className={classes}
      onClick={onClick}
      aria-label={label}
      title={label}
    >
      {glyph}
    </button>
  )
}
