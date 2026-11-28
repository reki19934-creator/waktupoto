import { useMemo, useState } from 'react'
import { useStore } from '../context/StoreContext.jsx'
import DataTable from '../components/DataTable.jsx'
import DateRangeFilter from '../components/DateRangeFilter.jsx'
import DetailDialog from '../components/DetailDialog.jsx'
import DetailButton from '../components/DetailButton.jsx'
import EmptyState from '../components/EmptyState.jsx'
import Field from '../components/Field.jsx'
import FilterBar from '../components/FilterBar.jsx'
import FieldGrid from '../components/FieldGrid.jsx'
import IconAction from '../components/IconAction.jsx'
import MiniStats from '../components/MiniStats.jsx'
import ModalShell from '../components/ModalShell.jsx'
import PageHead from '../components/PageHead.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import TableActions from '../components/TableActions.jsx'
import usePageTitle from '../hooks/usePageTitle.js'
import { formatPrice } from '../data/products.js'
import { financeSummary, orderFinance } from '../data/dashboard.js'
import { inDateRange } from '../utils/filters.js'

const EXPENSE_CATEGORIES = ['Operasional', 'Gaji', 'Perlengkapan', 'Transportasi', 'Marketing', 'Lainnya']
const EMPTY = { label: '', category: 'Operasional', amount: 0, date: new Date().toISOString().slice(0, 10), note: '' }

function money(value) {
  return formatPrice(Number(value) || 0)
}

