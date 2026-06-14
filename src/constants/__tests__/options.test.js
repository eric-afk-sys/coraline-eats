import { describe, it, expect } from 'vitest'
import { MOODS, TASTES, NUTRITION, CUISINES, MAIN_INGREDIENTS, CALORIE_LEVELS, SEASONS } from '../options'

describe('options', () => {
  it('exposes expected enum sizes', () => {
    expect(MOODS).toHaveLength(6)
    expect(TASTES).toHaveLength(6)
    expect(NUTRITION).toHaveLength(4)
    expect(CUISINES).toHaveLength(6)
    expect(MAIN_INGREDIENTS).toHaveLength(7)
    expect(CALORIE_LEVELS).toEqual(['low', 'med', 'high'])
    expect(SEASONS).toEqual(['Spring', 'Summer', 'Autumn', 'Winter'])
  })
  it('has display emoji map for moods', async () => {
    const { MOOD_EMOJI } = await import('../options')
    expect(MOOD_EMOJI.Tired).toBe('😴')
  })
})
