import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import GlobalNav from './GlobalNav.jsx'
import Footer from './Footer.jsx'

export default function Layout() {
  const { pathname, hash } = useLocation()

  // Mulai setiap halaman dari atas; bila ada #paket, arahkan ke kartu paket itu.
  useEffect(() => {
    if (hash) {
      const target = document.getElementById(decodeURIComponent(hash.slice(1)))
      if (target) {
        target.scrollIntoView({ block: 'start', behavior: 'instant' })
        return
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [pathname, hash])

  return (
    <div className="app">
      <a className="skip-link" href="#main">
        Lompat ke konten
      </a>
      <GlobalNav />
      <main id="main" className={`main${pathname === '/' ? ' main--home' : ''}`}>
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
