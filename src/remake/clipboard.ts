export async function contactSheet(urls: string[]) {
  const images = await Promise.all(urls.map(async url => {
    const img = new Image()
    img.src = url
    await img.decode()
    return img
  }))
  const cols = images.length === 1 ? 1 : 2
  const width = images[0].naturalWidth
  const height = Math.max(...images.map(img => img.naturalHeight))
  const canvas = document.createElement('canvas')
  canvas.width = width * cols
  canvas.height = height * Math.ceil(images.length / cols)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error('Canvas unavailable')
  ctx.fillStyle = '#f8f5eb'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  images.forEach((img, i) => ctx.drawImage(img, width * (i % cols), height * Math.floor(i / cols)))
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(
    blob => blob ? resolve(blob) : reject(Error('PNG unavailable')), 'image/png'))
}

function imageHTML(png: Blob, prompt: string) {
  return new Promise<Blob>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const pre = document.createElement('pre')
      pre.textContent = prompt
      resolve(new Blob([pre.outerHTML, '<img alt="Reference frames" src="', String(reader.result), '">'], {type:'text/html'}))
    }
    reader.onerror = reject
    reader.readAsDataURL(png)
  })
}

export function download(href: string, filename: string) {
  const link = document.createElement('a')
  link.href = href
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
}

export interface CopyRequest {
  text?: string
  images?: string[]
  filename: string
  fallbackURL?: string
}

// Begin the single clipboard write in the click event. Safari checks activation
// before the image decode, canvas encoding or FileReader promise settles.
export async function copy({text, images, filename, fallbackURL}: CopyRequest) {
  try {
    if (!navigator.clipboard?.write || !window.ClipboardItem) throw Error('Clipboard unavailable')
    const parts: Record<string, Promise<Blob>> = {}
    if (text !== undefined) parts['text/plain'] = Promise.resolve(new Blob([text], {type:'text/plain'}))
    if (images) {
      const png = contactSheet(images)
      parts['image/png'] = png
      if (text !== undefined) parts['text/html'] = png.then(blob => imageHTML(blob, text))
    }
    // Observe encoders even if the browser rejects write() before awaiting them.
    for (const part of Object.values(parts)) part.catch(() => {})
    await navigator.clipboard.write([new ClipboardItem(parts)])
    return true
  } catch {
    if (fallbackURL) download(fallbackURL, filename)
    else {
      const blob = images ? await contactSheet(images) : new Blob([text ?? ''], {type:'text/plain;charset=utf-8'})
      const url = URL.createObjectURL(blob)
      download(url, filename)
      setTimeout(() => URL.revokeObjectURL(url), 60000)
    }
    return false
  }
}
