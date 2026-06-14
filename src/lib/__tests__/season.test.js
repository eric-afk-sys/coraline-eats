import { describe, it, expect } from 'vitest'
import { getSeason } from '../season'

describe('getSeason (northern hemisphere by month)', () => {
  it('maps months to seasons', () => {
    expect(getSeason(new Date('2026-03-15'))).toBe('Spring')
    expect(getSeason(new Date('2026-06-14'))).toBe('Summer')
    expect(getSeason(new Date('2026-10-01'))).toBe('Autumn')
    expect(getSeason(new Date('2026-01-05'))).toBe('Winter')
    expect(getSeason(new Date('2026-12-31'))).toBe('Winter')
  })
})
