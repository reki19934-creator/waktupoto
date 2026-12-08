import { Navigate, useLocation } from 'react-router-dom'
import { useStore } from '../context/StoreContext.jsx'
import { PUBLIC_PATHS } from '../routes/paths.js'

export default function RequireAuth({ children }) {
  const { auth, loading } = useStore()
  const location = useLocation()

  // Sesi Supabase dibaca async. Jangan mengambil keputusan redirect sebelum
  // pembacaan selesai, kalau tidak tautan langsung ke /dashboard/... akan
  // memantul ke /login lalu ke /dashboard.
  if (loading) {
    return (
      <main className="auth-pending" aria-busy="true">
        <p>Menyiapkan sesi…</p>
      </main>
    )
  }

  if (!auth.user) {
    return <Navigate to={PUBLIC_PATHS.login} replace state={{ from: location.pathname + location.search }} />
  }

  return children
}
