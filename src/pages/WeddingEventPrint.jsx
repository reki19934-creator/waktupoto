import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { toBlob } from 'html-to-image'
import { Link, useParams } from 'react-router-dom'
import { ADMIN_WA_DISPLAY, BUSINESS_NAME, waLink } from '../data/brand.js'
import { supabase } from '../lib/supabaseClient.js'
import usePageTitle from '../hooks/usePageTitle.js'

export default function WeddingEventPrint() {
  const { slug } = useParams()
  const [eventPage, setEventPage] = useState(null)
  const [qrImage, setQrImage] = useState('')
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [downloadError, setDownloadError] = useState('')
  const [downloadMessage, setDownloadMessage] = useState('')
  const sheetRef = useRef(null)
  const publicUrl = `${window.location.origin}/acara/${slug}`

  usePageTitle(eventPage ? `QR ${eventPage.groom_name} & ${eventPage.bride_name}` : 'Cetak QR 4R')

  useEffect(() => {
    let active = true

    async function loadEvent() {
      const { data, error } = await supabase
        .from('wedding_event_pages')
        .select('slug, bride_name, groom_name, is_published')
        .eq('slug', slug)
        .eq('is_published', true)
        .maybeSingle()

      if (!active) return
      setEventPage(data)
      setFailed(Boolean(error) || !data)
      setLoading(false)
    }

    loadEvent()
    return () => {
      active = false
    }
  }, [slug])

  useEffect(() => {
    let active = true
    QRCode.toDataURL(publicUrl, {
      errorCorrectionLevel: 'H',
      margin: 1,
      width: 720,
      color: { dark: '#111213', light: '#FFFFFF' },
    }).then((image) => {
      if (active) setQrImage(image)
    }).catch(() => {
      if (active) setFailed(true)
    })

    return () => {
      active = false
    }
  }, [publicUrl])

  async function handleDownloadPng() {
    if (!sheetRef.current) return
    setDownloading(true)
    setDownloadError('')
    setDownloadMessage('')

    try {
      const blob = await toBlob(sheetRef.current, {
        backgroundColor: '#FFFFFF',
        cacheBust: true,
        skipFonts: true,
        width: 400,
        height: 600,
        pixelRatio: 3,
        style: {
          width: '400px',
          height: '600px',
          aspectRatio: 'auto',
          border: '0',
          borderRadius: '0',
          margin: '0',
        },
      })
      if (!blob) throw new Error('PNG tidak berhasil dibuat.')
      const imageUrl = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = imageUrl
      anchor.download = `qr-${eventPage.slug}-4r.png`
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      window.setTimeout(() => URL.revokeObjectURL(imageUrl), 1000)
      setDownloadMessage('PNG 4R berhasil diunduh.')
    } catch {
      setDownloadError('PNG gagal dibuat. Coba muat ulang halaman lalu unduh kembali.')
    } finally {
      setDownloading(false)
    }
  }

  if (loading) {
    return <section className="event-qr-print__state" role="status">Menyiapkan QR acara…</section>
  }

  if (failed || !eventPage) {
    return (
      <section className="event-qr-print__state" role="alert">
        <h1>Link acara tidak tersedia</h1>
        <Link to="/dashboard/link-acara">Kembali ke dashboard</Link>
      </section>
    )
  }

  if (!qrImage) {
    return <section className="event-qr-print__state" role="status">Menyiapkan QR acara…</section>
  }

  return (
    <section className="event-qr-print">
      <div className="event-qr-print__toolbar">
        <Link className="btn btn--ghost btn--sm" to="/dashboard/link-acara">
          Kembali
        </Link>
        <button className="btn" type="button" onClick={() => window.print()}>
          Cetak 4R
        </button>
        <button className="btn btn--ghost" type="button" onClick={handleDownloadPng} disabled={downloading}>
          {downloading ? 'Membuat PNG…' : 'Unduh PNG 4R'}
        </button>
      </div>
      {downloadError && <p className="event-qr-print__error" role="alert">{downloadError}</p>}
      {downloadMessage && <p className="event-qr-print__success" role="status">{downloadMessage}</p>}
      <article
        ref={sheetRef}
        className="event-qr-print__sheet"
        aria-label={`Kartu QR ${eventPage.groom_name} dan ${eventPage.bride_name}`}
      >
        <header className="event-qr-print__head">
          <p>{BUSINESS_NAME}</p>
          <h1>{eventPage.groom_name} <span>&amp;</span> {eventPage.bride_name}</h1>
          <small>KENANGAN HARI BAHAGIA</small>
        </header>
        <div className="event-qr-print__qr-block">
          <img className="event-qr-print__qr" src={qrImage} alt={`QR untuk melihat foto ${eventPage.groom_name} dan ${eventPage.bride_name}`} />
          <strong>SCAN UNTUK MELIHAT FOTO</strong>
          <span>{publicUrl}</span>
        </div>
        <footer className="event-qr-print__contact">
          <span>@waktufoto</span>
          <a href={waLink()} target="_blank" rel="noreferrer">WhatsApp {ADMIN_WA_DISPLAY}</a>
        </footer>
        <small className="event-qr-print__size">4R · 4 × 6 IN</small>
      </article>
    </section>
  )
}