export default function Finance() {
  const { orders, expenses, saveExpense, deleteExpense } = useStore()
  const [draft, setDraft] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [tab, setTab] = useState('pemasukan')
  const [range, setRange] = useState({ from: '', to: '' })
  const [categoryFilter, setCategoryFilter] = useState('Semua')

  usePageTitle('Keuangan')

  const activeOrders = useMemo(
    () => orders.filter((order) => order.status !== 'Dibatalkan' && order.status !== 'Ditolak'),
    [orders],
  )
  const summary = useMemo(() => financeSummary(activeOrders), [activeOrders])
  const expenseTotal = expenses.reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
  const byCategory = EXPENSE_CATEGORIES.map((category) => ({
    category,
    amount: expenses
      .filter((item) => item.category === category)
      .reduce((sum, item) => sum + (Number(item.amount) || 0), 0),
  })).filter((item) => item.amount > 0)

  const income = useMemo(
    () =>
      activeOrders
        .filter((order) => inDateRange(order.date, range))
        .map((order) => ({ ...order, ...orderFinance(order) }))
        .sort((a, b) => String(b.date ?? '').localeCompare(String(a.date ?? ''))),
    [activeOrders, range],
  )

  const visibleExpenses = useMemo(
    () =>
      expenses
        .filter(
          (item) =>
            inDateRange(item.date, range) &&
            (categoryFilter === 'Semua' || item.category === categoryFilter),
        )
        .sort((a, b) => String(b.date ?? '').localeCompare(String(a.date ?? ''))),
    [expenses, range, categoryFilter],
  )

  const incomeColumns = [
    {
      key: 'id',
      label: 'Pesanan',
      rowHeader: true,
      render: (order) => (
        <div>
          <strong>{order.id}</strong>
          <span className="cell-sub">{order.customer?.name ?? '—'}</span>
        </div>
      ),
    },
    { key: 'date', label: 'Tanggal', render: (order) => order.date || '—' },
    { key: 'total', label: 'Nilai pesanan', render: (order) => money(order.total) },
    { key: 'dp', label: 'DP diterima', render: (order) => money(order.dp) },
    { key: 'remaining', label: 'Pelunasan', render: (order) => money(order.remaining) },
    {
      key: 'status',
      label: 'Status',
      render: (order) => <StatusBadge status={order.status} />,
    },
    {
      key: 'action',
      label: 'Aksi',
      render: (order) => (
        <TableActions>
          <DetailButton onClick={() => setDetail({ type: 'income', data: order })} />
        </TableActions>
      ),
    },
  ]

  const expenseColumns = [
    {
      key: 'label',
      label: 'Pengeluaran',
      rowHeader: true,
      render: (item) => (
        <div>
          <strong>{item.label}</strong>
          <span className="cell-sub">{item.note || item.category}</span>
        </div>
      ),
    },
    { key: 'date', label: 'Tanggal', render: (item) => item.date || '—' },
    { key: 'category', label: 'Kategori', render: (item) => item.category || 'Lainnya' },
    { key: 'amount', label: 'Jumlah', render: (item) => money(item.amount) },
    {
      key: 'action',
      label: 'Aksi',
      render: (item) => (
        <TableActions>
          <DetailButton onClick={() => setDetail({ type: 'expense', data: item })} />
          <IconAction icon="edit" label="Ubah pengeluaran" onClick={() => openEdit(item)} />
          <IconAction
            icon="trash"
            label="Hapus pengeluaran"
            variant="danger"
            onClick={() => handleDelete(item)}
          />
        </TableActions>
      ),
    },
  ]

  function openNew() {
    setEditingId(null)
    setDraft({ ...EMPTY })
  }

  function openEdit(item) {
    setEditingId(item.id)
    setDraft({ ...EMPTY, ...item })
  }

  function closeDialog() {
    setEditingId(null)
    setDraft(null)
  }

  function handleSave(event) {
    event.preventDefault()
    const label = draft.label.trim()
    if (!label) return
    saveExpense({
      ...draft,
      id: editingId ?? `exp-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      label,
      amount: Number(draft.amount) || 0,
      note: draft.note.trim(),
    })
    closeDialog()
  }

  function handleDelete(item) {
    if (window.confirm(`Hapus pengeluaran “${item.label}”?`)) {
      deleteExpense(item.id)
      setDetail(null)
    }
  }

  return (
    <div className="page">
      <PageHead
        eyebrow="Pemasukan & pengeluaran"
        title="Keuangan"
        subtitle="Pemasukan dihitung otomatis dari DP 30% dan pelunasan H-3 pesanan. Pengeluaran dicatat manual di sini, lengkap dengan kategori dan catatan."
        actions={
          <button type="button" className="btn" onClick={openNew}>
            Tambah pengeluaran
          </button>
        }
      />

      <MiniStats
        label="Ringkasan keuangan"
        items={[
          { label: 'Total nilai pesanan', value: money(summary.total) },
          { label: 'DP diterima', value: money(summary.dp) },
          { label: 'Pelunasan H-3', value: money(summary.remaining) },
          { label: 'Pengeluaran', value: money(expenseTotal) },
        ]}
      />

      <section className="panel finance-net" aria-label="Ringkasan laba">
        <div>
          <p className="pd-eyebrow">Estimasi kas masuk</p>
          <h2>{money(summary.dp + summary.remaining - expenseTotal)}</h2>
          <p className="page-sub">
            Total DP dan pelunasan dikurangi seluruh pengeluaran yang tercatat.
          </p>
        </div>
        <div className="finance-net__meta">
          <span>DP + pelunasan: {money(summary.dp + summary.remaining)}</span>
          <span>Dikurangi pengeluaran: {money(expenseTotal)}</span>
        </div>
      </section>

      <DateRangeFilter idPrefix="f" from={range.from} to={range.to} onChange={setRange} />

      <FilterBar label="Filter pengeluaran">
        <Field id="f-category-filter" label="Kategori pengeluaran">
          <select
            id="f-category-filter"
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
          >
            {['Semua', ...EXPENSE_CATEGORIES].map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </Field>
      </FilterBar>

      <FilterBar variant="tabs" role="tablist" label="Jenis transaksi">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'pemasukan'}
          className={`chip ${tab === 'pemasukan' ? 'chip--active' : ''}`}
          onClick={() => setTab('pemasukan')}
        >
          Pemasukan ({income.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'pengeluaran'}
          className={`chip ${tab === 'pengeluaran' ? 'chip--active' : ''}`}
          onClick={() => setTab('pengeluaran')}
        >
          Pengeluaran ({visibleExpenses.length})
        </button>
      </FilterBar>

      {tab === 'pemasukan' ? (
        income.length === 0 ? (
          <EmptyState
            title="Belum ada pemasukan."
            description="Pemasukan muncul otomatis setelah pesanan dibuat."
          />
        ) : (
          <DataTable
            label="pemasukan dari pesanan"
            columns={incomeColumns}
            rows={income}
            total={income.length}
          />
        )
      ) : expenses.length === 0 ? (
        <EmptyState
          title="Belum ada pengeluaran."
          description="Catat biaya operasional, gaji, atau perlengkapan agar laba terlihat."
          action={
            <button type="button" className="btn btn--sm" onClick={openNew}>
              Tambah pengeluaran
            </button>
          }
        />
      ) : visibleExpenses.length === 0 ? (
        <EmptyState
          title="Tidak ada pengeluaran yang cocok."
          description="Ubah tanggal atau kategori filter untuk melihat catatan lain."
        />
      ) : (
        <DataTable
          label="pengeluaran"
          columns={expenseColumns}
          rows={visibleExpenses}
          total={visibleExpenses.length}
        />
      )}

      {tab === 'pengeluaran' && byCategory.length > 0 && (
        <section className="panel" aria-label="Pengeluaran per kategori">
          <h2 className="section-title">Pengeluaran per kategori</h2>
          <div className="category-bars">
            {byCategory.map((item) => (
              <div className="category-bar" key={item.category}>
                <div className="category-bar__head">
                  <span>{item.category}</span>
                  <strong>{money(item.amount)}</strong>
                </div>
                <div className="category-bar__track">
                  <div
                    className="category-bar__fill"
                    style={{ width: `${Math.min(100, (item.amount / (expenseTotal || 1)) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <ModalShell
        open={Boolean(draft)}
        labelledBy="expense-dialog-title"
        onClose={closeDialog}
      >
        {draft && (
          <form className="modal__form" onSubmit={handleSave}>
            <h2 id="expense-dialog-title" className="modal__title">
              {editingId ? 'Ubah pengeluaran' : 'Tambah pengeluaran'}
            </h2>
            <FieldGrid>
              <Field id="f-label" label="Nama pengeluaran" full>
                <input
                  id="f-label"
                  name="label"
                  value={draft.label}
                  onChange={(event) => setDraft({ ...draft, label: event.target.value })}
                  placeholder="Contoh: beli kertas foto"
                  required
                />
              </Field>
              <Field id="f-category" label="Kategori">
                <select
                  id="f-category"
                  name="category"
                  value={draft.category}
                  onChange={(event) => setDraft({ ...draft, category: event.target.value })}
                >
                  {EXPENSE_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id="f-amount" label="Jumlah (Rp)">
                <input
                  id="f-amount"
                  name="amount"
                  type="number"
                  min="0"
                  value={draft.amount}
                  onChange={(event) => setDraft({ ...draft, amount: event.target.value })}
                  required
                />
              </Field>
              <Field id="f-date" label="Tanggal">
                <input
                  id="f-date"
                  name="date"
                  type="date"
                  value={draft.date}
                  onChange={(event) => setDraft({ ...draft, date: event.target.value })}
                  required
                />
              </Field>
              <Field id="f-note" label="Catatan" full>
                <textarea
                  id="f-note"
                  name="note"
                  rows="3"
                  value={draft.note}
                  onChange={(event) => setDraft({ ...draft, note: event.target.value })}
                />
              </Field>
            </FieldGrid>
            <div className="modal__actions">
              <button type="button" className="btn btn--ghost" onClick={closeDialog}>
                Batal
              </button>
              <button type="submit" className="btn">
                {editingId ? 'Simpan perubahan' : 'Simpan pengeluaran'}
              </button>
            </div>
          </form>
        )}
      </ModalShell>

      <DetailDialog
        open={Boolean(detail)}
        title={detail?.type === 'income' ? detail.data?.id : detail?.data?.label ?? ''}
        eyebrow={detail?.type === 'income' ? 'Detail pemasukan' : 'Detail pengeluaran'}
        onClose={() => setDetail(null)}
        sections={
          detail?.type === 'income'
            ? [
                {
                  title: 'Pesanan',
                  items: detail.data && [
                    { label: 'Pelanggan', value: detail.data.customer?.name || '—' },
                    { label: 'WhatsApp', value: detail.data.customer?.phone || '—' },
                    { label: 'Tanggal acara', value: detail.data.date || '—' },
                    { label: 'Lokasi', value: detail.data.location || '—' },
                    { label: 'Status', value: <StatusBadge status={detail.data.status} /> },
                  ],
                },
                {
                  title: 'Keuangan',
                  items: detail.data && [
                    { label: 'Nilai pesanan', value: money(orderFinance(detail.data).total) },
                    { label: 'DP 30%', value: money(orderFinance(detail.data).dp) },
                    { label: 'Pelunasan H-3', value: money(orderFinance(detail.data).remaining) },
                    { label: 'Catatan', value: detail.data.note || '—' },
                  ],
                },
              ]
            : [
                {
                  title: 'Transaksi',
                  items: detail?.data && [
                    { label: 'Kategori', value: detail.data.category || 'Lainnya' },
                    { label: 'Tanggal', value: detail.data.date || '—' },
                    { label: 'Jumlah', value: money(detail.data.amount) },
                    { label: 'Catatan', value: detail.data.note || '—' },
                  ],
                },
              ]
        }
      />
    </div>
  )
}
