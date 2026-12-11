import { formatBytes, validateImageFile } from './files'

const make = (name: string, type: string, size: number) =>
  new File([new Uint8Array(size)], name, { type })

describe('validateImageFile', () => {
  it('accepts PNG and JPG under 2MB', () => {
    expect(validateImageFile(make('a.png', 'image/png', 1024))).toBeNull()
    expect(validateImageFile(make('a.jpg', 'image/jpeg', 2 * 1024 * 1024))).toBeNull()
  })
  it('rejects other types, empty and oversized files', () => {
    expect(validateImageFile(make('a.pdf', 'application/pdf', 10))).toMatch(/PNG or JPG/)
    expect(validateImageFile(make('a.png', 'image/png', 0))).toMatch(/empty/)
    expect(validateImageFile(make('a.png', 'image/png', 2 * 1024 * 1024 + 1))).toMatch(/under 2 MB/)
  })
  it('falls back to the extension when the browser gives no MIME type', () => {
    expect(validateImageFile(make('photo.JPG', '', 10))).toBeNull()
    expect(validateImageFile(make('photo.gif', '', 10))).toMatch(/PNG or JPG/)
  })
})

describe('formatBytes', () => {
  it('formats B, KB and MB', () => {
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(2048)).toBe('2 KB')
    expect(formatBytes(2 * 1024 * 1024)).toBe('2 MB')
    expect(formatBytes(2.5 * 1024 * 1024)).toBe('2.5 MB')
  })
})

describe('validateImageFile with WebP allowed', () => {
  const rules = { types: ['image/png', 'image/jpeg', 'image/webp'], maxBytes: 5 * 1024 * 1024 }
  it('names every allowed type in the error and accepts WebP', () => {
    const make = (name: string, type: string, size: number) =>
      new File([new Uint8Array(size)], name, { type })
    expect(validateImageFile(make('a.webp', 'image/webp', 10), rules)).toBeNull()
    expect(validateImageFile(make('a.svg', 'image/svg+xml', 10), rules)).toBe(
      'Use a PNG, JPG or WebP image.',
    )
  })
})
