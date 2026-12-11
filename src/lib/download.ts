/** `attachment; filename="paysplit-statement-20261211.csv"` → the filename (RFC 5987 form first). */
export function filenameFromDisposition(header: string | undefined): string | null {
  if (!header) return null
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(header)
  if (encoded?.[1]) {
    try {
      return decodeURIComponent(encoded[1].trim())
    } catch {
      // fall through to the plain form
    }
  }
  const plain = /filename="?([^";]+)"?/i.exec(header)
  const name = plain?.[1]?.trim()
  return name ? name : null
}

/**
 * Save a blob with the browser's download behaviour through a temporary object URL. The URL is
 * revoked on the next tick so the click has been dispatched before the blob is released.
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.rel = 'noopener'
  anchor.hidden = true
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}

/** Data rows in a CSV text (everything after the header, ignoring blank lines). */
export function csvRowCount(text: string): number {
  const lines = text.split(/\r?\n/).filter((line) => line.trim() !== '')
  return Math.max(0, lines.length - 1)
}
