// Shrinks a photo in the browser BEFORE upload (phone photos are often 5-10 MB).
// The server shrinks it again, but this makes the upload itself fast.
function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Could not read this image'))
    }
    img.src = url
  })
}

export async function compressImage(file, maxDim = 1280, quality = 0.82) {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image file')

  let source
  try {
    source = await createImageBitmap(file)
  } catch {
    source = await loadImage(file)
  }
  const width = source.width || source.naturalWidth
  const height = source.height || source.naturalHeight
  const ratio = Math.min(1, maxDim / Math.max(width, height))

  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width * ratio))
  canvas.height = Math.max(1, Math.round(height * ratio))
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height)

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
  if (!blob) throw new Error('Could not process this image')
  return new File([blob], 'photo.jpg', { type: 'image/jpeg' })
}
