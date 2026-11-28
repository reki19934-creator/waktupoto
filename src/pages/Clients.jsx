import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useStore } from '../context/StoreContext.jsx'
import DataTable from '../components/DataTable.jsx'
import DateRangeFilter from '../components/DateRangeFilter.jsx'
import DetailDialog from '../components/DetailDialog.jsx'
import DetailButton from '../components/DetailButton.jsx'
import EmptyState from '../components/EmptyState.jsx'
import Field from '../components/Field.jsx'
import FieldGrid from '../components/FieldGrid.jsx'
import FilterBar from '../components/FilterBar.jsx'
import IconAction from '../components/IconAction.jsx'
import MiniStats from '../components/MiniStats.jsx'
import ModalShell from '../components/ModalShell.jsx'
import PageHead from '../components/PageHead.jsx'
import SearchField from '../components/SearchField.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import TableActions from '../components/TableActions.jsx'
import usePageTitle from '../hooks/usePageTitle.js'
import { formatPrice } from '../data/products.js'
import { orderFinance } from '../data/dashboard.js'
import { waLink } from '../data/brand.js'
import { DASHBOARD_PATHS as D } from '../routes/paths.js'
import { dateOf, inDateRange, todayISO } from '../utils/filters.js'

const EMPTY = { name: '', phone: '', email: '', address: '', notes: '' }

function newClientId() {
  return `klien-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`
}

function phoneKey(value) {
  return String(value ?? '').replace(/\D/g, '')
}

