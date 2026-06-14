import DishImage from './DishImage'

export default function DavidView({ recipe }) {
  if (!recipe) {
    return <div className="screen david"><p className="empty-hint">Oops — we couldn't load this recipe 💔</p></div>
  }
  const tasteTags = recipe.tasteTags ?? []
  const nutritionTags = recipe.nutritionTags ?? []
  const ingredients = recipe.ingredients ?? []
  const steps = recipe.steps ?? []
  return (
    <div className="screen david">
      <p className="greeting">👨‍🍳 Coraline would like you to make…</p>
      <DishImage photoUrl={recipe.photoUrl} emoji={recipe.emoji} name={recipe.name} className="detail__hero" />
      <h2 className="dish-card__name">{recipe.name}</h2>
      <p className="dish-card__meta">⏱ {recipe.timeMin} min · {[...tasteTags, ...nutritionTags].join(' · ')}</p>
      <h3 className="group-label">🛒 Ingredients</h3>
      <ul className="ingredients">{ingredients.map((i) => <li key={i}>{i}</li>)}</ul>
      <h3 className="group-label">👩‍🍳 Steps</h3>
      <ol className="steps">{steps.map((s, idx) => <li key={idx}>{s}</li>)}</ol>
      <p className="love-card__love">Made with love by Coraline 💕</p>
    </div>
  )
}
