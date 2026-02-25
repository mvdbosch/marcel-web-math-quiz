import { describe, it, expect } from 'vitest'
import { answersMatch, fmtDec, fmtPct } from '../src/engine/utils'

describe('utils formatting and answer matching', () => {
  it('formats decimals with Dutch comma and trimmed trailing zeros', () => {
    expect(fmtDec(42)).toBe('42')
    expect(fmtDec(3.2)).toBe('3,2')
    expect(fmtDec(3.25)).toBe('3,25')
    expect(fmtDec(-7.5)).toBe('-7,5')
  })

  it('formats percentages like decimals', () => {
    expect(fmtPct(50)).toBe('50')
    expect(fmtPct(12.5)).toBe('12,5')
  })

  it('normalizes comma/dot and whitespace in answers', () => {
    expect(answersMatch(' 1,5 ', '1.5')).toBe(true)
    expect(answersMatch(' 10 % ', '10%')).toBe(true)
    expect(answersMatch('2,5', '2,50')).toBe(false)
  })
})
