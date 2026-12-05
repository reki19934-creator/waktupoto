import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import GlobalNav from './GlobalNav.jsx'
import Footer from './Footer.jsx'
import { PUBLIC_PATHS as P } from '../routes/paths.js'

export default function Layout() {
  const { pathname, hash } = useLocation()
  const isLinktree = pathname === P.linktree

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
      {!isLinktree && <GlobalNav />}
      <main id="main" className={`main${pathname === '/' ? ' main--home' : ''}${isLinktree ? ' main--linktree' : ''}`}>
        <Outlet />
      </main>
      {!isLinktree && <Footer />}
    </div>
  )
}
