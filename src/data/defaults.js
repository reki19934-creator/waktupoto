// Nilai awal yang dipakai baik oleh seed Supabase maupun aplikasi.
import { BUSINESS_NAME } from './brand.js'

export const DEFAULT_PROFILE = {
  name: 'Budi Santoso',
  email: 'budi.santoso@example.com',
  joinedAt: '2023-06-14',
}

export const DEFAULT_SETTINGS = {
  darkMode: false,
  language: 'id',
  notifications: true,
  bank: {
    bankName: 'Bank Mandiri',
    accountNumber: '1370009876543',
    accountHolder: BUSINESS_NAME,
  },
  // Sumber satu-satunya untuk reel di beranda. Boleh gambar dan/atau video;
  // tidak diambil dari paket atau kategori lagi.
  heroSlides: [
    {
      id: 'hero-photobooth',
      label: 'Photobooth',
      to: '/kategori/photobooth',
      image: '/assets/homeview/overview/highlights/homeview__ecsonx3480eq_large.jpg',
      video: '',
    },
    {
      id: 'hero-hellobooth',
      label: 'Hellobooth',
      to: '/kategori/hellobooth',
      image: '/assets/homeview/overview/entertainment/facetime__ezjuacbus9ci_large.jpg',
      video: '',
    },
    {
      id: 'hero-videobooth-360',
      label: 'Videobooth 360',
      to: '/kategori/videobooth-360',
      image: '/assets/home/cj/tv-gallery/1bbf96d4-1250x668sr.jpg',
      video: '',
    },
  ],
}

export const DEFAULT_ORDERS = [
  {
    id: 'W1234567890',
    date: '2026-10-02',
    status: 'Selesai',
    total: 1700000,
    items: ['PHOTOBOOTH · Max 3 hours'],
    proof: null,
    customer: { name: 'Pelanggan contoh', phone: '0812-0000-0000' },
  },
]

export const DEFAULT_CLIENTS = [
  {
    id: 'klien-contoh',
    name: 'Pelanggan contoh',
    phone: '0812-0000-0000',
    email: 'pelanggan@example.com',
    address: '',
    notes: 'Klien contoh dari pesanan bawaan.',
  },
]
