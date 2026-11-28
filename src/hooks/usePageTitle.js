import { useEffect } from 'react'
import { BRAND } from '../data/brand.js'

// Judul tab mengikuti halaman yang sedang dibuka (SPA), supaya tiap rute
// mudah dibedakan di tab browser dan dibaca dengan benar oleh pembaca layar.
export default function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | ${BRAND}` : BRAND
  }, [title])
}
