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

/** Returns a user-facing error, or null when the file is an acceptable image. */
export function validateImageFile(
  file: File,
  { maxBytes = MAX_UPLOAD_BYTES, types = IMAGE_TYPES }: ImageFileRules = {},
): string | null {
  const type = file.type.toLowerCase()
  const extensionOk = /\.(png|jpe?g)$/i.test(file.name)
  if (!types.includes(type) && !(type === '' && extensionOk)) {
    return 'Use a PNG or JPG image.'
  }
  if (file.size === 0) return 'That file is empty.'
  if (file.size > maxBytes) {
    return `Keep the file under ${formatBytes(maxBytes)} (this one is ${formatBytes(file.size)}).`
  }
  return null
}
