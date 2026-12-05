// Sumber tunggal untuk URL. Mengubah rute cukup di satu tempat; menu dan
// tautan tidak lagi menyimpan string duplikat yang bisa melenceng.
export const PUBLIC_PATHS = Object.freeze({
  home: '/',
  projects: '/proyek',
  projectDetail: '/proyek/:id',
  categories: '/kategori',
  categoryDetail: '/kategori/:slug',
  packages: '/paket',
  linktree: '/linktree',
  login: '/login',
})

export const DASHBOARD_PATHS = Object.freeze({
  root: '/dashboard',
  orders: 'orders',
  orderInvoice: 'orders/:id/invoice',
  clients: 'klien',
  finance: 'keuangan',
  calendar: 'kalender',
  services: 'layanan',
  packages: 'paket',
  projects: 'proyek',
  linktree: 'linktree',
  templates: 'templates',
  profile: 'profile',
  settings: 'settings',
})
