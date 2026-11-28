import { useEffect } from 'react'

// Reveal ringan untuk halaman publik. Elemen memakai kelas .pf-reveal / .wf-reveal.
// IntersectionObserver dipakai supaya reveal mengikuti posisi scroll tanpa listener
// berat; MutationObserver memastikan elemen yang muncul setelah data selesai
// dimuat (misalnya dari Supabase) tetap diamati.
const SELECTOR = '.pf-reveal:not(.is-in), .wf-reveal:not(.is-in)'

export default function useReveal(key) {
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      document.querySelectorAll(SELECTOR).forEach((node) => node.classList.add('is-in'))
      return undefined
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          entry.target.classList.add('is-in')
          observer.unobserve(entry.target)
        })
      },
      { rootMargin: '0px 0px -8% 0px' },
    )

    let scheduled = false
    const observeNewNodes = () => {
      document.querySelectorAll(SELECTOR).forEach((node) => observer.observe(node))
    }
    const scheduleObserve = () => {
      if (scheduled) return
      scheduled = true
      window.requestAnimationFrame(() => {
        scheduled = false
        observeNewNodes()
      })
    }

    observeNewNodes()
    const mutations = new MutationObserver(scheduleObserve)
    mutations.observe(document.body, { childList: true, subtree: true })

    return () => {
      observer.disconnect()
      mutations.disconnect()
    }
  }, [key])
}
