import Field from './Field.jsx'
import { monthStartISO, shiftISO, todayISO } from '../utils/filters.js'

// Filter rentang tanggal bersama, lengkap dengan pilihan cepat dan tombol hapus.
export default function DateRangeFilter({
  idPrefix,
  from = '',
  to = '',
  onChange,
  label = 'Rentang tanggal',
}) {
  const presets = [
    { label: '7 hari terakhir', value: { from: shiftISO(-6), to: todayISO() } },
    { label: '30 hari terakhir', value: { from: shiftISO(-29), to: todayISO() } },
    { label: 'Bulan ini', value: { from: monthStartISO(), to: todayISO() } },
  ]

  function setRange(patch) {
    onChange?.({ from, to, ...patch })
  }

  function isActive(preset) {
    return preset.value.from === from && preset.value.to === to
  }

  return (
    <fieldset className="date-range">
      <legend>{label}</legend>
      <Field id={`${idPrefix}-from`} label="Dari">
        <input
          id={`${idPrefix}-from`}
          type="date"
          value={from}
          max={to || undefined}
          onChange={(event) => setRange({ from: event.target.value })}
        />
      </Field>
      <Field id={`${idPrefix}-to`} label="Sampai">
        <input
          id={`${idPrefix}-to`}
          type="date"
          value={to}
          min={from || undefined}
          onChange={(event) => setRange({ to: event.target.value })}
        />
      </Field>
      <div className="date-range__presets" aria-label="Pilihan cepat">
        {presets.map((preset) => (
          <button
            key={preset.label}
            type="button"
            className={`chip${isActive(preset) ? ' chip--active' : ''}`}
            aria-pressed={isActive(preset)}
            onClick={() => onChange?.(preset.value)}
          >
            {preset.label}
          </button>
        ))}
      </div>
      {(from || to) && (
        <button
          type="button"
          className="link-btn date-range__clear"
          onClick={() => onChange?.({ from: '', to: '' })}
        >
          Hapus filter
        </button>
      )}
    </fieldset>
  )
}
