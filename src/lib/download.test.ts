import { csvRowCount, downloadBlob, filenameFromDisposition } from './download'

describe('filenameFromDisposition', () => {
  it('reads the plain and the RFC 5987 forms', () => {
    expect(filenameFromDisposition('attachment; filename="paysplit-statement-20261211.csv"')).toBe(
      'paysplit-statement-20261211.csv',
    )
    expect(filenameFromDisposition('attachment; filename=plain.csv')).toBe('plain.csv')
    expect(filenameFromDisposition("attachment; filename*=UTF-8''state%20ment.csv")).toBe(
      'state ment.csv',
    )
    expect(filenameFromDisposition(undefined)).toBeNull()
    expect(filenameFromDisposition('inline')).toBeNull()
  })
})

describe('csvRowCount', () => {
  it('counts data rows after the header, ignoring blank lines', () => {
    expect(csvRowCount('Reference,Amount\r\n')).toBe(0)
    expect(csvRowCount('Reference,Amount\r\n"a","1"\r\n"b","2"\r\n')).toBe(2)
    expect(csvRowCount('')).toBe(0)
  })
})

describe('downloadBlob', () => {
  it('clicks a temporary object URL and revokes it afterwards', async () => {
    const createObjectURL = vi.fn(() => 'blob:paysplit/1')
    const revokeObjectURL = vi.fn()
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL }))
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    const blob = new Blob(['a,b'], { type: 'text/csv' })

    downloadBlob(blob, 'statement.csv')

    expect(createObjectURL).toHaveBeenCalledWith(blob)
    expect(click).toHaveBeenCalledTimes(1)
    const anchor = click.mock.instances[0] as HTMLAnchorElement
    expect(anchor.download).toBe('statement.csv')
    expect(anchor.href).toBe('blob:paysplit/1')
    expect(document.body.contains(anchor)).toBe(false)
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:paysplit/1')
    click.mockRestore()
    vi.unstubAllGlobals()
  })
})
