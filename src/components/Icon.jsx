import { iconHref } from '../assets/icons.js'

// Satu pembungkus sprite SVG. `currentColor` membuat ikon otomatis mengikuti tema.
export default function Icon({ name, size = 16, className = '', title }) {
  return (
    <svg
      className={`icon ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
      aria-hidden={title ? undefined : 'true'}
      role={title ? 'img' : undefined}
    >
      {title && <title>{title}</title>}
      <use href={iconHref(name)} />
    </svg>
  )
}
