import { useRef, useState } from 'react'
import Icon from './Icon.jsx'
import { fileToImageDataUrl } from '../utils/imageUpload.js'

// Input gambar berbasis tombol + pratinjau. Menggantikan kolom URL gambar:
// berkas diperkecil lalu disimpan sebagai data URL di state/form.
export default function ImageUpload({
  id,
  label,
  value = '',
  onChange,
  values,
  onValuesChange,
  multiple = false,
  full = false,
  hint = 'JPG, PNG, atau WebP. Otomatis diperkecil ke WebP ±300 KB. Maksimal 12 MB.',
}) {
  const inputRef = useRef(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const selected = multiple ? (Array.isArray(values) ? values : []) : value ? [value] : []

  async function handleFiles(event) {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (!files.length) return

    setBusy(true)
    setError('')
    try {
      const results = await Promise.all(files.map((file) => fileToImageDataUrl(file)))
      const images = results.map((result) => result.dataUrl)
      if (multiple) {
        onValuesChange?.([...selected, ...images])
      } else {
        onChange?.(images[0])
      }
    } catch (cause) {
      setError(cause?.message || 'Gambar gagal diunggah.')
    } finally {
      setBusy(false)
    }
  }

  function removeAt(index) {
    if (multiple) {
      onValuesChange?.(selected.filter((_, position) => position !== index))
    } else {
      onChange?.('')
    }
  }

  return (
    <div className={`image-upload${full ? ' image-upload--full' : ''}`}>
      <span className="field__label" id={`${id}-label`}>
        {label}
      </span>
      <input
        ref={inputRef}
        className="image-upload__input"
        id={id}
        type="file"
        accept="image/*"
        multiple={multiple}
        onChange={handleFiles}
        aria-labelledby={`${id}-label`}
      />
      <div className="image-upload__controls">
        <button
          type="button"
          className="btn btn--sm btn--ghost"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
        >
          <Icon name="image" size={14} />
          {multiple ? 'Tambah gambar' : selected.length ? 'Ganti gambar' : 'Pilih gambar'}
        </button>
        <span className="field__hint">{busy ? 'Memproses gambar…' : hint}</span>
      </div>

      {selected.length > 0 ? (
        <div className="image-upload__previews">
          {selected.map((src, index) => (
            <figure className="image-upload__preview" key={`${index}-${src.slice(-24)}`}>
              <img src={src} alt={`${label} ${index + 1}`} loading="lazy" />
              <button
                type="button"
                className="image-upload__remove"
                onClick={() => removeAt(index)}
                aria-label={`Hapus gambar ${index + 1}`}
                title={`Hapus gambar ${index + 1}`}
              >
                <Icon name="close" size={13} />
              </button>
            </figure>
          ))}
        </div>
      ) : (
        <p className="repeat__note">Belum ada gambar yang dipilih.</p>
      )}

      {error && (
        <span className="field__error" role="alert">
          {error}
        </span>
      )}
    </div>
  )
}
