const RECIPES_KEY = 'cmp.customRecipes'
const HISTORY_KEY = 'cmp.history'
export const HISTORY_LIMIT = 7

const read = (key, fallback) => {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback }
  catch { return fallback }
}
const write = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); return true }
  catch { return false }
}

export function loadCustomRecipes() { return read(RECIPES_KEY, []) }

export function saveCustomRecipe(recipe) {
  const all = loadCustomRecipes().filter((r) => r.id !== recipe.id)
  all.push(recipe)
  write(RECIPES_KEY, all)
  return all
}

export function loadHistory() { return read(HISTORY_KEY, []) }

export function addToHistory(id) {
  const next = [id, ...loadHistory().filter((x) => x !== id)].slice(0, HISTORY_LIMIT)
  write(HISTORY_KEY, next)
  return next
}

export function exportData() {
  return JSON.stringify({ customRecipes: loadCustomRecipes(), history: loadHistory() })
}

export function importData(json) {
  const data = typeof json === 'string' ? JSON.parse(json) : json
  if (Array.isArray(data.customRecipes)) write(RECIPES_KEY, data.customRecipes)
  if (Array.isArray(data.history)) write(HISTORY_KEY, data.history)
}
