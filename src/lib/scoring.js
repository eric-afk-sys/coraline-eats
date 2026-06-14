const countHits = (selected, tags) => selected.reduce((n, s) => n + (tags.includes(s) ? 1 : 0), 0)

export function scoreRecipe(recipe, filters, season, history) {
  let score = 0
  score += countHits(filters.tastes, recipe.tasteTags) * 3
  score += countHits(filters.moods, recipe.moodTags) * 3
  score += countHits(filters.nutrition, recipe.nutritionTags) * 2
  if (filters.cuisine && recipe.cuisine === filters.cuisine) score += 2
  if (filters.mainIngredient && recipe.mainIngredient === filters.mainIngredient) score += 2
  if (recipe.seasonTags.includes(season)) score += 1
  if (history.includes(recipe.id)) score -= 2
  return score
}

export function recommend(recipes, filters, history, season, limit = 3) {
  return recipes
    .map((recipe) => ({ recipe, score: scoreRecipe(recipe, filters, season, history) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.recipe)
}

export function surprisePick(recipes, filters, history, season, poolSize = 8, limit = 3) {
  const ranked = recipes
    .map((recipe) => ({ recipe, score: scoreRecipe(recipe, filters, season, history) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, poolSize)
    .map((x) => x.recipe)
  // shuffle the top pool, then take `limit`
  const shuffled = [...ranked]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled.slice(0, limit)
}
