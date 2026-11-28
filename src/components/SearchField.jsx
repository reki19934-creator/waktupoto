import Icon from './Icon.jsx'

// Kolom pencarian yang dipakai semua tabel dashboard.
export default function SearchField({ id, label, value, onChange, placeholder }) {
  return (
    <p className="field filter-bar__search">
      <label htmlFor={id}>{label}</label>
      <span className="search-input">
        <Icon name="search" size={15} />
        <input
          id={id}
          name="search"
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
        />
      </span>
    </p>
  )
}
