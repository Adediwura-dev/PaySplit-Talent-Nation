export const IMAGE_TYPES = ['image/png', 'image/jpeg'] as const
export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(/\.0$/, '')} MB`
}

export interface ImageFileRules {
  maxBytes?: number
  types?: readonly string[]
}

const EXTENSIONS: Record<string, { pattern: RegExp; label: string }> = {
  'image/png': { pattern: /\.png$/i, label: 'PNG' },
  'image/jpeg': { pattern: /\.jpe?g$/i, label: 'JPG' },
  'image/webp': { pattern: /\.webp$/i, label: 'WebP' },
}

function joinLabels(labels: string[]): string {
  return labels.length <= 1
    ? (labels[0] ?? '')
    : `${labels.slice(0, -1).join(', ')} or ${labels[labels.length - 1]}`
}

/**
 * Returns a user-facing error, or null when the file is an acceptable image. The MIME type
 * is checked first; the extension only stands in when the browser gives no type. Anything
 * else (SVG, GIF, PDF, renamed files with a foreign type) is refused before upload.
 */
export function validateImageFile(
  file: File,
  { maxBytes = MAX_UPLOAD_BYTES, types = IMAGE_TYPES }: ImageFileRules = {},
): string | null {
  const type = file.type.toLowerCase()
  const rules = types.map((t) => EXTENSIONS[t]).filter((r) => r !== undefined)
  const extensionOk = rules.some((r) => r.pattern.test(file.name))
  if (!types.includes(type) && !(type === '' && extensionOk)) {
    return `Use a ${joinLabels(rules.map((r) => r.label))} image.`
  }
  if (file.size === 0) return 'That file is empty.'
  if (file.size > maxBytes) {
    return `Keep the file under ${formatBytes(maxBytes)} (this one is ${formatBytes(file.size)}).`
  }
  return null
}
