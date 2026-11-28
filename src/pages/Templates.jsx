import { useRef, useState } from 'react'
import { useStore } from '../context/StoreContext.jsx'
import { waLink } from '../data/brand.js'
import {
  TEMPLATE_TYPES,
  buildTemplateContext,
  defaultTemplate,
  renderTemplate,
} from '../data/templates.js'
import usePageTitle from '../hooks/usePageTitle.js'
import EmptyState from '../components/EmptyState.jsx'
import DataTable from '../components/DataTable.jsx'
import DateRangeFilter from '../components/DateRangeFilter.jsx'
import DetailDialog from '../components/DetailDialog.jsx'
import DetailButton from '../components/DetailButton.jsx'
import Field from '../components/Field.jsx'
import IconAction from '../components/IconAction.jsx'
import FieldGrid from '../components/FieldGrid.jsx'
import FilterBar from '../components/FilterBar.jsx'
import MiniStats from '../components/MiniStats.jsx'
import ModalShell from '../components/ModalShell.jsx'
import PageHead from '../components/PageHead.jsx'
import SearchField from '../components/SearchField.jsx'
import TableActions from '../components/TableActions.jsx'
import { copyText } from '../utils/clipboard.js'
import { dateOf, inDateRange, todayISO } from '../utils/filters.js'

const EMPTY = { type: 'invoice', title: '', body: '', isDefault: false, createdAt: '' }
const PLACEHOLDERS = [
  '{{nama}}',
  '{{id}}',
  '{{paket}}',
  '{{tanggal}}',
  '{{lokasi}}',
  '{{total}}',
  '{{dp}}',
  '{{pelunasan}}',
  '{{bank}}',
  '{{rekening}}',
  '{{atas_nama}}',
  '{{wa}}',
]

function newTemplateId() {
  return `tpl-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`
}

function typeLabel(value) {
  return TEMPLATE_TYPES.find((item) => item.value === value)?.label ?? value
}

