import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../context/StoreContext.jsx'
import CheckoutPanel from '../components/CheckoutPanel.jsx'
import PackageCard from '../components/PackageCard.jsx'
import { ADD_ONS, PAYMENT_TERMS, formatPrice } from '../data/products.js'
import { calculateTotals } from '../data/orderTotals.js'
import { BUSINESS_NAME, waLink } from '../data/brand.js'
import useReveal from '../hooks/useReveal.js'
import usePageTitle from '../hooks/usePageTitle.js'
import EmptyState from '../components/EmptyState.jsx'
import ModalShell from '../components/ModalShell.jsx'
import PageHead from '../components/PageHead.jsx'
import { PUBLIC_PATHS } from '../routes/paths.js'

const FILTERS = [
  { slug: 'semua', label: 'Semua', match: () => true },
  { slug: 'photobooth', label: 'Photobooth', match: (p) => p.category === 'Photobooth' },
  { slug: 'hellobooth', label: 'Hellobooth', match: (p) => p.category === 'Hellobooth' },
  { slug: 'videobooth', label: 'Videobooth 360', match: (p) => p.category === 'Videobooth' },
  { slug: 'bundling', label: 'Bundling', match: (p) => p.category === 'Bundling' },
]

export default function Paket() {
  const {
    products,
    cartLines,
    cartCount,
    cartSubtotal,
    addToCart,
    updateQty,
    removeFromCart,
    clearCart,
    placeOrder,
  } = useStore()
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [filter, setFilter] = useState('semua')
  const [added, setAdded] = useState('')
  const [status, setStatus] = useState(null)

  useReveal(filter)
  usePageTitle('Paket')

  const active = FILTERS.find((item) => item.slug === filter) ?? FILTERS[0]
  const visible = products.filter(active.match)

  function handleOrder(product, checkout) {
    addToCart(product.id, { qty: 1 })
    setAdded(`${product.name} ditambahkan ke keranjang.`)
    if (checkout) setCheckoutOpen(true)
  }

  function handleSubmit({ customer, proof, addOns = [] }) {
    const totals = calculateTotals(cartLines, addOns)
    const order = placeOrder({ lines: cartLines, addOns, total: totals.total, proof, customer })
    clearCart()
    setCheckoutOpen(false)
    setStatus({ id: order.id, name: customer.name })
  }

  return (
    <div className="page page--wide pf-page pf-page--paket">
      <PageHead
        className="pf-reveal"
        eyebrow="Layanan photobooth"
        title={BUSINESS_NAME}
        subtitle="Pilih paket, lalu checkout langsung di halaman ini. Setiap paket memuat daftar isi, gambar, durasi, dan harga sesuai daftar resmi."
        actions={
          <Link className="btn btn--ghost" to={PUBLIC_PATHS.projects}>
            Lihat Acara
          </Link>
        }
      />

      {status && (
        <section className="pkg-success pf-reveal" role="status" aria-live="polite">
          <h2>Terima kasih, {status.name || 'tamu'}.</h2>
          <p>
            Pesanan <strong>{status.id}</strong> sudah kami terima beserta bukti transfernya.
            Admin akan memverifikasi pembayaran sebelum pesanan disetujui.
          </p>
          <div className="checkout-success__actions">
            <a
              className="btn"
              href={waLink(`Halo ${BUSINESS_NAME}, saya ingin menanyakan pesanan ${status.id}.`)}
              target="_blank"
              rel="noreferrer"
            >
              Tanya via WhatsApp
            </a>
            <button type="button" className="btn btn--ghost" onClick={() => setStatus(null)}>
              Pilih paket lagi
            </button>
          </div>
        </section>
      )}

      <nav className="filter-nav pf-reveal" aria-label="Filter paket">
        {FILTERS.map((item) => (
          <button
            key={item.slug}
            type="button"
            className={`chip${item.slug === filter ? ' is-active' : ''}`}
            aria-pressed={item.slug === filter}
            onClick={() => setFilter(item.slug)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className="pkg-cartbar panel pf-reveal">
        <p>
          <strong>{cartCount} paket</strong> dipilih · {formatPrice(cartSubtotal)}
        </p>
        <button
          type="button"
          className="btn btn--sm"
          disabled={cartLines.length === 0}
          onClick={() => setCheckoutOpen(true)}
        >
          Checkout paket
        </button>
      </div>
      <p className="pkg-added" role="status" aria-live="polite">
        {added}
      </p>

      {visible.length === 0 ? (
        <EmptyState
          title="Belum ada paket untuk kategori ini."
          description="Coba filter lain atau buka semua paket."
          action={
            <button type="button" className="btn btn--sm" onClick={() => setFilter('semua')}>
              Lihat semua paket
            </button>
          }
        />
      ) : (
        <div className="wf-package-grid">
          {visible.map((product) => (
            <PackageCard
              key={product.id}
              product={product}
              onOrder={handleOrder}
              className="pf-reveal"
            />
          ))}
        </div>
      )}

      <section className="pkg-notes" aria-label="Syarat pembayaran dan add on">
        <div className="panel pf-reveal">
          <h2 className="panel__title">Payment Terms</h2>
          <ul className="pkg-notes__list">
            {PAYMENT_TERMS.map((term) => (
              <li key={term}>{term}</li>
            ))}
          </ul>
        </div>
        <div className="panel pf-reveal">
          <h2 className="panel__title">Add Ons</h2>
          <ul className="pkg-notes__list">
            {ADD_ONS.map((addOn) => (
              <li key={addOn.label}>
                {addOn.label}: {addOn.detail}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <ModalShell
        open={checkoutOpen}
        labelledBy="checkout-dialog-title"
        onClose={() => setCheckoutOpen(false)}
        wide
      >
        <div className="modal__form">
          <div className="checkout__dialoghead">
            <h2 id="checkout-dialog-title" className="modal__title">
              Checkout paket
            </h2>
            <button
              type="button"
              className="link-btn"
              onClick={() => setCheckoutOpen(false)}
            >
              Tutup
            </button>
          </div>
          <CheckoutPanel
            lines={cartLines}
            onSubmit={handleSubmit}
            onChangeQty={(line, qty) => updateQty(line.productId, line, qty)}
            onRemoveLine={(line) => removeFromCart(line.productId, line)}
          />
        </div>
      </ModalShell>
    </div>
  )
}
