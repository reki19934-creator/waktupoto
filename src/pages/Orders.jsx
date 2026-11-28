import { useRef, useState } from 'react'
import { useStore } from '../context/StoreContext.jsx'
import CheckoutPanel from '../components/CheckoutPanel.jsx'
import { createAddOnState, formatPrice, formatProductPrice } from '../data/products.js'
import { calculateTotals } from '../data/orderTotals.js'
import { waLink } from '../data/brand.js'
import {
  buildTemplateContext,
  defaultTemplate,
  renderTemplate,
  templatesOfType,
} from '../data/templates.js'
import usePageTitle from '../hooks/usePageTitle.js'
import EmptyState from '../components/EmptyState.jsx'
import DataTable from '../components/DataTable.jsx'
import DateRangeFilter from '../components/DateRangeFilter.jsx'
import Field from '../components/Field.jsx'
import FieldGrid from '../components/FieldGrid.jsx'
import FilterBar from '../components/FilterBar.jsx'
import MiniStats from '../components/MiniStats.jsx'
import ModalShell from '../components/ModalShell.jsx'
import PageHead from '../components/PageHead.jsx'
import SearchField from '../components/SearchField.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import DetailDialog from '../components/DetailDialog.jsx'
import DetailButton from '../components/DetailButton.jsx'
import IconAction from '../components/IconAction.jsx'
import TableActions from '../components/TableActions.jsx'
import { financeSummary, orderFinance } from '../data/dashboard.js'
import { DASHBOARD_PATHS as D } from '../routes/paths.js'
import { inDateRange } from '../utils/filters.js'
import { copyText } from '../utils/clipboard.js'

const STATUSES = ['Menunggu', 'Disetujui', 'Selesai', 'Ditolak', 'Dibatalkan']
const PENDING = 'Menunggu'
const APPROVED = 'Disetujui'

const FALLBACK_DATE = new Date().toISOString().slice(0, 10)

function newOrderId() {
  return 'W' + Math.floor(1000000000 + Math.random() * 8999999999)
}

function toDraft(order) {
  return order
    ? { ...order, itemsText: (order.items ?? []).join('\n') }
    : {
        id: newOrderId(),
        date: FALLBACK_DATE,
        status: PENDING,
        total: 0,
        itemsText: '',
        note: '',
        proof: null,
        customer: { name: '', phone: '', email: '', address: '', city: '' },
      }
}

function describeLine(line) {
  return `${line.name}${line.color ? ` · ${line.color}` : ''}${line.capacity ? ` · ${line.capacity}` : ''}`
}

function describeAddOn(addOn) {
  return `${addOn.label} × ${addOn.qty} (${formatPrice(addOn.lineTotal ?? addOn.price * addOn.qty)})`
}

