import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../context/StoreContext.jsx'
import { DEFAULT_PRODUCTS } from '../data/products.js'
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

const FALLBACK_IMAGE = DEFAULT_PRODUCTS[0]?.image ?? ''

function slugify(value) {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || `acara-${Date.now()}`
  )
}

const EMPTY = {
  name: '',
  category: '',
  year: '',
  location: '',
  summary: '',
  story: '',
  detailsText: '',
  gallery: [],
  image: '',
}

function toDraft(project) {
  if (!project) return { ...EMPTY, gallery: [] }
  return {
    ...EMPTY,
    ...project,
    detailsText: (project.details ?? []).join('\n'),
    gallery: [...(project.gallery ?? [])],
  }
}

const lines = (value) =>
  String(value ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

export default function ProjectAdmin() {
  const { projects, categories: serviceCategories, saveProject, deleteProject } = useStore()
  const dialogRef = useRef(null)
  const [draft, setDraft] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [showNameError, setShowNameError] = useState(false)
  const [query, setQuery] = useState('')
  const [range, setRange] = useState({ from: '', to: '' })
  const [categoryFilter, setCategoryFilter] = useState('Semua')
  const [locationFilter, setLocationFilter] = useState('Semua')
  const [yearFilter, setYearFilter] = useState('Semua')
  const [detail, setDetail] = useState(null)

  usePageTitle('Kelola Acara')

  const visible = projects.filter(
    (project) =>
      `${project.name} ${project.category ?? ''} ${project.location ?? ''}`
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      inDateRange(dateOf(project), range) &&
      (categoryFilter === 'Semua' || project.category === categoryFilter) &&
      (locationFilter === 'Semua' || project.location === locationFilter) &&
      (yearFilter === 'Semua' || project.year === yearFilter),
  )
  const categoryOptions = Array.from(
    new Set([...serviceCategories.map((item) => item.label), ...projects.map((item) => item.category)]),
  ).filter(Boolean)
  const locationOptions = Array.from(new Set(projects.map((project) => project.location).filter(Boolean)))
  const yearOptions = Array.from(new Set(projects.map((project) => project.year).filter(Boolean))).sort()

  const columns = [
    {
      key: 'name',
      label: 'Acara',
      rowHeader: true,
      render: (project) => (
        <div className="cell-product">
          <img src={project.image} alt="" loading="lazy" />
          <span>{project.name}</span>
        </div>
      ),
    },
    { key: 'category', label: 'Kategori', render: (project) => project.category || '—' },
    { key: 'location', label: 'Lokasi', render: (project) => project.location || '—' },
    { key: 'year', label: 'Tahun', render: (project) => project.year || '—' },
    {
      key: 'action',
      label: 'Aksi',
      render: (project) => (
        <TableActions>
          <DetailButton onClick={() => setDetail(project)} />
          <IconAction
            icon="arrow-right"
            label="Lihat Acara"
            to={`${PUBLIC_PATHS.projects}/${project.id}`}
            target="_blank"
          />
          <IconAction icon="edit" label="Ubah Acara" onClick={() => openEdit(project)} />
          <IconAction
            icon="trash"
            label="Hapus Acara"
            variant="danger"
            onClick={() => handleDelete(project)}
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

  function openEdit(project) {
    setEditingId(project.id)
    setDraft(toDraft(project))
    setShowNameError(false)
  }

  function closeDialog() {
    setEditingId(null)
    setDraft(null)
  }

  function update(patch) {
    setDraft((current) => ({ ...current, ...patch }))
  }

  function handleSave(event) {
    event.preventDefault()
    const name = draft.name.trim()
    if (!name) {
      setShowNameError(true)
      dialogRef.current?.querySelector('#pr-name')?.focus()
      return
    }

    saveProject({
      id: editingId ?? slugify(name),
      name,
      category: draft.category.trim() || 'Photobooth',
      year: draft.year.trim(),
      location: draft.location.trim(),
      summary: draft.summary.trim(),
      story: draft.story.trim(),
      details: lines(draft.detailsText),
      gallery: draft.gallery,
      image: draft.image.trim() || FALLBACK_IMAGE,
      createdAt: draft.createdAt || todayISO(),
      updatedAt: todayISO(),
    })
    closeDialog()
  }

  function handleDelete(project) {
    if (window.confirm(`Hapus Acara “${project.name}”? Tindakan ini tidak bisa dibatalkan.`)) {
      deleteProject(project.id)
    }
  }

  return (
    <div className="page">
      <PageHead
        title="Kelola Acara"
        subtitle="Atur dokumentasi yang tampil di halaman Acara dan beranda. Pengelolaan ini terpisah dari katalog paket."
        actions={
          <div className="row-actions">
            <Link className="btn btn--ghost" to="/proyek" target="_blank">
              Lihat halaman Acara
            </Link>
            <button type="button" className="btn" onClick={openNew}>
              Tambah Acara
            </button>
          </div>
        }
      />

      <MiniStats
        label="Ringkasan Acara"
        items={[
          { label: 'Total Acara', value: projects.length },
          { label: 'Kategori', value: categoryOptions.length },
          { label: 'Lokasi', value: locationOptions.length },
          { label: 'Tahun terbaru', value: yearOptions.at(-1) ?? '—' },
        ]}
      />

      <FilterBar variant="single" label="Cari Acara">
        <SearchField
          id="pr-search"
          label="Cari Acara"
          value={query}
          onChange={setQuery}
          placeholder="Nama, kategori, atau lokasi"
        />
      </FilterBar>

      <DateRangeFilter idPrefix="pr" from={range.from} to={range.to} onChange={setRange} />

      <FilterBar label="Filter Acara">
        <Field id="pr-category-filter" label="Kategori">
          <select
            id="pr-category-filter"
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
          >
            {['Semua', ...categoryOptions].map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </Field>
        <Field id="pr-location-filter" label="Lokasi">
          <select
            id="pr-location-filter"
            value={locationFilter}
            onChange={(event) => setLocationFilter(event.target.value)}
          >
            {['Semua', ...locationOptions].map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </Field>
        <Field id="pr-year-filter" label="Tahun">
          <select
            id="pr-year-filter"
            value={yearFilter}
            onChange={(event) => setYearFilter(event.target.value)}
          >
            {['Semua', ...yearOptions].map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </Field>
      </FilterBar>

      {projects.length === 0 ? (
        <EmptyState
          title="Belum ada Acara."
          description="Tambahkan dokumentasi Acara agar tampil di halaman Acara."
          action={
            <button type="button" className="btn btn--sm" onClick={openNew}>
              Tambah Acara
            </button>
          }
        />
      ) : visible.length === 0 ? (
        <EmptyState
          title="Tidak ada Acara yang cocok."
          description="Ubah kata kunci atau filter untuk melihat Acara lain."
        />
      ) : (
        <DataTable
          label="daftar Acara"
          columns={columns}
          rows={visible}
          total={projects.length}
          emptyTitle="Belum ada Acara."
          emptyDescription="Tambahkan dokumentasi Acara agar tampil di halaman Acara."
        />
      )}

      <ModalShell
        ref={dialogRef}
        open={Boolean(draft)}
        wide
        labelledBy="project-dialog-title"
        onClose={closeDialog}
      >
        {draft && (
          <form className="modal__form" onSubmit={handleSave}>
            <h2 id="project-dialog-title" className="modal__title">
              {editingId ? 'Ubah Acara' : 'Tambah Acara'}
            </h2>

            <FieldGrid>
              <Field id="pr-name" label="Nama Acara" full>
                <input
                  id="pr-name"
                  name="name"
                  type="text"
                  value={draft.name}
                  onChange={(event) => {
                    update({ name: event.target.value })
                    setShowNameError(false)
                  }}
                  aria-invalid={showNameError || undefined}
                  aria-describedby={showNameError ? 'pr-name-error' : undefined}
                  required
                />
                {showNameError && (
                  <span className="field__error" id="pr-name-error">
                    Masukkan nama Acara.
                  </span>
                )}
              </Field>
              <Field id="pr-category" label="Kategori">
                <input
                  id="pr-category"
                  name="category"
                  type="text"
                  list="project-categories"
                  value={draft.category}
                  onChange={(event) => update({ category: event.target.value })}
                  placeholder="Photobooth"
                />
                <datalist id="project-categories">
                  {serviceCategories.map((category) => (
                    <option key={category.slug} value={category.label} />
                  ))}
                </datalist>
              </Field>
              <Field id="pr-location" label="Lokasi">
                <input
                  id="pr-location"
                  name="location"
                  type="text"
                  value={draft.location}
                  onChange={(event) => update({ location: event.target.value })}
                  placeholder="Bandung"
                />
              </Field>
              <Field id="pr-year" label="Tahun">
                <input
                  id="pr-year"
                  name="year"
                  type="text"
                  value={draft.year}
                  onChange={(event) => update({ year: event.target.value })}
                  placeholder="2026"
                />
              </Field>
              <ImageUpload
                id="pr-image"
                label="Gambar utama"
                value={draft.image}
                onChange={(image) => update({ image })}
                full
              />
              <Field id="pr-summary" label="Ringkasan" full>
                <textarea
                  id="pr-summary"
                  name="summary"
                  rows="2"
                  value={draft.summary}
                  onChange={(event) => update({ summary: event.target.value })}
                />
              </Field>
              <Field id="pr-story" label="Ceritanya" full>
                <textarea
                  id="pr-story"
                  name="story"
                  rows="3"
                  value={draft.story}
                  onChange={(event) => update({ story: event.target.value })}
                />
              </Field>
              <Field id="pr-details" label="Detail (satu per baris)" full>
                <textarea
                  id="pr-details"
                  name="details"
                  rows="3"
                  value={draft.detailsText}
                  onChange={(event) => update({ detailsText: event.target.value })}
                />
              </Field>
              <ImageUpload
                id="pr-gallery"
                label="Galeri Acara"
                multiple
                full
                values={draft.gallery}
                onValuesChange={(gallery) => update({ gallery })}
              />
            </FieldGrid>

            <div className="modal__actions">
              <button type="button" className="btn btn--ghost" onClick={closeDialog}>
                Batal
              </button>
              <button type="submit" className="btn">
                {editingId ? 'Simpan perubahan' : 'Simpan Acara'}
              </button>
            </div>
          </form>
        )}
      </ModalShell>

      <DetailDialog
        open={Boolean(detail)}
        title={detail?.name ?? ''}
        eyebrow="Detail Acara"
        onClose={() => setDetail(null)}
        sections={[
          {
            title: 'Dokumentasi',
            items: detail && [
              { label: 'Kategori', value: detail.category || '—' },
              { label: 'Tahun', value: detail.year || '—' },
              { label: 'Lokasi', value: detail.location || '—' },
              { label: 'Ringkasan', value: detail.summary || '—' },
              { label: 'Cerita', value: detail.story || '—' },
              { label: 'Sampul', value: <img className="detail-image" src={detail.image} alt="" /> },
            ],
          },
          {
            title: `Detail acara (${detail?.details?.length ?? 0})`,
            items: (detail?.details ?? []).map((item, index) => ({
              label: `Detail ${index + 1}`,
              value: item,
            })),
            empty: 'Belum ada detail acara.',
          },
          {
            title: `Galeri (${detail?.gallery?.length ?? 0})`,
            items: (detail?.gallery ?? []).map((url, index) => ({
              label: `Gambar ${index + 1}`,
              value: <img className="detail-image" src={url} alt="" loading="lazy" />,
            })),
            empty: 'Belum ada gambar galeri.',
          },
        ]}
        actions={
          detail
            ? [
                {
                  label: 'Lihat halaman publik',
                  onClick: () => window.open(`/proyek/${detail.id}`, '_blank', 'noreferrer'),
                },
              ]
            : []
        }
      />
    </div>
  )
}
