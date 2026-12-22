export const MAX_ATTACHMENTS_PER_TICKET = 5
export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024
export const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']

const MAX_IMAGE_DIMENSION = 1600

export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Could not read the selected image file.'))
    reader.readAsDataURL(file)
  })
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not decode image'))
    img.src = src
  })
}

/**
 * Reads an image File and compresses/resizes oversized mobile photos when running
 * in a real browser so uploads stay fast and well under the 5 MB server cap.
 */
export async function prepareImageAttachment(file) {
  if (!file) {
    throw new Error('No file selected.')
  }

  const declaredType = file.type || 'image/png'
  if (!ALLOWED_IMAGE_TYPES.includes(declaredType)) {
    throw new Error('Please choose a PNG, JPG, WebP, or GIF image.')
  }

  let dataUrl = await readAsDataUrl(file)
  let mimeType = declaredType
  let filename = file.name || `screenshot.${declaredType === 'image/png' ? 'png' : 'jpg'}`

  // Compress large photos (or non-GIF images > 600KB) in real browsers with Canvas support
  const shouldCompress =
    declaredType !== 'image/gif' &&
    file.size > 600 * 1024 &&
    typeof document !== 'undefined' &&
    typeof HTMLCanvasElement !== 'undefined'

  if (shouldCompress) {
    try {
      const img = await loadImage(dataUrl)
      const longest = Math.max(img.width, img.height)
      const scale = longest > MAX_IMAGE_DIMENSION ? MAX_IMAGE_DIMENSION / longest : 1
      const width = Math.max(1, Math.round(img.width * scale))
      const height = Math.max(1, Math.round(img.height * scale))
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext?.('2d')
      if (ctx) {
        ctx.drawImage(img, 0, 0, width, height)
        const compressed = canvas.toDataURL('image/jpeg', 0.85)
        if (compressed.startsWith('data:image/jpeg;base64,') && compressed.length < dataUrl.length) {
          dataUrl = compressed
          mimeType = 'image/jpeg'
          if (!/\.jpe?g$/i.test(filename)) {
            filename = filename.replace(/\.[^.]+$/, '') + '.jpg'
          }
        }
      }
    } catch {
      // Fall back to the original image if canvas compression is unavailable
    }
  }

  const approxBytes = Math.floor(((dataUrl.split(',')[1] || '').length * 3) / 4)
  if (approxBytes > MAX_ATTACHMENT_BYTES) {
    throw new Error('Image is still larger than 5 MB. Please choose a smaller screenshot.')
  }

  return {
    filename,
    mimeType,
    dataBase64: dataUrl,
    previewUrl: dataUrl,
    sizeBytes: approxBytes || file.size,
  }
}
