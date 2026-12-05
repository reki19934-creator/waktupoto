import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useStore } from '../context/StoreContext.jsx'
import { DASHBOARD_PATHS as D, PUBLIC_PATHS as P } from '../routes/paths.js'

// Tiap jenis konten punya menu sendiri: layanan, paket, dan Acara tidak digabung.
const NAV_GROUPS = [
  {
    label: 'Menu utama',
    items: [
      { label: 'Ringkasan', to: D.root, end: true },
      { label: 'Pesanan', to: D.orders, pending: true },
    ],
  },
  {
    label: 'Data & keuangan',
    items: [
      { label: 'Klien', to: D.clients },
      { label: 'Keuangan', to: D.finance },
      { label: 'Kalender', to: D.calendar },
    ],
  },
  {
    label: 'Kelola konten',
    items: [
      { label: 'Layanan', to: D.services },
      { label: 'Kelola paket', to: D.packages },
      { label: 'Kelola Acara', to: D.projects },
      { label: 'Link Acara Pengantin', to: D.eventLinks },
      { label: 'Linktree', to: D.linktree },
      { label: 'Template', to: D.templates },
    ],
  },
  {
    label: 'Akun',
    items: [
      { label: 'Profil', to: D.profile },
      { label: 'Pengaturan', to: D.settings },
    ],
  },
]

export default function DashboardLayout() {
  const { auth, logout, orders, settings } = useStore()
  const navigate = useNavigate()
  const pending = settings.notifications
    ? orders.filter((order) => order.status === 'Menunggu').length
    : 0

  function handleSignOut() {
    logout()
    navigate(P.home, { replace: true })
  }

  const initials = String(auth.user?.name ?? 'Admin')
    .split(' ')
    .map((word) => word[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <div className="dash">
      <aside className="dash__side" aria-label="Dashboard">
        <div className="dash__user">
          <span className="dash__avatar" aria-hidden="true">
            {initials}
          </span>
          <span className="dash__user-text">
            <span className="dash__user-name">{auth.user?.name ?? 'Admin'}</span>
            <span className="dash__user-email">{auth.user?.email ?? '—'}</span>
          </span>
        </div>

        <nav className="dash__nav" aria-label="Menu dashboard">
          {NAV_GROUPS.map((group) => (
            <div className="dash__nav-group" key={group.label}>
              <p className="dash__nav-label">{group.label}</p>
              <ul>
                {group.items.map((section) => (
                  <li key={section.to}>
                    <NavLink className="dash__link" to={section.to} end={section.end}>
                      {section.label}
                      {section.pending && pending > 0 && (
                        <span className="count-badge">{pending}</span>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <p className="dash__side-note">Data tersimpan di Supabase.</p>
        <button type="button" className="btn btn--ghost btn--sm dash__signout" onClick={handleSignOut}>
          Keluar
        </button>
      </aside>

      <div className="dash__content">
        <Outlet />
      </div>
    </div>
  )
}
