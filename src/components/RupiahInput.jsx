// Input nominal rupiah: menampilkan pemisah ribuan, mengembalikan angka murni.
export default function RupiahInput({ id, value, onChange, placeholder = '0', className = '', ...rest }) {
  const numeric = Number(value) || 0
  const display = value === '' || value === null || value === undefined
    ? ''
    : new Intl.NumberFormat('id-ID').format(numeric)

  return (
    <input
      id={id}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      className={className}
      placeholder={placeholder}
      value={display}
      onChange={(event) => {
        const digits = event.target.value.replace(/[^\d]/g, '')
        onChange(digits ? Number(digits) : 0)
      }}
      {...rest}
    />
  )
}
