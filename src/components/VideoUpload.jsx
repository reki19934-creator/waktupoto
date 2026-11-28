import { useRef, useState } from 'react'
import Icon from './Icon.jsx'
import { uploadVideoFile } from '../lib/assets.js'

// Input video hero: berkas MP4 langsung diunggah ke Supabase Storage.
export default function VideoUpload({
  id,
  label = 'Video (opsional)',
  value = '',
  onChange,
  hint = 'MP4, maksimal 20 MB. Diputar otomatis saat slide aktif.',
}) {
  const inputRef = useRef(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleFile(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setBusy(true)
    setError('')
    try {
      onChange?.(await uploadVideoFile(file))
    } catch (cause) {
      setError(cause?.message || 'Video gagal diunggah.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="image-upload">
      <span className="field__label" id={`${id}-label`}>
        {label}
      </span>
      <input
        ref={inputRef}
        className="image-upload__input"
        id={id}
        type="file"
        accept="video/mp4"
        onChange={handleFile}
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
          {value ? 'Ganti video' : 'Pilih video'}
        </button>
        <span className="field__hint">{busy ? 'Mengunggah video…' : hint}</span>
      </div>

      {value ? (
        <figure className="image-upload__preview">
          <video src={value} controls muted playsInline preload="metadata" />
          <button
            type="button"
            className="image-upload__remove"
            onClick={() => onChange?.('')}
            aria-label={`Hapus ${label}`}
            title={`Hapus ${label}`}
          >
            <Icon name="close" size={13} />
          </button>
        </figure>
      ) : (
        <p className="repeat__note">Belum ada video yang dipilih.</p>
      )}

      {error && (
        <span className="field__error" role="alert">
          {error}
        </span>
      )}
    </div>
  )
}
