import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../context/StoreContext.jsx'
import usePageTitle from '../hooks/usePageTitle.js'
import Field from '../components/Field.jsx'
import FilterBar from '../components/FilterBar.jsx'
import Icon from '../components/Icon.jsx'
import PageHead from '../components/PageHead.jsx'
import { DASHBOARD_PATHS as D, dashboardPath, projectPath } from '../routes/paths.js'

const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
const KIND_LABELS = {
  order: 'Pesanan',
  expense: 'Pengeluaran',
  event: 'Acara',
}

function isoOf(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function parseISO(value) {
  const [year, month, day] = String(value ?? '')
    .split('-')
    .map(Number)
  if (!year || !month || !day) return new Date()
  return new Date(year, month - 1, day)
}

function monthLabel(monthDate) {
  return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(monthDate)
}

function eventDay(project) {
  if (project?.createdAt) return String(project.createdAt).slice(0, 10)
  if (project?.year) return `${String(project.year).padStart(4, '0')}-01-01`
  return ''
}

export default function Calendar() {
  const { orders, expenses, projects } = useStore()
  const today = isoOf(new Date())
  const [cursor, setCursor] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const [selected, setSelected] = useState(today)
  const [kindFilter, setKindFilter] = useState('Semua')

  usePageTitle('Kalender')

  const items = useMemo(() => {
    const fromOrders = orders
      .filter((order) => Boolean(order.date))
      .map((order) => ({
        id: `order-${order.id}`,
        kind: 'order',
        date: String(order.date).slice(0, 10),
        title: order.id,
        detail: order.customer?.name || 'Pemesan',
        to: dashboardPath(D.orders),
      }))
    const fromExpenses = expenses
      .filter((expense) => Boolean(expense.date))
      .map((expense) => ({
        id: `expense-${expense.id}`,
        kind: 'expense',
        date: String(expense.date).slice(0, 10),
        title: expense.label,
        detail: expense.category || 'Pengeluaran',
        to: dashboardPath(D.finance),
      }))
    const fromProjects = projects
      .map((project) => ({ project, day: eventDay(project) }))
      .filter((item) => Boolean(item.day))
      .map(({ project, day }) => ({
        id: `event-${project.id}`,
        kind: 'event',
        date: day,
        title: project.name,
        detail: project.location || project.category || 'Acara',
        to: projectPath(project.id),
      }))
    return [...fromOrders, ...fromExpenses, ...fromProjects].filter(
      (item) => kindFilter === 'Semua' || item.kind === kindFilter,
    )
  }, [orders, expenses, projects, kindFilter])

  const byDate = useMemo(() => {
    const map = new Map()
    for (const item of items) {
      const list = map.get(item.date) ?? []
      list.push(item)
      map.set(item.date, list)
    }
    return map
  }, [items])

  const weeks = useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1)
    const offset = (first.getDay() + 6) % 7
    const start = new Date(first.getFullYear(), first.getMonth(), 1 - offset)
    return Array.from({ length: 6 }, (_, week) =>
      Array.from({ length: 7 }, (_, day) => {
        const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + week * 7 + day)
        return { iso: isoOf(date), date }
      }),
    )
  }, [cursor])

  const agenda = byDate.get(selected) ?? []

  function shiftMonth(delta) {
    setCursor((current) => new Date(current.getFullYear(), current.getMonth() + delta, 1))
  }

  return (
    <div className="page">
      <PageHead
        eyebrow="Dashboard"
        title="Kalender"
        subtitle="Pesanan, pengeluaran, dan Acara dalam satu tampilan bulanan. Pilih tanggal untuk melihat rinciannya."
        actions={
          <Link className="btn btn--ghost" to={dashboardPath(D.orders)}>
            Lihat pesanan
          </Link>
        }
      />

      <FilterBar label="Filter kalender">
        <Field id="cal-kind" label="Jenis">
          <select
            id="cal-kind"
            value={kindFilter}
            onChange={(event) => setKindFilter(event.target.value)}
          >
            {['Semua', ...Object.keys(KIND_LABELS)].map((kind) => (
              <option key={kind} value={kind}>
                {kind === 'Semua' ? kind : KIND_LABELS[kind]}
              </option>
            ))}
          </select>
        </Field>
      </FilterBar>

      <div className="cal-head">
        <h2 className="cal-head__title" aria-live="polite">
          {monthLabel(cursor)}
        </h2>
        <div className="cal-nav">
          <button type="button" className="btn btn--sm btn--ghost" onClick={() => shiftMonth(-1)}>
            <Icon name="arrow-left" size={14} />
            Sebelumnya
          </button>
          <button
            type="button"
            className="btn btn--sm btn--ghost"
            onClick={() => {
              const now = new Date()
              setCursor(new Date(now.getFullYear(), now.getMonth(), 1))
              setSelected(today)
            }}
          >
            Hari ini
          </button>
          <button type="button" className="btn btn--sm btn--ghost" onClick={() => shiftMonth(1)}>
            Berikutnya
            <Icon name="arrow-right" size={14} />
          </button>
        </div>
      </div>

      <div className="cal-weekdays" aria-hidden="true">
        {WEEKDAYS.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>

      <div className="cal-grid" role="grid" aria-label={`Kalender ${monthLabel(cursor)}`}>
        {weeks.flat().map(({ iso, date }) => {
          const dayItems = byDate.get(iso) ?? []
          const muted = date.getMonth() !== cursor.getMonth()
          return (
            <button
              key={iso}
              type="button"
              role="gridcell"
              aria-selected={selected === iso}
              className={[
                'cal-day',
                muted ? 'cal-day--muted' : '',
                iso === today ? 'cal-day--today' : '',
                selected === iso ? 'cal-day--selected' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => setSelected(iso)}
            >
              <span className="cal-day__num">{date.getDate()}</span>
              <span className="cal-day__dots" aria-hidden="true">
                {dayItems.slice(0, 6).map((item) => (
                  <span key={item.id} className={`cal-dot cal-dot--${item.kind}`} />
                ))}
              </span>
              <span className="visually-hidden">
                {dayItems.length ? `${dayItems.length} catatan` : 'Tidak ada catatan'}
              </span>
            </button>
          )
        })}
      </div>

      <section className="cal-agenda" aria-labelledby="cal-agenda-title">
        <h2 id="cal-agenda-title">
          {new Intl.DateTimeFormat('id-ID', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          }).format(parseISO(selected))}
        </h2>
        <p className="panel__note">
          {agenda.length
            ? `${agenda.length} catatan pada tanggal ini.`
            : 'Tidak ada catatan pada tanggal ini.'}
        </p>
        {agenda.length > 0 && (
          <ul>
            {agenda.map((item) => (
              <li key={item.id}>
                <span className={`cal-agenda__kind cal-agenda__kind--${item.kind}`}>
                  {KIND_LABELS[item.kind]}
                </span>
                <strong>{item.title}</strong>
                <span>{item.detail}</span>
                <Link
                  className="btn btn--sm btn--ghost"
                  to={item.to}
                  aria-label={`Buka ${KIND_LABELS[item.kind]} ${item.title}`}
                  title={`Buka ${KIND_LABELS[item.kind]} ${item.title}`}
                >
                  Buka
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
