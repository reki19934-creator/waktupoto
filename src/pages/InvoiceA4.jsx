import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useStore } from '../context/StoreContext.jsx'
import { ADMIN_WA_DISPLAY, BRAND_TAGLINE, BUSINESS_NAME, waLink } from '../data/brand.js'
import { formatPrice } from '../data/products.js'
import {
  buildTemplateContext,
  defaultTemplate,
  renderTemplate,
} from '../data/templates.js'
import usePageTitle from '../hooks/usePageTitle.js'
import EmptyState from '../components/EmptyState.jsx'
import { copyText } from '../utils/clipboard.js'

export default function InvoiceA4() {
  const { id } = useParams()
  const { orders, settings, templates } = useStore()
  const [copied, setCopied] = useState(false)
  const order = orders.find((item) => item.id === id)

  usePageTitle(order ? `Invoice ${order.id}` : 'Invoice')

  if (!order) {
    return (
      <div className="page">
        <EmptyState
          title="Pesanan tidak ditemukan."
          description="Pesanan mungkin sudah dihapus dari dashboard."
          action={
            <Link className="btn btn--sm" to="/dashboard/orders">
              Kembali ke pesanan
            </Link>
          }
        />
      </div>
    )
  }

  const context = buildTemplateContext(order, settings)
  const noteTemplate = order.noteTemplateId
    ? templates.find((template) => template.id === order.noteTemplateId)
    : null
  const noteBody = order.note
    ? order.note
    : renderTemplate(
        (noteTemplate ?? defaultTemplate(templates, 'invoice'))?.body,
        context,
      )
  const waTemplate = order.waTemplateId
    ? templates.find((template) => template.id === order.waTemplateId)
    : defaultTemplate(templates, 'whatsapp')
  const waText = renderTemplate(waTemplate?.body, context)

  const totals = order.totals ?? {}
  const subtotal = Number(totals.subtotal ?? order.total) || 0
  const dp = Number(totals.dp ?? Math.round(subtotal * 0.3 * 100) / 100) || 0
  const remaining = Number(totals.remaining ?? subtotal - dp) || 0
  const activeAddOns = (order.addOns ?? []).filter((addOn) => (addOn.qty ?? 0) > 0)
  // Item hasil checkout sudah memuat deskripsi add on; jangan tampilkan dua kali di invoice.
  const addOnLabels = activeAddOns.map((addOn) => addOn.label)
  const packageItems = (order.items ?? []).filter(
    (item) => !addOnLabels.some((label) => item.startsWith(`${label} ×`)),
  )
  const addOnSubtotal = activeAddOns.reduce(
    (sum, addOn) => sum + (addOn.lineTotal ?? addOn.price * addOn.qty),
    0,
  )
  const packageSubtotal = subtotal - addOnSubtotal
  const bank = settings.bank ?? {}

  async function handleCopy() {
    try {
      setCopied(await copyText(waText))
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="page invoice-page">
      <div className="invoice-toolbar">
        <Link className="btn btn--ghost btn--sm" to="/dashboard/orders">
          ← Kembali ke pesanan
        </Link>
        <div className="row-actions">
          <button type="button" className="btn btn--ghost btn--sm" onClick={handleCopy}>
            Salin pesan WhatsApp
          </button>
          <a className="btn btn--sm" href={waLink(waText)} target="_blank" rel="noreferrer">
            Kirim via WhatsApp
          </a>
          <button type="button" className="btn" onClick={() => window.print()}>
            Cetak / Simpan PDF
          </button>
        </div>
        {copied && (
          <span className="saved-flag" role="status" aria-live="polite">
            Pesan tersalin
          </span>
        )}
      </div>

      <article className="invoice-sheet" aria-label={`Invoice ${order.id}`}>
        <header className="invoice-sheet__head">
          <div>
            <p className="invoice-sheet__brand">{BUSINESS_NAME}</p>
            <p className="invoice-sheet__tagline">{BRAND_TAGLINE}</p>
          </div>
          <div className="invoice-sheet__title">
            <h1>INVOICE</h1>
            <p>{order.id}</p>
          </div>
        </header>

        <dl className="invoice-sheet__meta">
          <div>
            <dt>Tanggal pesanan</dt>
            <dd>{order.date || '—'}</dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd>{order.status || '—'}</dd>
          </div>
          <div>
            <dt>Dibuat oleh</dt>
            <dd>{BUSINESS_NAME}</dd>
          </div>
          <div>
            <dt>Kontak</dt>
            <dd>{ADMIN_WA_DISPLAY}</dd>
          </div>
        </dl>

        <section className="invoice-sheet__block" aria-labelledby="invoice-customer-title">
          <h2 id="invoice-customer-title">Ditagihkan kepada</h2>
          <address>
            <strong>{order.customer?.name || 'Pelanggan'}</strong>
            {order.customer?.address && <span>{order.customer.address}</span>}
            {order.customer?.city && <span>{order.customer.city}</span>}
            {order.customer?.phone && <span>{order.customer.phone}</span>}
            {order.customer?.email && <span>{order.customer.email}</span>}
          </address>
        </section>

        <section className="invoice-sheet__block" aria-labelledby="invoice-items-title">
          <h2 id="invoice-items-title">Rincian pesanan</h2>
          <div
            className="invoice-sheet__table-wrap"
            role="region"
            aria-label="Rincian pesanan"
            tabIndex={0}
          >
            <table className="invoice-sheet__table">
              <thead>
                <tr>
                  <th scope="col">No</th>
                  <th scope="col">Keterangan</th>
                  <th scope="col">Jumlah</th>
                  <th scope="col">Harga</th>
                </tr>
              </thead>
              <tbody>
                {packageItems.map((item, index) => (
                  <tr key={`${item}-${index}`}>
                    <td data-label="No">{String(index + 1).padStart(2, '0')}</td>
                    <td data-label="Keterangan">{item}</td>
                    <td data-label="Jumlah">1</td>
                    <td data-label="Harga">
                      {index === 0 ? formatPrice(packageSubtotal) : '—'}
                    </td>
                  </tr>
                ))}
                {activeAddOns.map((addOn) => (
                  <tr key={`addon-${addOn.id}`}>
                    <td data-label="No">
                      {String((order.items?.length ?? 0) + 1).padStart(2, '0')}
                    </td>
                    <td data-label="Keterangan">{addOn.label}</td>
                    <td data-label="Jumlah">{addOn.qty}</td>
                    <td data-label="Harga">
                      {formatPrice(addOn.lineTotal ?? addOn.price * addOn.qty)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="invoice-sheet__totals" aria-label="Ringkasan pembayaran">
          <div>
            <span>Subtotal</span>
            <strong>{formatPrice(subtotal)}</strong>
          </div>
          <div>
            <span>Down payment 30%</span>
            <strong>{formatPrice(dp)}</strong>
          </div>
          <div className="invoice-sheet__grand">
            <span>Pelunasan H-3</span>
            <strong>{formatPrice(remaining)}</strong>
          </div>
        </section>

        <section className="invoice-sheet__block" aria-labelledby="invoice-pay-title">
          <h2 id="invoice-pay-title">Tujuan transfer</h2>
          <p>
            {bank.bankName || 'Bank'} · {bank.accountNumber || '—'} a.n.{' '}
            {bank.accountHolder || BUSINESS_NAME}
          </p>
        </section>

        {noteBody && (
          <section className="invoice-sheet__block" aria-labelledby="invoice-note-title">
            <h2 id="invoice-note-title">Catatan</h2>
            <p>{noteBody}</p>
          </section>
        )}

        {order.statusLog?.length > 0 && (
          <section className="invoice-sheet__block" aria-labelledby="invoice-log-title">
            <h2 id="invoice-log-title">Riwayat status</h2>
            <ul className="invoice-sheet__log">
              {order.statusLog.map((entry, index) => (
                <li key={`${entry.at}-${index}`}>
                  {entry.status} · {new Date(entry.at).toLocaleDateString('id-ID')} · {entry.by}
                  {entry.reason ? ` · ${entry.reason}` : ''}
                </li>
              ))}
            </ul>
          </section>
        )}

        <footer className="invoice-sheet__foot">
          <div>
            <p>Hormat kami,</p>
            <strong>{BUSINESS_NAME}</strong>
          </div>
          <p>Terima kasih telah mempercayakan acara Anda kepada kami.</p>
        </footer>
      </article>
    </div>
  )
}
