import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../context/StoreContext.jsx'
import { formatPrice, formatProductPrice } from '../data/products.js'
import usePageTitle from '../hooks/usePageTitle.js'
import EmptyState from '../components/EmptyState.jsx'
import DataTable from '../components/DataTable.jsx'
import DateRangeFilter from '../components/DateRangeFilter.jsx'
import DetailDialog from '../components/DetailDialog.jsx'
import DetailButton from '../components/DetailButton.jsx'
import Field from '../components/Field.jsx'
import FieldGrid from '../components/FieldGrid.jsx'
import FilterBar from '../components/FilterBar.jsx'
import IconAction from '../components/IconAction.jsx'
import ImageUpload from '../components/ImageUpload.jsx'
import MiniStats from '../components/MiniStats.jsx'
import ModalShell from '../components/ModalShell.jsx'
import PageHead from '../components/PageHead.jsx'
import SearchField from '../components/SearchField.jsx'
import TableActions from '../components/TableActions.jsx'
import { dateOf, inDateRange, todayISO } from '../utils/filters.js'

const FALLBACK_IMAGE =
  '/assets/home/apple-homeview/a/promo_apple_homeview_animated__2tawhzlcoaau_large.jpg'

// Filter paket memakai nama booth, sedangkan slug layanan memakai huruf kecil.
const CATEGORY_BY_SLUG = {
  photobooth: 'Photobooth',
  hellobooth: 'Hellobooth',
  'videobooth-360': 'Videobooth',
}

// Kolom yang kini dikelola di menu Layanan atau bukan bagian dari isi paket.
// Nilai lama tetap dipertahankan saat paket diubah, agar data tidak hilang.
function preservedFields() {
  return {
    tagline: '',
    colors: [],
    capacities: [],
    highlights: [],
    gallery: [],
    accessories: [],
  }
}

function slugify(value) {
  const slug = String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return slug || `product-${Date.now()}`
}

const EMPTY_DRAFT = {
  name: '',
  eyebrow: '',
  category: 'Photobooth',
  duration: 'Max 3 hours',
  description: '',
  featuresText: '',
  price: 0,
  stock: 0,
  image: '',
}

function toDraft(product) {
  if (!product) return { ...EMPTY_DRAFT }
  return {
    name: product.name ?? '',
    eyebrow: product.eyebrow ?? '',
    category: product.category ?? 'Photobooth',
    duration: product.duration ?? 'Max 3 hours',
    description: product.description ?? '',
    featuresText: (product.features ?? []).join('\n'),
    price: product.price ?? 0,
    stock: product.stock ?? 0,
    image: product.image ?? '',
    createdAt: product.createdAt ?? '',
  }
}

