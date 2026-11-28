import { assetUrl } from '../lib/assets.js'

// Sprite ikon disimpan di Supabase Storage, bukan di repo.
// Memakai konstanta mencegah typo #id yang membuat ikon kosong secara diam-diam.
export const ICON_BASE = `${assetUrl('/assets/ui/icons.svg')}#icon-`

export const ICON_NAMES = Object.freeze([
  'plus',
  'search',
  'edit',
  'trash',
  'eye',
  'close',
  'whatsapp',
  'download',
  'check',
  'chevron-down',
  'arrow-right',
  'arrow-left',
  'image',
  'filter',
  'user',
  'wallet',
  'calendar',
  'box',
  'message',
])

export function iconHref(name) {
  const safeName = ICON_NAMES.includes(name) ? name : 'box'
  return `${ICON_BASE}${safeName}`
}
