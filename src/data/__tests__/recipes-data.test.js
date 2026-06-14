import { describe, it, expect } from 'vitest'
import recipes from '../recipes.json'
import {
  MOODS, TASTES, NUTRITION, CUISINES, MAIN_INGREDIENTS, CALORIE_LEVELS, SEASONS,
} from '../../constants/options'

const subsetOf = (arr, allowed) => arr.every((x) => allowed.includes(x))

describe('builtin recipe data', () => {
  it('has at least 100 recipes', () => {
    expect(recipes.length).toBeGreaterThanOrEqual(100)
  })
  it('every recipe has unique kebab-case id', () => {
    const ids = recipes.map((r) => r.id)
    expect(new Set(ids).size).toBe(ids.length)
    ids.forEach((id) => expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/))
  })
  it('every recipe matches the schema with valid enum values', () => {
    recipes.forEach((r) => {
      expect(typeof r.name).toBe('string')
      expect(r.name.length).toBeGreaterThan(0)
      expect(typeof r.photoUrl).toBe('string')
      expect(typeof r.emoji).toBe('string')
      expect(CUISINES).toContain(r.cuisine)
      expect(MAIN_INGREDIENTS).toContain(r.mainIngredient)
      expect(typeof r.timeMin).toBe('number')
      expect(CALORIE_LEVELS).toContain(r.calorieLevel)
      expect(subsetOf(r.moodTags, MOODS)).toBe(true)
      expect(subsetOf(r.tasteTags, TASTES)).toBe(true)
      expect(subsetOf(r.nutritionTags, NUTRITION)).toBe(true)
      expect(subsetOf(r.seasonTags, SEASONS)).toBe(true)
      expect(r.ingredients.length).toBeGreaterThan(0)
      expect(r.steps.length).toBeGreaterThan(0)
    })
  })
  it('covers every cuisine and main ingredient at least 3 times', () => {
    const count = (key, val) => recipes.filter((r) => r[key] === val).length
    CUISINES.forEach((c) => expect(count('cuisine', c)).toBeGreaterThanOrEqual(3))
    MAIN_INGREDIENTS.forEach((m) => expect(count('mainIngredient', m)).toBeGreaterThanOrEqual(3))
  })
  it('every taste and mood tag appears on at least 3 recipes', () => {
    const tagCount = (key, val) => recipes.filter((r) => r[key].includes(val)).length
    TASTES.forEach((t) => expect(tagCount('tasteTags', t)).toBeGreaterThanOrEqual(3))
    MOODS.forEach((m) => expect(tagCount('moodTags', m)).toBeGreaterThanOrEqual(3))
  })
})