export default function ProductAdmin() {
  const { products, categories, saveProduct, deleteProduct } = useStore()
  const dialogRef = useRef(null)
  const [draft, setDraft] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [showNameError, setShowNameError] = useState(false)
  const [query, setQuery] = useState('')
  const [range, setRange] = useState({ from: '', to: '' })
  const [categoryFilter, setCategoryFilter] = useState('Semua')
  const [detail, setDetail] = useState(null)

  usePageTitle('Kelola paket')

  const isEditing = Boolean(editingId)
  const filterCategoryOptions = Array.from(
    new Set([...categories.map((item) => item.label), ...products.map((item) => item.category)]),
  ).filter(Boolean)
  const visible = products.filter(
    (product) =>
      `${product.name} ${product.category ?? ''}`.toLowerCase().includes(query.toLowerCase()) &&
      (categoryFilter === 'Semua' || product.category === categoryFilter) &&
      inDateRange(dateOf(product), range),
  )
  const catalogValue = products.reduce(
    (sum, product) => sum + (Number(product.price) || 0) * (Number(product.stock) || 0),
    0,
  )
  const prices = products.map((product) => Number(product.price) || 0)

  const categoryOptions = Array.from(
    new Map(
      [
        ...categories.map((category) => ({
          value: CATEGORY_BY_SLUG[category.slug] ?? category.label,
          label: category.label,
        })),
        { value: 'Bundling', label: 'Bundling' },
      ].map((option) => [option.value, option]),
    ).values(),
  )
  if (draft && !categoryOptions.some((option) => option.value === draft.category)) {
    categoryOptions.unshift({ value: draft.category, label: draft.category })
  }

  const columns = [
    {
      key: 'name',
      label: 'Paket',
      rowHeader: true,
      render: (product) => (
        <div className="cell-product">
          <img src={product.image} alt="" loading="lazy" />
          <span>{product.name}</span>
        </div>
      ),
    },
    { key: 'category', label: 'Kategori', render: (product) => product.category || '—' },
    { key: 'duration', label: 'Durasi', render: (product) => product.duration || 'Max 3 hours' },
    {
      key: 'price',
      label: 'Harga',
      render: (product) => formatProductPrice(product),
    },
    { key: 'stock', label: 'Stok', render: (product) => product.stock },
    {
      key: 'action',
      label: 'Aksi',
      render: (product) => (
        <TableActions>
          <DetailButton onClick={() => setDetail(product)} />
          <IconAction icon="edit" label="Ubah paket" onClick={() => openEdit(product)} />
          <IconAction
            icon="trash"
            label="Hapus paket"
            variant="danger"
            onClick={() => handleDelete(product)}
          />
        </TableActions>
      ),
    },
  ]

  function openNew() {
    setEditingId(null)
    setDraft(toDraft(null))
    setShowNameError(false)
  }

  function openEdit(product) {
    setEditingId(product.id)
    setDraft(toDraft(product))
    setShowNameError(false)
  }

  function closeDialog() {
    setEditingId(null)
    setDraft(null)
  }

  function updateField(patch) {
    setDraft((d) => ({ ...d, ...patch }))
  }

  function handleSave(event) {
    event.preventDefault()
    const name = draft.name.trim()

    if (!name) {
      setShowNameError(true)
      dialogRef.current?.querySelector('#p-name')?.focus()
      return
    }

    const original = products.find((product) => product.id === editingId)
    const price = Number(draft.price) || 0

    saveProduct({
      ...(original ?? preservedFields()),
      id: editingId ?? slugify(name),
      name,
      eyebrow: draft.eyebrow.trim(),
      category: draft.category,
      duration: draft.duration.trim(),
      description: draft.description.trim(),
      features: draft.featuresText
        .split('\n')
        .map((feature) => String(feature).trim())
        .filter(Boolean),
      price,
      priceLabel: formatPrice(price),
      stock: Number(draft.stock) || 0,
      image: draft.image.trim() || FALLBACK_IMAGE,
      createdAt: draft.createdAt || todayISO(),
      updatedAt: todayISO(),
    })
    closeDialog()
  }

  function handleDelete(product) {
    if (window.confirm(`Hapus “${product.name}”? Tindakan ini tidak bisa dibatalkan.`)) {
      deleteProduct(product.id)
    }
  }

  return (
    <div className="page">
      <PageHead
        eyebrow="Konten publik"
        title="Kelola paket"
        subtitle={
          <>
            Form hanya mengisi isi paket: nama, kategori, durasi, deskripsi, daftar isi, harga, dan
            gambar. Galeri serta poin keterangan booth ada di menu{' '}
            <Link to="/dashboard/layanan">Layanan</Link>. Checkout tetap di halaman Paket.
          </>
        }
        actions={
          <button type="button" className="btn" onClick={openNew}>
            Tambah paket
          </button>
        }
      />

      <MiniStats
        label="Ringkasan katalog"
        items={[
          { label: 'Total paket', value: products.length },
          { label: 'Harga terendah', value: prices.length ? formatPrice(Math.min(...prices)) : '—' },
          { label: 'Harga tertinggi', value: prices.length ? formatPrice(Math.max(...prices)) : '—' },
          { label: 'Nilai stok katalog', value: formatPrice(catalogValue) },
        ]}
      />

      <FilterBar variant="single" label="Cari paket">
        <SearchField
          id="p-search"
          label="Cari paket"
          value={query}
          onChange={setQuery}
          placeholder="Nama paket atau kategori"
        />
      </FilterBar>

      <DateRangeFilter idPrefix="p" from={range.from} to={range.to} onChange={setRange} />

      <FilterBar label="Filter paket">
        <Field id="p-category-filter" label="Kategori">
          <select
            id="p-category-filter"
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
          >
            {['Semua', ...filterCategoryOptions].map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </Field>
      </FilterBar>

      {products.length === 0 ? (
        <EmptyState
          title="Belum ada paket."
          description="Tambahkan paket agar tampil di halaman Paket."
          action={
            <button type="button" className="btn btn--sm" onClick={openNew}>
              Tambah paket
            </button>
          }
        />
      ) : visible.length === 0 ? (
        <EmptyState
          title="Tidak ada paket yang cocok."
          description="Ubah kata kunci untuk melihat paket lain."
        />
      ) : (
        <DataTable
          label="katalog paket"
          columns={columns}
          rows={visible}
          total={products.length}
          emptyTitle="Belum ada paket."
          emptyDescription="Tambahkan paket agar tampil di halaman Paket."
        />
      )}

      <ModalShell
        ref={dialogRef}
        open={Boolean(draft)}
        labelledBy="product-dialog-title"
        onClose={closeDialog}
      >
        {draft && (
          <form className="modal__form" onSubmit={handleSave}>
            <h2 id="product-dialog-title" className="modal__title">
              {isEditing ? 'Ubah paket' : 'Tambah paket'}
            </h2>

            <FieldGrid>
              <Field id="p-name" label="Nama paket" full>
                <input
                  id="p-name"
                  name="name"
                  type="text"
                  value={draft.name}
                  onChange={(event) => {
                    updateField({ name: event.target.value })
                    setShowNameError(false)
                  }}
                  aria-invalid={showNameError || undefined}
                  aria-describedby={showNameError ? 'p-name-error' : undefined}
                  required
                />
                {showNameError && (
                  <span className="field__error" id="p-name-error">
                    Masukkan nama paket.
                  </span>
                )}
              </Field>

              <Field id="p-category" label="Kategori" hint="Diambil dari nama booth di menu Layanan.">
                <select
                  id="p-category"
                  name="category"
                  value={draft.category}
                  onChange={(event) => updateField({ category: event.target.value })}
                  required
                >
                  {categoryOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </Field>

              <Field id="p-duration" label="Durasi">
                <input
                  id="p-duration"
                  name="duration"
                  type="text"
                  value={draft.duration}
                  onChange={(event) => updateField({ duration: event.target.value })}
                  placeholder="Max 3 hours"
                />
              </Field>

              <Field id="p-eyebrow" label="Label kartu">
                <input
                  id="p-eyebrow"
                  name="eyebrow"
                  type="text"
                  value={draft.eyebrow}
                  onChange={(event) => updateField({ eyebrow: event.target.value })}
                  placeholder="Paling diminati"
                />
              </Field>

              <Field id="p-stock" label="Stok">
                <input
                  id="p-stock"
                  name="stock"
                  type="number"
                  min="0"
                  value={draft.stock}
                  onChange={(event) => updateField({ stock: event.target.value })}
                  required
                />
              </Field>

              <Field id="p-description" label="Deskripsi paket" full>
                <textarea
                  id="p-description"
                  name="description"
                  rows="2"
                  value={draft.description}
                  onChange={(event) => updateField({ description: event.target.value })}
                  placeholder="Penjelasan singkat paket yang tampil di kartu."
                />
              </Field>

              <Field
                id="p-features"
                label="Isi paket (satu per baris)"
                hint={
                  <>
                    Poin keterangan booth dan galeri ada di menu{' '}
                    <Link to="/dashboard/layanan">Layanan</Link>.
                  </>
                }
                full
              >
                <textarea
                  id="p-features"
                  name="features"
                  rows="4"
                  value={draft.featuresText}
                  onChange={(event) => updateField({ featuresText: event.target.value })}
                  placeholder={'1 Operator\n1 Asisten\nUnlimited Print'}
                />
              </Field>

              <Field
                id="p-price"
                label="Harga (Rp)"
                hint="Label harga dibentuk otomatis dari angka ini."
              >
                <input
                  id="p-price"
                  name="price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={draft.price}
                  onChange={(event) => updateField({ price: event.target.value })}
                  required
                />
              </Field>

              <ImageUpload
                id="p-image"
                label="Gambar kartu"
                full
                value={draft.image}
                onChange={(image) => updateField({ image })}
              />
            </FieldGrid>

            <div className="modal__actions">
              <button type="button" className="btn btn--ghost" onClick={closeDialog}>
                Batal
              </button>
              <button type="submit" className="btn">
                {isEditing ? 'Simpan perubahan' : 'Simpan paket'}
              </button>
            </div>
          </form>
        )}
      </ModalShell>

      <DetailDialog
        open={Boolean(detail)}
        title={detail?.name ?? ''}
        eyebrow="Detail paket"
        onClose={() => setDetail(null)}
        sections={[
          {
            title: 'Paket',
            items: detail && [
              { label: 'Kategori', value: detail.category || '—' },
              { label: 'Durasi', value: detail.duration || 'Max 3 hours' },
              { label: 'Label kartu', value: detail.eyebrow || '—' },
              { label: 'Harga', value: formatProductPrice(detail) },
              { label: 'Stok', value: detail.stock },
              { label: 'Deskripsi', value: detail.description || '—' },
              { label: 'Gambar', value: <img className="detail-image" src={detail.image} alt="" /> },
            ],
          },
          {
            title: `Isi paket (${detail?.features?.length ?? 0})`,
            items: (detail?.features ?? []).map((feature, index) => ({
              label: String(index + 1).padStart(2, '0'),
              value: feature,
            })),
            empty: 'Belum ada isi paket.',
          },
        ]}
        actions={[
          {
            label: 'Lihat halaman paket',
            onClick: () => window.open('/paket', '_blank', 'noreferrer'),
          },
        ]}
      />
    </div>
  )
}