export default function Clients() {
  const { clients, orders, saveClient, deleteClient } = useStore()
  const [draft, setDraft] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [query, setQuery] = useState('')
  const [range, setRange] = useState({ from: '', to: '' })
  const [orderFilter, setOrderFilter] = useState('Semua')
  const navigate = useNavigate()

  usePageTitle('Kelola klien')

  function relatedOrders(client) {
    return orders.filter(
      (order) => phoneKey(order.customer?.phone) === phoneKey(client.phone) && phoneKey(client.phone),
    )
  }

  function clientDate(client) {
    const latest = relatedOrders(client)
      .map((order) => order.date)
      .filter(Boolean)
      .sort()
      .at(-1)
    return latest || dateOf(client, todayISO())
  }

  const visible = clients.filter((client) => {
    const text = `${client.name} ${client.phone} ${client.email ?? ''}`.toLowerCase()
    const hasOrders = relatedOrders(client).length > 0
    const matchesStatus =
      orderFilter === 'Semua' ||
      (orderFilter === 'Pernah memesan' && hasOrders) ||
      (orderFilter === 'Belum memesan' && !hasOrders)
    return matchesStatus && inDateRange(clientDate(client), range) && text.includes(query.toLowerCase())
  })
  const withOrders = clients.filter((client) =>
    orders.some((order) => phoneKey(order.customer?.phone) === phoneKey(client.phone) && phoneKey(client.phone)),
  ).length
  const totalValue = clients.reduce((sum, client) => {
    const value = orders
      .filter((order) => phoneKey(order.customer?.phone) === phoneKey(client.phone) && phoneKey(client.phone))
      .reduce((acc, order) => acc + orderFinance(order).total, 0)
    return sum + value
  }, 0)

  const columns = [
    {
      key: 'name',
      label: 'Klien',
      rowHeader: true,
      render: (client) => (
        <div className="cell-client">
          <span className="avatar avatar--sm" aria-hidden="true">
            {String(client.name ?? '?').trim().slice(0, 1).toUpperCase()}
          </span>
          <span>{client.name}</span>
        </div>
      ),
    },
    { key: 'phone', label: 'WhatsApp', render: (client) => client.phone || '—' },
    { key: 'email', label: 'Email', render: (client) => client.email || '—' },
    {
      key: 'orders',
      label: 'Pesanan',
      render: (client) =>
        orders.filter(
          (order) => phoneKey(order.customer?.phone) === phoneKey(client.phone) && phoneKey(client.phone),
        ).length,
    },
    {
      key: 'action',
      label: 'Aksi',
      render: (client) => (
        <TableActions>
          <DetailButton onClick={() => setDetail(client)} />
          <IconAction icon="edit" label="Ubah klien" onClick={() => openEdit(client)} />
          <IconAction
            icon="trash"
            label="Hapus klien"
            variant="danger"
            onClick={() => handleDelete(client)}
          />
        </TableActions>
      ),
    },
  ]

  function openNew() {
    setEditingId(null)
    setDraft({ ...EMPTY })
  }

  function openEdit(client) {
    setEditingId(client.id)
    setDraft({ ...EMPTY, ...client })
  }

  function closeDialog() {
    setEditingId(null)
    setDraft(null)
  }

  function handleSave(event) {
    event.preventDefault()
    const name = draft.name.trim()
    const phone = draft.phone.trim()
    if (!name || !phone) return
    saveClient({
      ...draft,
      id: editingId ?? newClientId(),
      name,
      phone,
      createdAt: draft.createdAt || todayISO(),
      updatedAt: todayISO(),
      email: draft.email.trim(),
      address: draft.address.trim(),
      notes: draft.notes.trim(),
    })
    closeDialog()
  }

  function handleDelete(client) {
    if (window.confirm(`Hapus klien “${client.name}”? Pesanan yang sudah ada tidak berubah.`)) {
      deleteClient(client.id)
      setDetail(null)
    }
  }

  const detailOrders = detail
    ? orders
        .filter(
          (order) => phoneKey(order.customer?.phone) === phoneKey(detail.phone) && phoneKey(detail.phone),
        )
        .slice()
        .sort((a, b) => String(b.date ?? '').localeCompare(String(a.date ?? '')))
    : []

  const activeDetailOrders = detailOrders.filter(
    (order) => order.status !== 'Ditolak' && order.status !== 'Dibatalkan',
  )
  const detailFinance = activeDetailOrders.reduce(
    (acc, order) => {
      const money = orderFinance(order)
      acc.total += money.total
      acc.dp += money.dp
      acc.remaining += money.remaining
      return acc
    },
    { total: 0, dp: 0, remaining: 0 },
  )
  const latestInvoiceOrder = activeDetailOrders[0]

  function openInvoice(order) {
    if (!order) return
    navigate(`${D.root}/${D.orders}/${order.id}/invoice`)
  }

  function invoiceLink(order) {
    return (
      <>
        <Link to={`${D.root}/${D.orders}/${order.id}/invoice`}>Invoice</Link>
        {' · '}
        {order.status ?? '—'}
      </>
    )
  }

  return (
    <div className="page">
      <PageHead
        eyebrow="Kontak & pesanan"
        title="Kelola klien"
        subtitle="Arsip kontak sekaligus sumber data pesanan. Saat membuat pesanan, klien bisa dipilih agar nama, telepon, dan alamat terisi otomatis. Klien baru dari pesanan juga tersimpan di sini."
        actions={
          <button type="button" className="btn" onClick={openNew}>
            Tambah klien
          </button>
        }
      />

      <MiniStats
        label="Ringkasan klien"
        items={[
          { label: 'Total klien', value: clients.length },
          { label: 'Pernah memesan', value: withOrders },
          { label: 'Total nilai pesanan', value: formatPrice(totalValue) },
          { label: 'Pesanan tercatat', value: orders.length },
        ]}
      />

      <FilterBar variant="single" label="Cari klien">
        <SearchField
          id="c-search"
          label="Cari klien"
          value={query}
          onChange={setQuery}
          placeholder="Nama, WhatsApp, atau email"
        />
      </FilterBar>

      <DateRangeFilter idPrefix="c" from={range.from} to={range.to} onChange={setRange} />

      <FilterBar label="Filter pesanan klien">
        <Field id="c-order-filter" label="Status pesanan">
          <select
            id="c-order-filter"
            value={orderFilter}
            onChange={(event) => setOrderFilter(event.target.value)}
          >
            {['Semua', 'Pernah memesan', 'Belum memesan'].map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </Field>
      </FilterBar>

      {clients.length === 0 ? (
        <EmptyState
          title="Belum ada klien."
          description="Tambahkan klien atau buat pesanan agar kontak tersimpan otomatis."
          action={
            <button type="button" className="btn btn--sm" onClick={openNew}>
              Tambah klien
            </button>
          }
        />
      ) : (
        <DataTable
          label="daftar klien"
          columns={columns}
          rows={visible}
          total={clients.length}
          emptyTitle="Tidak ada klien yang cocok."
          emptyDescription="Ubah kata kunci untuk melihat klien lain."
        />
      )}

      <ModalShell open={Boolean(draft)} labelledBy="client-dialog-title" onClose={closeDialog}>
        {draft && (
          <form className="modal__form" onSubmit={handleSave}>
            <h2 id="client-dialog-title" className="modal__title">
              {editingId ? 'Ubah klien' : 'Tambah klien'}
            </h2>
            <FieldGrid>
              <Field id="c-name" label="Nama klien" full>
                <input
                  id="c-name"
                  name="name"
                  value={draft.name}
                  onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                  required
                />
              </Field>
              <Field id="c-phone" label="Nomor WhatsApp">
                <input
                  id="c-phone"
                  name="phone"
                  value={draft.phone}
                  onChange={(event) => setDraft({ ...draft, phone: event.target.value })}
                  placeholder="0812…"
                  required
                />
              </Field>
              <Field id="c-email" label="Email">
                <input
                  id="c-email"
                  name="email"
                  type="email"
                  value={draft.email}
                  onChange={(event) => setDraft({ ...draft, email: event.target.value })}
                  placeholder="opsional"
                />
              </Field>
              <Field id="c-address" label="Alamat" full>
                <input
                  id="c-address"
                  name="address"
                  value={draft.address}
                  onChange={(event) => setDraft({ ...draft, address: event.target.value })}
                />
              </Field>
              <Field id="c-notes" label="Catatan" full>
                <textarea
                  id="c-notes"
                  name="notes"
                  rows="3"
                  value={draft.notes}
                  onChange={(event) => setDraft({ ...draft, notes: event.target.value })}
                />
              </Field>
            </FieldGrid>
            <div className="modal__actions">
              <button type="button" className="btn btn--ghost" onClick={closeDialog}>
                Batal
              </button>
              <button type="submit" className="btn">
                {editingId ? 'Simpan perubahan' : 'Simpan klien'}
              </button>
            </div>
          </form>
        )}
      </ModalShell>

      <DetailDialog
        open={Boolean(detail)}
        title={detail?.name ?? ''}
        eyebrow="Detail klien"
        onClose={() => setDetail(null)}
        sections={[
          {
            title: 'Kontak',
            items: detail && [
              { label: 'WhatsApp', value: detail.phone || '—' },
              { label: 'Email', value: detail.email || '—' },
              { label: 'Alamat', value: detail.address || '—' },
              { label: 'Catatan', value: detail.notes || '—' },
            ],
          },
          {
            title: `Pesanan terkait (${detailOrders.length})`,
            items: detailOrders.map((order) => ({
              label: order.id,
              value: `${order.customer?.name ?? '—'} · ${formatPrice(orderFinance(order).total)}`,
            })),
            empty: 'Belum ada pesanan untuk klien ini.',
          },
          {
            title: 'Ringkasan pembayaran',
            items: [
              { label: 'Total tagihan', value: formatPrice(detailFinance.total) },
              { label: 'DP diterima (30%)', value: formatPrice(detailFinance.dp) },
              { label: 'Sisa pembayaran', value: formatPrice(detailFinance.remaining) },
            ],
            empty: 'Tidak ada pembayaran yang dihitung untuk klien ini.',
          },
          {
            title: 'Tagihan & invoice per pesanan',
            items: activeDetailOrders.map((order) => {
              const money = orderFinance(order)
              return {
                label: `${order.id} · ${formatPrice(money.total)}`,
                value: (
                  <>
                    DP {formatPrice(money.dp)} · Sisa {formatPrice(money.remaining)} · {invoiceLink(order)}
                  </>
                ),
              }
            }),
            empty: 'Belum ada invoice untuk klien ini.',
          },
        ]}
        actions={[
          ...(latestInvoiceOrder
            ? [{ label: 'Invoice terbaru', onClick: () => openInvoice(latestInvoiceOrder) }]
            : []),
          { label: 'Buka keuangan', onClick: () => navigate(`${D.root}/${D.finance}`) },
          ...(detail?.phone
            ? [
                {
                  label: 'Chat WhatsApp',
                  onClick: () =>
                    window.open(
                      waLink(`Halo ${detail.name}, saya ingin bertanya tentang layanan.`),
                      '_blank',
                    ),
                },
              ]
            : []),
        ]}
      />
    </div>
  )
}
