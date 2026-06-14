import builtin from '../data/recipes.json'
import { loadCustomRecipes } from './storage'

export function getAllRecipes() {
  return [...builtin, ...loadCustomRecipes()]
}

export function getRecipeById(id, all = getAllRecipes()) {
  return all.find((r) => r.id === id)
}
