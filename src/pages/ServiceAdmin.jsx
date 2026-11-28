import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../context/StoreContext.jsx'
import { CATEGORY_IDS } from '../data/categories.js'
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
import { PUBLIC_PATHS } from '../routes/paths.js'
import { dateOf, inDateRange, todayISO } from '../utils/filters.js'

const FALLBACK_IMAGE =
  '/assets/home/apple-homeview/a/promo_apple_homeview_animated__2tawhzlcoaau_large.jpg'

function slugify(value) {
  return (
    String(value)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || `layanan-${Date.now()}`
  )
}

const EMPTY_DRAFT = {
  label: '',
  slug: '',
  eyebrow: '',
  description: '',
  image: '',
  gallery: [],
  pointsText: '',
  packageIds: [],
}

function toDraft(category) {
  if (!category) return { ...EMPTY_DRAFT, gallery: [], packageIds: [] }
  return {
    ...EMPTY_DRAFT,
    ...category,
    gallery: [...(category.gallery ?? [])],
    pointsText: (category.points ?? [])
      .map((point) => `${point.title}${point.text ? ` | ${point.text}` : ''}`)
      .join('\n'),
    packageIds: [...(category.packageIds ?? [])],
  }
}

export default function ServiceAdmin() {
  const { categories, products, saveCategory, deleteCategory } = useStore()
  const dialogRef = useRef(null)
  const [draft, setDraft] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [showLabelError, setShowLabelError] = useState(false)
  const [showSlugError, setShowSlugError] = useState(false)
  const [query, setQuery] = useState('')
  const [range, setRange] = useState({ from: '', to: '' })
  const [orderBy, setOrderBy] = useState('Terbaru')
  const [detail, setDetail] = useState(null)

  usePageTitle('Kelola layanan')

  const isEditing = Boolean(editingId)
  const visible = categories
    .filter(
      (category) =>
        `${category.label} ${category.slug} ${category.description ?? ''}`
          .toLowerCase()
          .includes(query.toLowerCase()) && inDateRange(dateOf(category), range),
    )
    .slice()
    .sort((a, b) =>
      orderBy === 'Nama A–Z'
        ? String(a.label).localeCompare(String(b.label))
        : String(dateOf(b)).localeCompare(String(dateOf(a))),
    )
  const totalPoints = categories.reduce((sum, item) => sum + (item.points?.length ?? 0), 0)

  const columns = [
    {
      key: 'label',
      label: 'Layanan',
      rowHeader: true,
      render: (category) => (
        <div className="cell-product">
          <img src={category.image} alt="" loading="lazy" />
          <span>{category.label}</span>
        </div>
      ),
    },
    { key: 'slug', label: 'Slug', render: (category) => `/kategori/${category.slug}` },
    { key: 'eyebrow', label: 'Keterangan atas', render: (category) => category.eyebrow || '—' },
    { key: 'points', label: 'Poin', render: (category) => category.points?.length ?? 0 },
    { key: 'packages', label: 'Paket', render: (category) => category.packageIds?.length ?? 0 },
    {
      key: 'action',
      label: 'Aksi',
      render: (category) => (
        <TableActions>
          <DetailButton onClick={() => setDetail(category)} />
          <IconAction
            icon="arrow-right"
            label="Lihat layanan"
            to={`${PUBLIC_PATHS.categories}/${category.slug}`}
            target="_blank"
          />
          <IconAction icon="edit" label="Ubah layanan" onClick={() => openEdit(category)} />
          <IconAction
            icon="trash"
            label="Hapus layanan"
            variant="danger"
            onClick={() => handleDelete(category)}
          />
        </TableActions>
      ),
    },
  ]

  function openNew() {
    setEditingId(null)
    setDraft(toDraft(null))
    setShowLabelError(false)
    setShowSlugError(false)
  }

  function openEdit(category) {
    setEditingId(category.id)
    setDraft(toDraft(category))
    setShowLabelError(false)
    setShowSlugError(false)
  }

  function closeDialog() {
    setEditingId(null)
    setDraft(null)
  }

  function updateField(patch) {
    setDraft((d) => ({ ...d, ...patch }))
  }

  function togglePackage(id) {
    setDraft((d) => ({
      ...d,
      packageIds: d.packageIds.includes(id)
        ? d.packageIds.filter((item) => item !== id)
        : [...d.packageIds, id],
    }))
  }

  function handleSave(event) {
    event.preventDefault()
    const label = draft.label.trim()
    const slug = isEditing ? draft.slug.trim() : slugify(draft.label)

    if (!label) {
      setShowLabelError(true)
      dialogRef.current?.querySelector('#s-label')?.focus()
      return
    }
    if (categories.some((item) => item.slug === slug && item.id !== editingId)) {
      setShowSlugError(true)
      return
    }

    saveCategory({
      id: editingId ?? slug,
      slug,
      createdAt: draft.createdAt || todayISO(),
      updatedAt: todayISO(),
      label,
      eyebrow: draft.eyebrow.trim(),
      description: draft.description.trim(),
      image: draft.image.trim() || FALLBACK_IMAGE,
      gallery: draft.gallery,
      points: draft.pointsText
        .split('\n')
        .map((line) => {
          const [title, ...rest] = line.split('|')
          return { title: title.trim(), text: rest.join('|').trim() }
        })
        .filter((point) => point.title || point.text),
      packageIds: draft.packageIds,
    })
    closeDialog()
  }

  function handleDelete(category) {
    if (window.confirm(`Hapus layanan “${category.label}”? Tindakan ini tidak bisa dibatalkan.`)) {
      deleteCategory(category.id)
    }
  }

  return (
    <div className="page">
      <PageHead
        eyebrow="Konten publik"
        title="Kelola layanan"
        subtitle="Atur keterangan tiga booth yang tampil di Beranda, Layanan, dan footer. Paket dan harga tetap dikelola terpisah di menu Kelola paket."
        actions={
          <button type="button" className="btn" onClick={openNew}>
            Tambah layanan
          </button>
        }
      />

      <MiniStats
        label="Ringkasan layanan"
        items={[
          { label: 'Total layanan', value: categories.length },
          {
            label: 'Booth utama',
            value: categories.filter((item) => CATEGORY_IDS.includes(item.id)).length,
          },
          { label: 'Total poin keterangan', value: totalPoints },
          {
            label: 'Layanan tambahan',
            value: categories.filter((item) => !CATEGORY_IDS.includes(item.id)).length,
          },
        ]}
      />

      <FilterBar variant="single" label="Cari layanan">
        <SearchField
          id="s-search"
          label="Cari layanan"
          value={query}
          onChange={setQuery}
          placeholder="Nama, slug, atau keterangan"
        />
      </FilterBar>

      <DateRangeFilter idPrefix="s" from={range.from} to={range.to} onChange={setRange} />

      <FilterBar label="Urutan layanan">
        <Field id="s-order" label="Urutkan">
          <select id="s-order" value={orderBy} onChange={(event) => setOrderBy(event.target.value)}>
            <option>Terbaru</option>
            <option>Nama A–Z</option>
          </select>
        </Field>
      </FilterBar>

      {categories.length === 0 ? (
        <EmptyState
          title="Belum ada layanan."
          description="Tambahkan keterangan booth agar tampil di halaman Layanan."
          action={
            <button type="button" className="btn btn--sm" onClick={openNew}>
              Tambah layanan
            </button>
          }
        />
      ) : visible.length === 0 ? (
        <EmptyState
          title="Tidak ada layanan yang cocok."
          description="Ubah kata kunci untuk melihat layanan lain."
        />
      ) : (
        <DataTable
          label="daftar layanan"
          columns={columns}
          rows={visible}
          total={categories.length}
          emptyTitle="Belum ada layanan."
          emptyDescription="Tambahkan keterangan booth agar tampil di halaman Layanan."
        />
      )}

      <ModalShell
        ref={dialogRef}
        open={Boolean(draft)}
        wide
        labelledBy="service-dialog-title"
        onClose={closeDialog}
      >
        {draft && (
          <form className="modal__form" onSubmit={handleSave}>
            <h2 id="service-dialog-title" className="modal__title">
              {isEditing ? 'Ubah layanan' : 'Tambah layanan'}
            </h2>

            <FieldGrid>
              <Field id="s-label" label="Nama layanan" full>
                <input
                  id="s-label"
                  name="label"
                  type="text"
                  value={draft.label}
                  onChange={(event) => {
                    updateField({ label: event.target.value })
                    setShowLabelError(false)
                  }}
                  aria-invalid={showLabelError || undefined}
                  aria-describedby={showLabelError ? 's-label-error' : undefined}
                  required
                />
                {showLabelError && (
                  <span className="field__error" id="s-label-error">
                    Masukkan nama layanan.
                  </span>
                )}
              </Field>
              <Field id="s-slug" label="Slug halaman">
                <input
                  id="s-slug"
                  name="slug"
                  type="text"
                  value={isEditing ? draft.slug : slugify(draft.label)}
                  onChange={(event) => {
                    updateField({ slug: event.target.value })
                    setShowSlugError(false)
                  }}
                  disabled={isEditing}
                  aria-invalid={showSlugError || undefined}
                  aria-describedby={showSlugError ? 's-slug-error' : undefined}
                />
                {showSlugError && (
                  <span className="field__error" id="s-slug-error">
                    Slug ini sudah dipakai layanan lain.
                  </span>
                )}
              </Field>
              <Field id="s-eyebrow" label="Keterangan atas">
                <input
                  id="s-eyebrow"
                  name="eyebrow"
                  type="text"
                  value={draft.eyebrow}
                  onChange={(event) => updateField({ eyebrow: event.target.value })}
                  placeholder="Keterangan photobooth"
                />
              </Field>
              <Field id="s-description" label="Deskripsi layanan" full>
                <textarea
                  id="s-description"
                  name="description"
                  rows="3"
                  value={draft.description}
                  onChange={(event) => updateField({ description: event.target.value })}
                  placeholder="Penjelasan singkat tentang booth ini."
                />
              </Field>
              <ImageUpload
                id="s-image"
                label="Gambar utama"
                full
                value={draft.image}
                onChange={(image) => updateField({ image })}
              />
              <ImageUpload
                id="s-gallery"
                label="Galeri booth"
                multiple
                full
                values={draft.gallery}
                onValuesChange={(gallery) => updateField({ gallery })}
              />
              <Field
                id="s-points"
                label="Poin keterangan (satu per baris)"
                hint="Pisahkan judul dan isi dengan tanda pipa ( | )."
                full
              >
                <textarea
                  id="s-points"
                  name="points"
                  rows="5"
                  value={draft.pointsText}
                  onChange={(event) => updateField({ pointsText: event.target.value })}
                  placeholder={'Unlimited Print. | Cetak foto sepuasnya.\nMax 3 hours. | Sesi selama tiga jam.'}
                />
              </Field>
            </FieldGrid>

            <fieldset className="repeat field--full">
              <legend className="repeat__legend">Paket terkait</legend>
              <p className="repeat__note">
                Pilih paket yang ditautkan dari halaman keterangan booth. Checkout tetap di /paket.
              </p>
              <div className="service-packages">
                {products.map((product) => (
                  <label key={product.id} className="service-package">
                    <input
                      type="checkbox"
                      name={`package-${product.id}`}
                      checked={draft.packageIds.includes(product.id)}
                      onChange={() => togglePackage(product.id)}
                    />
                    <span>{product.name}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="modal__actions">
              <button type="button" className="btn btn--ghost" onClick={closeDialog}>
                Batal
              </button>
              <button type="submit" className="btn">
                {isEditing ? 'Simpan perubahan' : 'Simpan layanan'}
              </button>
            </div>
          </form>
        )}
      </ModalShell>

      <DetailDialog
        open={Boolean(detail)}
        title={detail?.label ?? ''}
        eyebrow="Detail layanan"
        onClose={() => setDetail(null)}
        sections={[
          {
            title: 'Konten booth',
            items: detail && [
              { label: 'Slug', value: `/kategori/${detail.slug}` },
              { label: 'Keterangan atas', value: detail.eyebrow || '—' },
              { label: 'Deskripsi', value: detail.description || '—' },
              { label: 'Gambar utama', value: <img className="detail-image" src={detail.image} alt="" /> },
            ],
          },
          {
            title: `Poin keterangan (${detail?.points?.length ?? 0})`,
            items: (detail?.points ?? []).map((point) => ({
              label: point.title,
              value: point.text || '—',
            })),
            empty: 'Belum ada poin keterangan.',
          },
          {
            title: `Galeri (${detail?.gallery?.length ?? 0})`,
            items: (detail?.gallery ?? []).map((url, index) => ({
              label: `Gambar ${index + 1}`,
              value: <img className="detail-image" src={url} alt="" loading="lazy" />,
            })),
            empty: 'Belum ada gambar galeri.',
          },
          {
            title: 'Paket terkait',
            items: (detail?.packageIds ?? []).map((id) => ({
              label: products.find((product) => product.id === id)?.name ?? id,
              value: 'Tersedia di /paket',
            })),
            empty: 'Belum ada paket yang ditautkan.',
          },
        ]}
        actions={
          detail
            ? [
                {
                  label: 'Lihat halaman publik',
                  onClick: () => window.open(`/kategori/${detail.slug}`, '_blank', 'noreferrer'),
                },
              ]
            : []
        }
      />
    </div>
  )
}
