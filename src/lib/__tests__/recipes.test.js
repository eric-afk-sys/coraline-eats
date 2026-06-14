import { describe, it, expect, beforeEach, vi } from 'vitest'

vi.mock('../../data/recipes.json', () => ({
  default: [{ id: 'builtin-1', name: 'Builtin One' }],
}))

import { getAllRecipes, getRecipeById } from '../recipes'

beforeEach(() => localStorage.clear())

describe('getAllRecipes', () => {
  it('returns builtin recipes when no custom', () => {
    const all = getAllRecipes()
    expect(all.map((r) => r.id)).toContain('builtin-1')
  })
  it('merges custom recipes from storage', () => {
    localStorage.setItem('cmp.customRecipes', JSON.stringify([{ id: 'c1', name: 'Custom' }]))
    expect(getAllRecipes().map((r) => r.id)).toEqual(expect.arrayContaining(['builtin-1', 'c1']))
  })
})

describe('getRecipeById', () => {
  it('finds by id', () => {
    expect(getRecipeById('builtin-1').name).toBe('Builtin One')
  })
  it('returns undefined for unknown id', () => {
    expect(getRecipeById('nope')).toBeUndefined()
  })
})