export default function Orders() {
  const {
    orders,
    products,
    templates,
    settings,
    profile,
    clients,
    saveOrder,
    deleteOrder,
    setOrderStatus,
  } = useStore()
  const editRef = useRef(null)
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [selected, setSelected] = useState({})
  const [newStatus, setNewStatus] = useState(APPROVED)
  const [draft, setDraft] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [showIdError, setShowIdError] = useState(false)
  const [preview, setPreview] = useState(null)
  const [addOns, setAddOns] = useState(createAddOnState)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('Semua')
  const [range, setRange] = useState({ from: '', to: '' })
  const [copied, setCopied] = useState(false)
  const [detail, setDetail] = useState(null)

  usePageTitle('Pesanan')

  const isEditing = Boolean(editingId)
  const pendingCount = orders.filter((order) => order.status === PENDING).length
  const finance = financeSummary(orders)

  const columns = [
    {
      key: 'id',
      label: 'Pesanan',
      rowHeader: true,
      render: (order) => (
        <div className="cell-order">
          <span>{order.id}</span>
          {order.proof && (
            <button
              type="button"
              className="proof-btn"
              onClick={() => openProof(order)}
              aria-label={`Lihat bukti transfer ${order.id}`}
            >
              <img className="proof-thumb" src={order.proof} alt="" />
            </button>
          )}
        </div>
      ),
    },
    { key: 'customer', label: 'Pemesan', render: (order) => order.customer?.name || '—' },
    { key: 'date', label: 'Tanggal', render: (order) => order.date || '—' },
    {
      key: 'items',
      label: 'Item',
      render: (order) => <span className="cell-items">{order.items?.join(', ') || '—'}</span>,
    },
    { key: 'total', label: 'Total', render: (order) => formatPrice(order.total) },
    { key: 'dp', label: 'DP 30%', render: (order) => formatPrice(orderFinance(order).dp) },
    { key: 'status', label: 'Status', render: (order) => <StatusBadge status={order.status} /> },
    {
      key: 'action',
      label: 'Aksi',
      render: (order) => (
        <TableActions>
          <DetailButton onClick={() => setDetail(order)} />
          {order.status === PENDING && (
            <>
              <IconAction
                icon="check"
                label="Setujui pembayaran"
                variant="primary"
                onClick={() => handleApprove(order)}
              />
              <IconAction
                icon="close"
                label="Tolak pesanan"
                variant="danger"
                onClick={() => handleReject(order)}
              />
            </>
          )}
          <IconAction
            icon="download"
            label="Buka invoice"
            to={`${D.root}/${D.orders}/${order.id}/invoice`}
          />
          <IconAction icon="edit" label="Ubah pesanan" onClick={() => openEdit(order)} />
          <IconAction
            icon="trash"
            label="Hapus pesanan"
            variant="danger"
            onClick={() => handleDelete(order)}
          />
        </TableActions>
      ),
    },
  ]

  function uniqueOrderId() {
    let id = newOrderId()
    while (orders.some((order) => order.id === id)) id = newOrderId()
    return id
  }

  const visibleOrders = orders.filter((order) => {
    const text = `${order.id} ${order.customer?.name ?? ''} ${(order.items ?? []).join(' ')}`.toLowerCase()
    return (
      (statusFilter === 'Semua' || order.status === statusFilter) &&
      inDateRange(order.date, range) &&
      text.includes(query.toLowerCase())
    )
  })

  const noteOptions = templatesOfType(templates, 'invoice')
  const waOptions = templatesOfType(templates, 'whatsapp')
  const waTemplate = draft
    ? templates.find((item) => item.id === draft.waTemplateId) ??
      defaultTemplate(templates, 'whatsapp')
    : null
  const waText = draft ? renderTemplate(waTemplate?.body, buildTemplateContext(draft, settings)) : ''
  const detailWaTemplate = detail
    ? templates.find((item) => item.id === detail.waTemplateId) ??
      defaultTemplate(templates, 'whatsapp')
    : null
  const detailWaText = detail
    ? renderTemplate(detailWaTemplate?.body, buildTemplateContext(detail, settings))
    : ''

  // Keranjang admin dibentuk dari katalog yang sama dengan halaman Paket.
  const lines = products
    .filter((product) => selected[product.id])
    .map((product) => {
      const qty = Math.max(1, Number(selected[product.id].qty) || 1)
      return {
        productId: product.id,
        name: product.name,
        price: product.price,
        currency: product.currency,
        image: product.image,
        color: product.colors?.[0]?.name ?? '',
        capacity: product.capacities?.[0] ?? '',
        qty,
        lineTotal: product.price * qty,
      }
    })
  const totals = calculateTotals(lines, addOns)

  function toggleProduct(product) {
    setSelected((prev) => {
      const next = { ...prev }
      if (next[product.id]) delete next[product.id]
      else next[product.id] = { qty: 1 }
      return next
    })
  }

  function setQty(product, qty) {
    setSelected((prev) => ({
      ...prev,
      [product.id]: { qty: Math.max(1, Math.min(99, Number(qty) || 1)) },
    }))
  }

  function openNew() {
    setSelected({})
    setAddOns(createAddOnState())
    setNewStatus(APPROVED)
    setCheckoutOpen(true)
  }

  function openManual() {
    setEditingId(null)
    const next = toDraft(null)
    next.id = uniqueOrderId()
    setDraft(next)
    setShowIdError(false)
    setCopied(false)
  }

  function openEdit(order) {
    setEditingId(order.id)
    setDraft(toDraft(order))
    setShowIdError(false)
    setCopied(false)
  }

  function openProof(order) {
    setPreview(order)
  }

  function closeCheckout() {
    setCheckoutOpen(false)
  }

  function closeEdit() {
    setEditingId(null)
    setDraft(null)
  }

  function update(patch) {
    setDraft((current) => ({ ...current, ...patch }))
  }

  function updateCustomer(patch) {
    const next = { ...(draft.customer ?? {}), ...patch }
    if (patch.name !== undefined || patch.phone !== undefined) delete next.clientId
    update({ customer: next })
  }

  function applyClient(clientId) {
    const client = clients.find((item) => item.id === clientId)
    update({
      customer: client
        ? {
            ...(draft.customer ?? {}),
            clientId: client.id,
            name: client.name,
            phone: client.phone,
            email: client.email ?? '',
            address: client.address ?? '',
          }
        : {
            name: draft.customer?.name ?? '',
            phone: draft.customer?.phone ?? '',
            email: draft.customer?.email ?? '',
            address: draft.customer?.address ?? '',
            city: draft.customer?.city ?? '',
          },
    })
  }

  function applyNoteTemplate(templateId) {
    const template = templates.find((item) => item.id === templateId)
    update({
      noteTemplateId: templateId,
      note: template ? renderTemplate(template.body, buildTemplateContext(draft, settings)) : '',
    })
  }

  async function handleCopyWa() {
    try {
      setCopied(await copyText(waText))
    } catch {
      setCopied(false)
    }
  }

  function handleCreateSubmit({ customer, proof, addOns: chosenAddOns = [] }) {
    if (lines.length === 0) return
    const orderTotals = calculateTotals(lines, chosenAddOns)
    saveOrder({
      id: uniqueOrderId(),
      date: FALLBACK_DATE,
      status: newStatus,
      total: orderTotals.total,
      items: [
        ...lines.map(describeLine),
        ...chosenAddOns.map(describeAddOn),
      ],
      addOns: chosenAddOns,
      totals: orderTotals,
      note: '',
      proof,
      customer,
    })
    setSelected({})
    setAddOns(createAddOnState())
    closeCheckout()
  }

  function handleSave(event) {
    event.preventDefault()
    const form = event.currentTarget
    if (!form.checkValidity()) {
      form.querySelector(':invalid')?.focus()
      return
    }

    const id = draft.id.trim()
    if (!isEditing && orders.some((order) => order.id === id)) {
      setShowIdError(true)
      editRef.current?.querySelector('#o-id')?.focus()
      return
    }

    // Saat mengubah, ID tidak boleh diganti agar pesanan lama tidak dobel.
    const nextOrder = {
      ...draft,
      id: editingId ?? id,
      date: draft.date || FALLBACK_DATE,
      status: draft.status,
      total: Number(draft.total) || 0,
      items: draft.itemsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      note: draft.note ?? '',
      noteTemplateId: draft.noteTemplateId ?? '',
      waTemplateId: draft.waTemplateId ?? '',
      addOns: draft.addOns ?? [],
      proof: draft.proof ?? null,
      customer: draft.customer ?? null,
    }
    delete nextOrder.itemsText
    if (!nextOrder.totals) delete nextOrder.totals
    saveOrder(nextOrder)
    closeEdit()
  }

  function handleDelete(order) {
    if (window.confirm(`Hapus pesanan “${order.id}”? Tindakan ini tidak bisa dibatalkan.`)) {
      deleteOrder(order.id)
    }
  }

  function handleApprove(order) {
    setOrderStatus(order.id, APPROVED, profile.name)
  }

  function handleReject(order) {
    const reason = window.prompt(`Alasan menolak pembayaran ${order.id} (opsional):`)
    if (reason === null) return
    setOrderStatus(order.id, 'Ditolak', profile.name, reason.trim())
  }

  return (
    <div className="page">
      <PageHead
        title="Pesanan"
        subtitle="Buat pesanan dari katalog paket, periksa bukti transfer, lalu setujui pesanan pelanggan. Checkout pelanggan tetap berada di halaman Paket."
        actions={
          <div className="row-actions">
            <button type="button" className="btn btn--ghost" onClick={openManual}>
              Tambah pesanan manual
            </button>
            <button type="button" className="btn" onClick={openNew}>
              Buat pesanan dari paket
            </button>
          </div>
        }
      />

      {settings.notifications && pendingCount > 0 && (
        <p className="notice notice--pending" role="status">
          {pendingCount} pesanan menunggu konfirmasi pembayaran.
        </p>
      )}

      <MiniStats
        label="Ringkasan pesanan"
        items={[
          { label: 'Semua pesanan', value: orders.length },
          { label: 'Menunggu', value: orders.filter((order) => order.status === PENDING).length },
          { label: 'Disetujui', value: orders.filter((order) => order.status === APPROVED).length },
          { label: 'Selesai', value: orders.filter((order) => order.status === 'Selesai').length },
          { label: 'DP diterima', value: formatPrice(finance.dp) },
          { label: 'Pelunasan H-3', value: formatPrice(finance.remaining) },
        ]}
      />

      <FilterBar variant="single" label="Cari pesanan">
        <SearchField
          id="o-search"
          label="Cari pesanan"
          value={query}
          onChange={setQuery}
          placeholder="ID, nama pemesan, atau paket"
        />
      </FilterBar>

      <DateRangeFilter idPrefix="o" from={range.from} to={range.to} onChange={setRange} />

      <div className="quick-filters" role="group" aria-label="Filter status pesanan">
        {['Semua', ...STATUSES].map((status) => {
          const count =
            status === 'Semua'
              ? orders.length
              : orders.filter((order) => order.status === status).length
          return (
            <button
              key={status}
              type="button"
              className={`chip${statusFilter === status ? ' chip--active' : ''}`}
              aria-pressed={statusFilter === status}
              onClick={() => setStatusFilter(status)}
            >
              {status} <span className="chip__count">{count}</span>
            </button>
          )
        })}
      </div>

      {orders.length === 0 ? (
        <EmptyState
          title="Belum ada pesanan."
          description="Pesanan dari halaman Paket akan muncul di sini."
          action={
            <button type="button" className="btn btn--sm" onClick={openNew}>
              Buat pesanan dari paket
            </button>
          }
        />
      ) : visibleOrders.length === 0 ? (
        <EmptyState
          title="Tidak ada pesanan yang cocok."
          description="Ubah kata kunci atau filter status untuk melihat pesanan lain."
        />
      ) : (
        <DataTable
          label="daftar pesanan"
          columns={columns}
          rows={visibleOrders}
          total={orders.length}
          emptyTitle="Belum ada pesanan."
          emptyDescription="Pesanan dari halaman Paket akan muncul di sini."
        />
      )}

      <ModalShell
        open={checkoutOpen}
        labelledBy="order-checkout-title"
        onClose={closeCheckout}
        wide
      >
        <div className="modal__form">
          <div className="checkout__dialoghead">
            <h2 id="order-checkout-title" className="modal__title">
              Buat pesanan dari paket
            </h2>
            <button type="button" className="link-btn" onClick={closeCheckout}>
              Tutup
            </button>
          </div>
          <CheckoutPanel
            lines={lines}
            onSubmit={handleCreateSubmit}
            onAddOnsChange={setAddOns}
            submitLabel={`Simpan pesanan · DP ${formatPrice(totals.dp)}`}
            onChangeQty={(line, qty) => {
              const product = products.find((p) => p.id === line.productId)
              if (product) setQty(product, qty)
            }}
            onRemoveLine={(line) => {
              const product = products.find((p) => p.id === line.productId)
              if (product) toggleProduct(product)
            }}
          >
            <fieldset className="repeat">
              <legend className="repeat__legend">Pilih paket</legend>
              <p className="repeat__note">
                Paket diambil dari katalog halaman Paket. Centang paket yang akan dipesan.
              </p>
              <ul className="pick-list">
                {products.map((product) => (
                  <li key={product.id} className="pick-item">
                    <input
                      id={`pick-${product.id}`}
                      name={`pick-${product.id}`}
                      type="checkbox"
                      checked={Boolean(selected[product.id])}
                      onChange={() => toggleProduct(product)}
                    />
                    <label htmlFor={`pick-${product.id}`} className="pick-item__label">
                      <img src={product.image} alt="" loading="lazy" />
                      <span>
                        {product.name} · {formatProductPrice(product)}
                      </span>
                    </label>
                    <label className="visually-hidden" htmlFor={`pick-qty-${product.id}`}>
                      Jumlah {product.name}
                    </label>
                    <input
                      id={`pick-qty-${product.id}`}
                      name={`qty-${product.id}`}
                      type="number"
                      min="1"
                      max="99"
                      disabled={!selected[product.id]}
                      value={selected[product.id]?.qty ?? 1}
                      onChange={(event) => setQty(product, event.target.value)}
                    />
                  </li>
                ))}
              </ul>
              <Field id="o-new-status" label="Status awal">
                <select
                  id="o-new-status"
                  name="status"
                  value={newStatus}
                  onChange={(event) => setNewStatus(event.target.value)}
                >
                  {[APPROVED, PENDING].map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </Field>
            </fieldset>
          </CheckoutPanel>
        </div>
      </ModalShell>

      <ModalShell
        ref={editRef}
        open={Boolean(draft)}
        labelledBy="order-dialog-title"
        onClose={closeEdit}
        wide
      >
        {draft && (
          <form className="modal__form" onSubmit={handleSave}>
            <h2 id="order-dialog-title" className="modal__title">
              {isEditing ? 'Ubah pesanan' : 'Tambah pesanan'}
            </h2>

            <fieldset className="repeat">
              <legend className="repeat__legend">Data pesanan</legend>
              <FieldGrid>
                <Field id="o-id" label="ID pesanan">
                  <input
                    id="o-id"
                    name="id"
                    type="text"
                    value={draft.id}
                    onChange={(event) => {
                      update({ id: event.target.value })
                      setShowIdError(false)
                    }}
                    aria-invalid={showIdError || undefined}
                    aria-describedby={showIdError ? 'o-id-error' : 'o-id-help'}
                    disabled={isEditing}
                    required={!isEditing}
                  />
                  <span className="field__hint" id="o-id-help">
                    {isEditing ? 'ID pesanan tidak dapat diubah.' : 'Nomor pesanan dibuat otomatis.'}
                  </span>
                  {showIdError && (
                    <span className="field__error" id="o-id-error">
                      ID pesanan ini sudah digunakan.
                    </span>
                  )}
                </Field>
                <Field id="o-date" label="Tanggal">
                  <input
                    id="o-date"
                    name="date"
                    type="date"
                    value={draft.date}
                    onChange={(event) => update({ date: event.target.value })}
                    required
                  />
                </Field>
                <Field id="o-status" label="Status">
                  <select
                    id="o-status"
                    name="status"
                    value={draft.status}
                    onChange={(event) => update({ status: event.target.value })}
                  >
                    {STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field id="o-total" label="Total (Rp)">
                  <input
                    id="o-total"
                    name="total"
                    type="number"
                    min="0"
                    step="0.01"
                    value={draft.total}
                    onChange={(event) => update({ total: event.target.value })}
                    required
                  />
                </Field>
                <Field id="o-items" label="Item (satu per baris)" full>
                  <textarea
                    id="o-items"
                    name="items"
                    rows="3"
                    value={draft.itemsText}
                    onChange={(event) => update({ itemsText: event.target.value })}
                    placeholder={'PHOTOBOOTH · Max 3 hours\nVideobooth 360 · Max 3 hours'}
                  />
                </Field>
                <Field as="div" full>
                  <span className="field__label">Bukti transfer</span>
                  {draft.proof ? (
                    <div className="proof-picked">
                      <img src={draft.proof} alt="Bukti transfer" />
                      <button
                        type="button"
                        className="link-btn link-btn--danger"
                        onClick={() => update({ proof: null })}
                      >
                        Hapus bukti
                      </button>
                    </div>
                  ) : (
                    <p className="repeat__note">Belum ada bukti transfer yang diunggah.</p>
                  )}
                </Field>
              </FieldGrid>
            </fieldset>

            <fieldset className="repeat">
              <legend className="repeat__legend">Data pemesan</legend>
              <FieldGrid>
                <Field
                  id="o-client"
                  label="Pilih klien (opsional)"
                  hint="Memilih klien mengisi nama, telepon, email, dan alamat otomatis."
                  full
                >
                  <select
                    id="o-client"
                    name="clientId"
                    value={draft.customer?.clientId ?? ''}
                    onChange={(event) => applyClient(event.target.value)}
                  >
                    <option value="">Isi manual / klien baru</option>
                    {clients.map((client) => (
                      <option key={client.id} value={client.id}>
                        {client.name} — {client.phone}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field id="o-customer" label="Nama pemesan">
                  <input
                    id="o-customer"
                    name="customerName"
                    type="text"
                    autoComplete="name"
                    value={draft.customer?.name ?? ''}
                    onChange={(event) => updateCustomer({ name: event.target.value })}
                    required
                  />
                </Field>
                <Field id="o-phone" label="Telepon">
                  <input
                    id="o-phone"
                    name="customerPhone"
                    type="tel"
                    autoComplete="tel"
                    value={draft.customer?.phone ?? ''}
                    onChange={(event) => updateCustomer({ phone: event.target.value })}
                  />
                </Field>
                <Field id="o-email" label="Email" full>
                  <input
                    id="o-email"
                    name="customerEmail"
                    type="email"
                    autoComplete="email"
                    value={draft.customer?.email ?? ''}
                    onChange={(event) => updateCustomer({ email: event.target.value })}
                  />
                </Field>
                <Field id="o-address" label="Alamat acara" full>
                  <input
                    id="o-address"
                    name="customerAddress"
                    type="text"
                    autoComplete="street-address"
                    value={draft.customer?.address ?? ''}
                    onChange={(event) => updateCustomer({ address: event.target.value })}
                  />
                </Field>
                <Field id="o-city" label="Kota" full>
                  <input
                    id="o-city"
                    name="customerCity"
                    type="text"
                    autoComplete="address-level2"
                    value={draft.customer?.city ?? ''}
                    onChange={(event) => updateCustomer({ city: event.target.value })}
                  />
                </Field>
              </FieldGrid>
            </fieldset>

            <fieldset className="repeat">
              <legend className="repeat__legend">Catatan & pesan WhatsApp</legend>
              <FieldGrid>
                <Field id="o-note-template" label="Template catatan invoice">
                  <select
                    id="o-note-template"
                    name="noteTemplateId"
                    value={draft.noteTemplateId ?? ''}
                    onChange={(event) => applyNoteTemplate(event.target.value)}
                  >
                    <option value="">Tanpa template</option>
                    {noteOptions.map((template) => (
                      <option key={template.id} value={template.id}>
                        {template.title}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field id="o-wa-template" label="Template pesan WhatsApp">
                  <select
                    id="o-wa-template"
                    name="waTemplateId"
                    value={draft.waTemplateId ?? ''}
                    onChange={(event) => update({ waTemplateId: event.target.value })}
                  >
                    <option value="">Template default</option>
                    {waOptions.map((template) => (
                      <option key={template.id} value={template.id}>
                        {template.title}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field id="o-note" label="Catatan pesanan / invoice" full>
                  <textarea
                    id="o-note"
                    name="note"
                    rows="3"
                    value={draft.note ?? ''}
                    onChange={(event) => update({ note: event.target.value })}
                    placeholder="Catatan akan tampil di invoice A4."
                  />
                </Field>
                <Field id="o-wa-preview" label="Pratinjau pesan WhatsApp" full>
                  <textarea
                    id="o-wa-preview"
                    name="waPreview"
                    rows="4"
                    value={waText}
                    readOnly
                  />
                </Field>
              </FieldGrid>
              <div className="panel__actions">
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={handleCopyWa}
                  disabled={!waText}
                >
                  Salin pesan
                </button>
                {waText && (
                  <a className="btn btn--sm" href={waLink(waText)} target="_blank" rel="noreferrer">
                    Kirim via WhatsApp
                  </a>
                )}
                {copied && (
                  <span className="saved-flag" role="status" aria-live="polite">
                    Tersalin
                  </span>
                )}
              </div>
            </fieldset>

            <div className="modal__actions">
              <button type="button" className="btn btn--ghost" onClick={closeEdit}>
                Batal
              </button>
              <button type="submit" className="btn">
                {isEditing ? 'Simpan perubahan' : 'Simpan pesanan'}
              </button>
            </div>
          </form>
        )}
      </ModalShell>

      <ModalShell
        open={Boolean(preview)}
        labelledBy="proof-dialog-title"
        onClose={() => setPreview(null)}
        wide
      >
        {preview && (
          <div className="modal__body">
            <h2 id="proof-dialog-title" className="modal__title">
              Bukti transfer — {preview.id}
            </h2>
            <img className="proof-full" src={preview.proof} alt={`Bukti transfer ${preview.id}`} />
            <div className="modal__actions">
              <button type="button" className="btn btn--ghost" onClick={() => setPreview(null)}>
                Tutup
              </button>
              {preview.status === PENDING && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    handleApprove(preview)
                    setPreview(null)
                  }}
                >
                  Setujui pembayaran
                </button>
              )}
            </div>
          </div>
        )}
      </ModalShell>

      <DetailDialog
        open={Boolean(detail)}
        title={detail?.id ?? ''}
        eyebrow="Detail pesanan"
        onClose={() => setDetail(null)}
        sections={[
          {
            title: 'Data pesanan',
            items: detail && [
              { label: 'Status', value: <StatusBadge status={detail.status} /> },
              { label: 'Tanggal', value: detail.date || '—' },
              { label: 'Pelanggan', value: detail.customer?.name || '—' },
              { label: 'WhatsApp', value: detail.customer?.phone || '—' },
              { label: 'Email', value: detail.customer?.email || '—' },
              { label: 'Alamat acara', value: detail.customer?.address || '—' },
              { label: 'Catatan', value: detail.note || '—' },
            ],
          },
          {
            title: 'Item & pembayaran',
            items: detail && [
              { label: 'Item', value: (detail.items ?? []).join(', ') || '—' },
              { label: 'Total', value: formatPrice(detail.total) },
              { label: 'DP 30%', value: formatPrice(orderFinance(detail).dp) },
              { label: 'Pelunasan H-3', value: formatPrice(orderFinance(detail).remaining) },
              { label: 'Bukti transfer', value: detail.proof ? 'Tersedia' : 'Belum ada' },
            ],
          },
          {
            title: 'Riwayat status',
            items: (detail?.statusLog ?? []).map((entry, index) => ({
              label: new Date(entry.at).toLocaleString('id-ID'),
              value: `${entry.status}${entry.by ? ` · ${entry.by}` : ''}${entry.reason ? ` · ${entry.reason}` : ''}`,
            })),
            empty: 'Belum ada perubahan status.',
          },
          {
            title: 'Detail chat WhatsApp',
            items: detailWaText ? [{ label: 'Pratinjau pesan', value: <pre className="detail-chat">{detailWaText}</pre> }] : [],
            empty: 'Template WhatsApp belum tersedia.',
          },
        ]}
        actions={
          detail?.customer?.phone
            ? [
                {
                  label: 'Buka WhatsApp',
                  onClick: () => window.open(waLink(detailWaText), '_blank', 'noreferrer'),
                },
              ]
            : []
        }
      />
    </div>
  )
}
