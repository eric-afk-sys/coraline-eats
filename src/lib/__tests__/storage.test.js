import { describe, it, expect, beforeEach } from 'vitest'
import {
  loadCustomRecipes, saveCustomRecipe, loadHistory, addToHistory,
  exportData, importData, HISTORY_LIMIT,
} from '../storage'

beforeEach(() => localStorage.clear())

const recipe = { id: 'my-dish', name: 'My Dish' }

describe('custom recipes', () => {
  it('starts empty', () => { expect(loadCustomRecipes()).toEqual([]) })
  it('saves and reloads a recipe', () => {
    saveCustomRecipe(recipe)
    expect(loadCustomRecipes()).toEqual([recipe])
  })
  it('replaces by id instead of duplicating', () => {
    saveCustomRecipe(recipe)
    saveCustomRecipe({ ...recipe, name: 'Renamed' })
    const all = loadCustomRecipes()
    expect(all).toHaveLength(1)
    expect(all[0].name).toBe('Renamed')
  })
})

describe('history', () => {
  it('prepends most recent and caps at HISTORY_LIMIT, dedupes', () => {
    for (let i = 0; i < HISTORY_LIMIT + 3; i++) addToHistory('id' + i)
    const h = loadHistory()
    expect(h).toHaveLength(HISTORY_LIMIT)
    expect(h[0]).toBe('id' + (HISTORY_LIMIT + 2))
    addToHistory(h[1])
    expect(loadHistory()[0]).toBe(h[1])
    expect(loadHistory().filter((x) => x === h[1])).toHaveLength(1)
  })
})

describe('export / import', () => {
  it('round-trips custom recipes and history', () => {
    saveCustomRecipe(recipe)
    addToHistory('my-dish')
    const dump = exportData()
    localStorage.clear()
    importData(dump)
    expect(loadCustomRecipes()).toEqual([recipe])
    expect(loadHistory()).toEqual(['my-dish'])
  })
})
