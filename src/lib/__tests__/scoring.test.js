import { describe, it, expect } from 'vitest'
import { scoreRecipe, recommend, surprisePick } from '../scoring'

const r = (over) => ({
  id: 'x', name: 'X', cuisine: 'Japanese', mainIngredient: 'Fish', timeMin: 20,
  calorieLevel: 'med', moodTags: [], tasteTags: [], nutritionTags: [], seasonTags: [],
  ingredients: [], steps: [], ...over,
})
const emptyFilters = { moods: [], tastes: [], nutrition: [], cuisine: null, mainIngredient: null }

describe('scoreRecipe', () => {
  it('adds +3 per taste and +3 per mood hit', () => {
    const recipe = r({ tasteTags: ['Light'], moodTags: ['Tired'] })
    const f = { ...emptyFilters, tastes: ['Light'], moods: ['Tired'] }
    expect(scoreRecipe(recipe, f, 'Summer', [])).toBe(6)
  })
  it('adds +2 per nutrition, +2 cuisine, +2 main', () => {
    const recipe = r({ nutritionTags: ['Protein'], cuisine: 'Japanese', mainIngredient: 'Fish' })
    const f = { ...emptyFilters, nutrition: ['Protein'], cuisine: 'Japanese', mainIngredient: 'Fish' }
    expect(scoreRecipe(recipe, f, 'Summer', [])).toBe(6)
  })
  it('adds +1 when in season', () => {
    const recipe = r({ seasonTags: ['Autumn'] })
    expect(scoreRecipe(recipe, emptyFilters, 'Autumn', [])).toBe(1)
  })
  it('subtracts 2 when recently in history', () => {
    const recipe = r({ id: 'recent' })
    expect(scoreRecipe(recipe, emptyFilters, 'Summer', ['recent'])).toBe(-2)
  })
})

describe('recommend', () => {
  const recipes = [
    r({ id: 'a', tasteTags: ['Light'] }),
    r({ id: 'b', tasteTags: ['Spicy'] }),
    r({ id: 'c', tasteTags: ['Light'], moodTags: ['Tired'] }),
    r({ id: 'd' }),
  ]
  it('returns top 3 sorted by score desc', () => {
    const f = { ...emptyFilters, tastes: ['Light'], moods: ['Tired'] }
    const out = recommend(recipes, f, [], 'Summer')
    expect(out).toHaveLength(3)
    expect(out[0].id).toBe('c') // 3+3
    expect(out[1].id).toBe('a') // 3
  })
  it('with no filters returns in-season-biased set of size up to 3', () => {
    const out = recommend(recipes, emptyFilters, [], 'Summer')
    expect(out.length).toBeLessThanOrEqual(3)
  })
  it('never returns more than the available recipes', () => {
    const out = recommend([r({ id: 'only' })], emptyFilters, [], 'Summer')
    expect(out).toHaveLength(1)
  })
})

describe('surprisePick', () => {
  const emptyFilters = { moods: [], tastes: [], nutrition: [], cuisine: null, mainIngredient: null }
  const many = Array.from({ length: 10 }, (_, i) => ({
    id: 'r' + i, name: 'R' + i, cuisine: 'Japanese', mainIngredient: 'Fish', timeMin: 20,
    calorieLevel: 'med', moodTags: [], tasteTags: [], nutritionTags: [], seasonTags: [],
    ingredients: [], steps: [],
  }))
  it('returns up to limit recipes, all from the input', () => {
    const out = surprisePick(many, emptyFilters, [], 'Summer')
    expect(out).toHaveLength(3)
    out.forEach((r) => expect(many).toContain(r))
  })
  it('never returns more than available', () => {
    const out = surprisePick(many.slice(0, 2), emptyFilters, [], 'Summer')
    expect(out).toHaveLength(2)
  })
})
