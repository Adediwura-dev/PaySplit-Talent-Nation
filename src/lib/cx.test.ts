import { cx } from './cx'

describe('cx', () => {
  it('joins strings and drops falsy values', () => {
    expect(cx('a', false, null, undefined, 'b', 0)).toBe('a b')
  })
  it('handles arrays and objects', () => {
    expect(cx(['a', ['b']], { c: true, d: false })).toBe('a b c')
  })
})