export default function Templates() {
  const { templates, saveTemplate, deleteTemplate, orders, settings } = useStore()
  const dialogRef = useRef(null)
  const [draft, setDraft] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [showTitleError, setShowTitleError] = useState(false)
  const [previewId, setPreviewId] = useState('')
  const [copied, setCopied] = useState(false)
  const [query, setQuery] = useState('')
  const [range, setRange] = useState({ from: '', to: '' })
  const [typeFilter, setTypeFilter] = useState('Semua')
  const [defaultFilter, setDefaultFilter] = useState('Semua')
  const [detail, setDetail] = useState(null)

  usePageTitle('Template')

  const visible = templates.filter((template) => {
    const text = `${template.title} ${template.body ?? ''}`.toLowerCase()
    const matchesType = typeFilter === 'Semua' || template.type === typeFilter
    const matchesDefault =
      defaultFilter === 'Semua' ||
      (defaultFilter === 'Default' ? Boolean(template.isDefault) : !template.isDefault)
    return (
      text.includes(query.toLowerCase()) &&
      matchesType &&
      matchesDefault &&
      inDateRange(dateOf(template), range)
    )
  })

  const columns = [
    { key: 'title', label: 'Judul', rowHeader: true, render: (template) => template.title },
    { key: 'type', label: 'Jenis', render: (template) => typeLabel(template.type) },
    {
      key: 'isDefault',
      label: 'Default',
      render: (template) => (template.isDefault ? 'Ya' : '—'),
    },
    {
      key: 'action',
      label: 'Aksi',
      render: (template) => (
        <TableActions>
          <DetailButton onClick={() => setDetail(template)} />
          <IconAction
            icon="image"
            label="Pratinjau template"
            onClick={() => setPreviewId(template.id)}
          />
          <IconAction icon="edit" label="Ubah template" onClick={() => openEdit(template)} />
          <IconAction
            icon="trash"
            label="Hapus template"
            variant="danger"
            onClick={() => handleDelete(template)}
          />
        </TableActions>
      ),
    },
  ]

  const selected =
    templates.find((template) => template.id === previewId) ??
    defaultTemplate(templates, 'invoice') ??
    templates[0]
  const context = buildTemplateContext(orders[0] ?? {}, settings)
  const rendered = renderTemplate(selected?.body, context)

  function openNew() {
    setEditingId(null)
    setDraft({ ...EMPTY })
    setShowTitleError(false)
  }

  function openEdit(template) {
    setEditingId(template.id)
    setDraft({ ...template })
    setShowTitleError(false)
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
    const form = event.currentTarget
    if (!form.checkValidity()) {
      form.querySelector(':invalid')?.focus()
      return
    }
    if (!draft.title.trim()) {
      setShowTitleError(true)
      dialogRef.current?.querySelector('#t-title')?.focus()
      return
    }

    saveTemplate({
      id: editingId ?? newTemplateId(),
      type: draft.type,
      title: draft.title.trim(),
      body: draft.body.trim(),
      isDefault: Boolean(draft.isDefault),
      createdAt: draft.createdAt || todayISO(),
      updatedAt: todayISO(),
    })
    closeDialog()
  }

  function handleDelete(template) {
    if (window.confirm(`Hapus template “${template.title}”?`)) {
      deleteTemplate(template.id)
      if (previewId === template.id) setPreviewId('')
    }
  }

  async function handleCopy() {
    if (!selected) return
    try {
      setCopied(await copyText(rendered))
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="page">
      <PageHead
        eyebrow="Dokumen pesanan"
        title="Template"
        subtitle="Kelola catatan invoice dan pesan WhatsApp. Template bisa dipakai saat mengubah pesanan dan muncul di invoice A4."
        actions={
          <button type="button" className="btn" onClick={openNew}>
            Tambah template
          </button>
        }
      />

      <section className="panel template-help" aria-label="Placeholder template">
        <h2 className="panel__title">Placeholder yang tersedia</h2>
        <p className="panel__note">
          Tulis placeholder di dalam teks template; nilainya diisi otomatis dari data pesanan.
        </p>
        <ul className="tag-list">
          {PLACEHOLDERS.map((placeholder) => (
            <li key={placeholder}>
              <code>{placeholder}</code>
            </li>
          ))}
        </ul>
      </section>

      <MiniStats
        label="Ringkasan template"
        items={[
          { label: 'Total template', value: templates.length },
          {
            label: 'Catatan invoice',
            value: templates.filter((template) => template.type === 'invoice').length,
          },
          {
            label: 'Pesan WhatsApp',
            value: templates.filter((template) => template.type === 'whatsapp').length,
          },
          {
            label: 'Template default',
            value: templates.filter((template) => template.isDefault).length,
          },
        ]}
      />

      <FilterBar variant="single" label="Cari template">
        <SearchField
          id="t-search"
          label="Cari template"
          value={query}
          onChange={setQuery}
          placeholder="Judul atau isi template"
        />
      </FilterBar>

      <DateRangeFilter idPrefix="t" from={range.from} to={range.to} onChange={setRange} />

      <FilterBar label="Filter template">
        <Field id="t-type-filter" label="Jenis template">
          <select
            id="t-type-filter"
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
          >
            <option value="Semua">Semua</option>
            {TEMPLATE_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </Field>
        <Field id="t-default-filter" label="Status">
          <select
            id="t-default-filter"
            value={defaultFilter}
            onChange={(event) => setDefaultFilter(event.target.value)}
          >
            {['Semua', 'Default', 'Bukan default'].map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </Field>
      </FilterBar>

      {templates.length === 0 ? (
        <EmptyState
          title="Belum ada template."
          description="Tambahkan template catatan invoice atau pesan WhatsApp."
          action={
            <button type="button" className="btn btn--sm" onClick={openNew}>
              Tambah template
            </button>
          }
        />
      ) : visible.length === 0 ? (
        <EmptyState
          title="Tidak ada template yang cocok."
          description="Ubah kata kunci atau filter untuk melihat template lain."
        />
      ) : (
        <DataTable
          label="daftar template"
          columns={columns}
          rows={visible}
          total={templates.length}
          emptyTitle="Belum ada template."
          emptyDescription="Tambahkan template catatan invoice atau pesan WhatsApp."
        />
      )}

      {selected && (
        <section className="panel template-preview" aria-labelledby="template-preview-title">
          <h2 className="panel__title" id="template-preview-title">
            Pratinjau
          </h2>
          <FieldGrid>
            <Field id="t-preview" label="Template">
              <select
                id="t-preview"
                name="preview"
                value={selected.id}
                onChange={(event) => setPreviewId(event.target.value)}
              >
                {templates.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.title} — {typeLabel(template.type)}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="t-preview-body" label="Hasil dengan data pesanan contoh" full>
              <textarea
                id="t-preview-body"
                name="previewBody"
                rows="5"
                value={rendered}
                readOnly
              />
            </Field>
          </FieldGrid>
          <div className="panel__actions">
            <button type="button" className="btn btn--ghost btn--sm" onClick={handleCopy}>
              Salin teks
            </button>
            {selected.type === 'whatsapp' && (
              <a
                className="btn btn--sm"
                href={waLink(rendered)}
                target="_blank"
                rel="noreferrer"
              >
                Kirim via WhatsApp
              </a>
            )}
            {copied && (
              <span className="saved-flag" role="status" aria-live="polite">
                Tersalin
              </span>
            )}
          </div>
        </section>
      )}

      <ModalShell
        ref={dialogRef}
        open={Boolean(draft)}
        wide
        labelledBy="template-dialog-title"
        onClose={closeDialog}
      >
        {draft && (
          <form className="modal__form" onSubmit={handleSave}>
            <h2 id="template-dialog-title" className="modal__title">
              {editingId ? 'Ubah template' : 'Tambah template'}
            </h2>

            <FieldGrid>
              <Field id="t-type" label="Jenis">
                <select
                  id="t-type"
                  name="type"
                  value={draft.type}
                  onChange={(event) => update({ type: event.target.value })}
                  required
                >
                  {TEMPLATE_TYPES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id="t-title" label="Judul template">
                <input
                  id="t-title"
                  name="title"
                  type="text"
                  value={draft.title}
                  onChange={(event) => {
                    update({ title: event.target.value })
                    setShowTitleError(false)
                  }}
                  aria-invalid={showTitleError || undefined}
                  aria-describedby={showTitleError ? 't-title-error' : undefined}
                  required
                />
                {showTitleError && (
                  <span className="field__error" id="t-title-error">
                    Masukkan judul template.
                  </span>
                )}
              </Field>
              <Field id="t-body" label="Isi template" full>
                <textarea
                  id="t-body"
                  name="body"
                  rows="6"
                  value={draft.body}
                  onChange={(event) => update({ body: event.target.value })}
                  placeholder="Halo {{nama}}, pesanan {{id}} sudah kami terima."
                  required
                />
              </Field>
              <Field as="label" htmlFor="t-default" full className="switch">
                <input
                  id="t-default"
                  name="isDefault"
                  type="checkbox"
                  checked={Boolean(draft.isDefault)}
                  onChange={(event) => update({ isDefault: event.target.checked })}
                />
                <span>Jadikan template default untuk jenis ini</span>
              </Field>
            </FieldGrid>

            <div className="modal__actions">
              <button type="button" className="btn btn--ghost" onClick={closeDialog}>
                Batal
              </button>
              <button type="submit" className="btn">
                {editingId ? 'Simpan perubahan' : 'Simpan template'}
              </button>
            </div>
          </form>
        )}
      </ModalShell>

      <DetailDialog
        open={Boolean(detail)}
        title={detail?.title ?? ''}
        eyebrow={detail?.type === 'whatsapp' ? 'Detail chat template' : 'Detail template'}
        onClose={() => setDetail(null)}
        sections={[
          {
            title: 'Template',
            items: detail && [
              { label: 'Jenis', value: typeLabel(detail.type) },
              { label: 'Default', value: detail.isDefault ? 'Ya' : 'Tidak' },
              { label: 'Isi mentah', value: <pre className="detail-chat">{detail.body || '—'}</pre> },
            ],
          },
          {
            title: detail?.type === 'whatsapp' ? 'Pratinjau chat' : 'Hasil dengan data contoh',
            items: detail
              ? [
                  {
                    label: detail.type === 'whatsapp' ? 'Pesan terkirim' : 'Catatan invoice',
                    value: (
                      <pre className={`detail-chat${detail.type === 'whatsapp' ? ' detail-chat--wa' : ''}`}>
                        {renderTemplate(detail.body, context)}
                      </pre>
                    ),
                  },
                ]
              : [],
          },
        ]}
        actions={
          detail?.type === 'whatsapp'
            ? [
                {
                  label: 'Kirim via WhatsApp',
                  onClick: () =>
                    window.open(waLink(renderTemplate(detail.body, context)), '_blank', 'noreferrer'),
                },
              ]
            : []
        }
      />
    </div>
  )
}
