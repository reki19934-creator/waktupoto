// Kompresi gambar sebelum disimpan/upload.
// Ukuran fisik dibatasi, lalu quality diturunkan bertahap sampai target KB
// tercapai. WebP dipakai bila didukung karena ukurannya jauh lebih kecil daripada
// JPEG pada kualitas visual yang setara.

const MAX_EDGE = 1200
const QUALITY_STEPS = [0.82, 0.76, 0.7, 0.64, 0.58, 0.52]
const MAX_BYTES = 300 * 1024
const MAX_FILE_BYTES = 12 * 1024 * 1024

async function yieldToMain() {
  if ('scheduler' in window && typeof window.scheduler?.yield === 'function') {
    return window.scheduler.yield()
  }
  return new Promise((resolve) => setTimeout(resolve, 0))
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Gambar tidak bisa dibuka.'))
    }
    image.src = url
  })
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Gagal mengompres gambar.'))),
      type,
      quality,
    )
  })
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Gambar tidak bisa dibaca.'))
    reader.readAsDataURL(blob)
  })
}

function supportsWebp() {
  const canvas = document.createElement('canvas')
  canvas.width = 1
  canvas.height = 1
  return canvas.toDataURL('image/webp').startsWith('data:image/webp')
}

async function compress(file, { maxEdge, maxBytes, useWebp }) {
  const image = await loadImage(file)
  const width = image.naturalWidth || image.width
  const height = image.naturalHeight || image.height
  const scale = Math.min(1, maxEdge / Math.max(width, height))

  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width * scale))
  canvas.height = Math.max(1, Math.round(height * scale))

  const context = canvas.getContext('2d')
  context.imageSmoothingQuality = 'high'

  const type = useWebp && supportsWebp() ? 'image/webp' : 'image/jpeg'
  if (type === 'image/jpeg') {
    // WebP mendukung alpha; JPEG tidak. Hindari latar hitam pada PNG transparan.
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, canvas.width, canvas.height)
  }
  context.drawImage(image, 0, 0, canvas.width, canvas.height)

  let best
  for (let index = 0; index < QUALITY_STEPS.length; index += 1) {
    const blob = await canvasToBlob(canvas, type, QUALITY_STEPS[index])
    if (blob.type !== type) break
    best = blob
    if (blob.size <= maxBytes) break
    if (index < QUALITY_STEPS.length - 1) await yieldToMain()
  }
  if (!best) throw new Error('Gambar tidak bisa dikompres.')

  return {
    dataUrl: await blobToDataUrl(best),
    bytes: best.size,
    width: canvas.width,
    height: canvas.height,
    type,
  }
}

export async function fileToImageDataUrl(
  file,
  { maxEdge = MAX_EDGE, maxBytes = MAX_BYTES, useWebp = true } = {},
) {
  if (!file || !String(file.type || '').startsWith('image/')) {
    throw new Error('Bukan berkas gambar.')
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('Ukuran gambar maksimal 12 MB.')
  }
  return compress(file, { maxEdge, maxBytes, useWebp })
}

export function fileToProofDataUrl(file) {
  return fileToImageDataUrl(file, { maxEdge: 1000, maxBytes: 180 * 1024 })
}
