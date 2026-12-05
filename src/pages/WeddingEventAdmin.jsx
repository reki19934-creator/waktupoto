import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Field from '../components/Field.jsx'
import ImageUpload from '../components/ImageUpload.jsx'
import PageHead from '../components/PageHead.jsx'
import { ADMIN_WA_DISPLAY, waLink } from '../data/brand.js'
import { prepareAssets } from '../lib/assets.js'
import { supabase } from '../lib/supabaseClient.js'
import usePageTitle from '../hooks/usePageTitle.js'
import { copyText } from '../utils/clipboard.js'

const COVER_IMAGE = '/Desain%20tanpa%20judul.png'

function emptyLink() {
  return { id: crypto.randomUUID(), title: '', url: '', image: '' }
}

function emptyForm() {
  return {
    bride_name: '',
    groom_name: '',
    drive_links: [emptyLink()],
    is_published: true,
  }
}

function slugifyPair(groom, bride) {
  return `${groom}-${bride}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function isGoogleDriveUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && ['drive.google.com', 'docs.google.com'].includes(url.hostname)
  } catch {
    return false
  }
}

export default function WeddingEventAdmin() {
  const [events, setEvents] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')
  const [copiedId, setCopiedId] = useState(null)
  const slug = slugifyPair(form.groom_name, form.bride_name)

  usePageTitle('Link Acara Pengantin')

  useEffect(() => {
    let active = true

    async function loadEvents() {
      const { data, error: loadError } = await supabase
        .from('wedding_event_pages')
        .select('*')
        .order('created_at', { ascending: false })

      if (!active) return
      if (loadError) setError('Data acara belum tersedia. Pastikan migration Link Acara sudah diterapkan.')
      else setEvents(data ?? [])
      setLoading(false)
    }

    loadEvents()
    return () => {
      active = false
    }
  }, [])

  function updateForm(event) {
    const { name, value, type, checked } = event.target
    setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }))
  }

  function updateDriveLink(index, key, value) {
    setForm((current) => ({
      ...current,
      drive_links: current.drive_links.map((link, linkIndex) =>
        linkIndex === index ? { ...link, [key]: value } : link,
      ),
    }))
  }

  function resetForm() {
    setEditingId(null)
    setForm(emptyForm())
    setError('')
  }

  async function handleCopyLink(eventPage) {
    const publicUrl = `${window.location.origin}/acara/${eventPage.slug}`
    try {
      const copied = await copyText(publicUrl)
      if (!copied) throw new Error('Link gagal disalin.')
      setCopiedId(eventPage.id)
      setFeedback('Link publik berhasil disalin.')
      setError('')
    } catch (copyError) {
      setError(copyError.message || 'Link gagal disalin.')
    }
  }

  function startEdit(eventPage) {
    setEditingId(eventPage.id)
    setForm({
      bride_name: eventPage.bride_name,
      groom_name: eventPage.groom_name,
      drive_links: eventPage.drive_links?.length
        ? eventPage.drive_links.map((link) => ({ ...link, id: link.id ?? crypto.randomUUID() }))
        : [emptyLink()],
      is_published: eventPage.is_published,
    })
    setError('')
    setFeedback('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setFeedback('')

    const driveLinks = form.drive_links.map((link) => ({
      id: link.id,
      title: link.title.trim(),
      url: link.url.trim(),
      image: link.image ?? '',
    }))

    try {
      if (!slug) throw new Error('Nama pengantin harus menghasilkan URL yang valid.')
      if (driveLinks.some((link) => !link.title || !link.url)) {
        throw new Error('Lengkapi nama dan URL untuk setiap link Drive.')
      }
      if (driveLinks.some((link) => !isGoogleDriveUrl(link.url))) {
        throw new Error('Gunakan link HTTPS dari drive.google.com atau docs.google.com.')
      }
      const preparedDriveLinks = await prepareAssets(driveLinks, 'wedding-events')
      if (preparedDriveLinks.some((link) => link.image.startsWith('data:'))) {
        throw new Error('Foto gagal diunggah. Periksa koneksi dan coba lagi.')
      }

      const payload = {
        ...(editingId ? { id: editingId } : {}),
        slug,
        bride_name: form.bride_name.trim(),
        groom_name: form.groom_name.trim(),
        cover_image: COVER_IMAGE,
        drive_links: preparedDriveLinks,
        is_published: form.is_published,
        updated_at: new Date().toISOString(),
      }
      const { data, error: saveError } = await supabase
        .from('wedding_event_pages')
        .upsert(payload)
        .select('*')
        .single()

      if (saveError) {
        if (saveError.code === '23505') throw new Error('Nama pasangan ini sudah memiliki URL publik.')
        throw saveError
      }

      setEvents((current) => [data, ...current.filter((item) => item.id !== data.id)])
      setFeedback(editingId ? 'Halaman acara berhasil diperbarui.' : 'Halaman acara berhasil dibuat.')
      resetForm()
    } catch (saveError) {
      setError(saveError.message || 'Halaman acara gagal disimpan. Periksa koneksi dan izin admin.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(eventPage) {
    if (!window.confirm(`Hapus halaman acara ${eventPage.groom_name} & ${eventPage.bride_name}?`)) return
    setError('')
    setFeedback('')
    const { data, error: deleteError } = await supabase
      .from('wedding_event_pages')
      .delete()
      .eq('id', eventPage.id)
      .select('id')
      .maybeSingle()

    if (deleteError || !data) {
      setError(deleteError?.message || 'Halaman acara tidak ditemukan atau tidak dapat dihapus.')
      return
    }

    setEvents((current) => current.filter((item) => item.id !== eventPage.id))
    if (editingId === eventPage.id) resetForm()
    setFeedback('Halaman acara berhasil dihapus.')
  }

  return (
    <div className="page wedding-event-admin">
      <PageHead
        eyebrow="Kelola konten"
        title="Link Acara Pengantin"
        subtitle="Buat halaman publik berisi nama pasangan dan tautan foto atau video dari Google Drive."
      />

      <section className="panel" aria-labelledby="wedding-event-form-title">
        <div className="panel__head">
          <div>
            <h2 className="panel__title" id="wedding-event-form-title">
              {editingId ? 'Edit halaman acara' : 'Tambah halaman acara'}
            </h2>
            <p className="panel__note">Cover menggunakan desain Waktu Foto.</p>
          </div>
        </div>
        <div className="wedding-event-admin__cover">
          <img src={COVER_IMAGE} alt="Pratinjau cover halaman acara" />
          <span>Cover publik</span>
        </div>
        <form className="wedding-event-admin__form" onSubmit={handleSubmit}>
          <div className="field-grid">
            <Field label="Nama pengantin pria" htmlFor="event-groom-name">
              <input
                id="event-groom-name"
                name="groom_name"
                value={form.groom_name}
                onChange={updateForm}
                maxLength={80}
                required
              />
            </Field>
            <Field label="Nama pengantin wanita" htmlFor="event-bride-name">
              <input
                id="event-bride-name"
                name="bride_name"
                value={form.bride_name}
                onChange={updateForm}
                maxLength={80}
                required
              />
            </Field>
          </div>

          <div className="wedding-event-admin__public-url">
            <span>Link publik</span>
            <code>{slug ? `${window.location.origin}/acara/${slug}` : `${window.location.origin}/acara/nama-pasangan`}</code>
          </div>

          <fieldset className="wedding-event-admin__links">
            <legend>Link Google Drive</legend>
            {form.drive_links.map((link, index) => (
              <div className="wedding-event-admin__drive-row" key={link.id}>
                <div className="wedding-event-admin__drive-fields">
                  <Field label={`Nama link ${index + 1}`} htmlFor={`event-link-title-${link.id}`}>
                    <input
                      id={`event-link-title-${link.id}`}
                      value={link.title}
                      onChange={(event) => updateDriveLink(index, 'title', event.target.value)}
                      placeholder="Album foto"
                      maxLength={80}
                      required
                    />
                  </Field>
                  <Field label="URL Google Drive" htmlFor={`event-link-url-${link.id}`}>
                    <input
                      id={`event-link-url-${link.id}`}
                      type="url"
                      inputMode="url"
                      value={link.url}
                      onChange={(event) => updateDriveLink(index, 'url', event.target.value)}
                      placeholder="https://drive.google.com/..."
                      required
                    />
                  </Field>
                </div>
                <div className="wedding-event-admin__drive-photo-row">
                  <ImageUpload
                    id={`event-link-image-${link.id}`}
                    label={`Foto kartu ${index + 1}`}
                    value={link.image ?? ''}
                    onChange={(image) => updateDriveLink(index, 'image', image)}
                    hint="JPG, PNG, atau WebP. Otomatis diperkecil sebelum diunggah."
                  />
                  <button
                    className="btn btn--sm btn--ghost"
                    type="button"
                    aria-label={`Hapus link ${index + 1}`}
                    onClick={() => setForm((current) => ({
                      ...current,
                      drive_links: current.drive_links.length === 1
                        ? [emptyLink()]
                        : current.drive_links.filter((_, linkIndex) => linkIndex !== index),
                    }))}
                  >
                    Hapus link
                  </button>
                </div>
              </div>
            ))}
            <button
              className="btn btn--sm btn--ghost"
              type="button"
              onClick={() => setForm((current) => ({
                ...current,
                drive_links: [...current.drive_links, emptyLink()],
              }))}
            >
              Tambah link Drive
            </button>
          </fieldset>

          <label className="checkbox-label wedding-event-admin__publish">
            <input
              name="is_published"
              type="checkbox"
              checked={form.is_published}
              onChange={updateForm}
            />
            Publikasikan halaman
          </label>

          {error && <p className="field__error" role="alert">{error}</p>}
          {feedback && <p className="saved-flag" role="status">{feedback}</p>}
          <div className="panel__actions">
            <button className="btn" type="submit" disabled={saving}>
              {saving ? 'Menyimpan…' : editingId ? 'Simpan perubahan' : 'Buat halaman publik'}
            </button>
            {editingId && (
              <button className="btn btn--ghost" type="button" onClick={resetForm}>
                Batal
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="panel" aria-labelledby="wedding-event-list-title">
        <div className="panel__head">
          <div>
            <h2 className="panel__title" id="wedding-event-list-title">Halaman acara</h2>
            <p className="panel__note">{events.length} halaman tersimpan.</p>
          </div>
        </div>
        {loading ? (
          <p className="panel__note" role="status">Memuat halaman acara…</p>
        ) : events.length ? (
          <ul className="wedding-event-admin__list">
            {events.map((eventPage) => (
              <li className="wedding-event-admin__item" key={eventPage.id}>
                <div className="wedding-event-admin__info">
                  <div className="wedding-event-admin__title-row">
                    <strong>{eventPage.groom_name} &amp; {eventPage.bride_name}</strong>
                    <span className={`badge ${eventPage.is_published ? 'badge--selesai' : 'badge--pending'}`}>
                      {eventPage.is_published ? 'Publik' : 'Draft'}
                    </span>
                  </div>
                  <Link to={`/acara/${eventPage.slug}`} target="_blank">
                    /acara/{eventPage.slug}
                  </Link>
                  <small>{eventPage.drive_links?.length ?? 0} link Drive</small>
                </div>
                <div className="wedding-event-admin__actions">
                  <button className="btn btn--sm btn--ghost" type="button" onClick={() => handleCopyLink(eventPage)}>
                    {copiedId === eventPage.id ? 'Tersalin' : 'Salin link'}
                  </button>
                  <Link
                    className="btn btn--sm btn--ghost"
                    to={`/acara/${eventPage.slug}/cetak`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Cetak QR 4R
                  </Link>
                  <button className="btn btn--sm btn--ghost" type="button" onClick={() => startEdit(eventPage)}>
                    Edit
                  </button>
                  <button className="btn btn--sm btn--danger" type="button" onClick={() => handleDelete(eventPage)}>
                    Hapus
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="panel__note">Belum ada halaman acara. Isi formulir di atas untuk membuat link publik.</p>
        )}
      </section>
    </div>
  )
}