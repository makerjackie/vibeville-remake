export const gridURL = '/remake/reference-grid.png'

async function referencePNG() {
  const response = await fetch(gridURL)
  if (!response.ok) throw new Error('Could not load reference grid')
  return response.blob()
}

async function promptWithImage(png: Promise<Blob>, text: string) {
  const blob = await png
  const reader = new FileReader()
  const dataURL = await new Promise<string>((resolve, reject) => {
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
  const pre = document.createElement('pre')
  pre.textContent = text
  return new Blob([pre.outerHTML, '<img src="', dataURL, '">'], {type: 'text/html'})
}

export async function copyGrid(text?: string) {
  const parts: Record<string, Blob | Promise<Blob>> = {}
  const png = referencePNG()
  parts['image/png'] = png
  if (text !== undefined) {
    parts['text/plain'] = new Blob([text], {type: 'text/plain'})
    parts['text/html'] = promptWithImage(png, text)
  }
  // Start the write during the click, even when the image is still loading.
  // A permission denial may arrive before the browser consumes the promises.
  for (const part of Object.values(parts)) Promise.resolve(part).catch(() => {})
  await navigator.clipboard.write([new ClipboardItem(parts)])
}
