import { Component } from 'react'

// Menjaga satu halaman yang gagal render agar tidak mematikan seluruh aplikasi.
export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Halaman gagal dirender:', error, info)
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <main className="page page--narrow" role="alert">
        <h1 className="page-title">Halaman tidak dapat ditampilkan.</h1>
        <p className="page-sub">
          Terjadi kesalahan saat merender halaman. Muat ulang untuk mencoba lagi.
        </p>
        <button
          type="button"
          className="btn"
          onClick={() => {
            this.setState({ error: null })
            window.location.reload()
          }}
        >
          Muat ulang halaman
        </button>
      </main>
    )
  }
}
