import { Link } from 'react-router-dom'
import EmptyState from '../components/EmptyState.jsx'
import PageHead from '../components/PageHead.jsx'
import { PUBLIC_PATHS } from '../routes/paths.js'
import usePageTitle from '../hooks/usePageTitle.js'

// Halaman 404 belum terdaftar: pengguna tetap diberi jalan pulang yang jelas.
export default function NotFound() {
  usePageTitle('Halaman tidak ditemukan')

  return (
    <div className="page page--narrow">
      <PageHead
        eyebrow="404"
        title="Halaman tidak ditemukan"
        subtitle="Alamat yang Anda buka tidak tersedia."
      />
      <EmptyState
        title="Tautan mungkin sudah berubah."
        description="Kembali ke beranda atau lihat paket yang tersedia."
        action={
          <div className="row-actions">
            <Link className="btn" to={PUBLIC_PATHS.home}>
              Ke beranda
            </Link>
            <Link className="btn btn--ghost" to={PUBLIC_PATHS.packages}>
              Lihat paket
            </Link>
          </div>
        }
      />
    </div>
  )
}
