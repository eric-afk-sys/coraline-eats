import DishImage from './DishImage'

export default function DavidView({ recipe }) {
  if (!recipe) {
    return <div className="screen david"><p className="empty-hint">Oops — we couldn't load this recipe 💔</p></div>
  }
  return (
    <div className="screen david">
      <p className="greeting">👨‍🍳 Coraline would like you to make…</p>
      <DishImage photoUrl={recipe.photoUrl} emoji={recipe.emoji} name={recipe.name} className="detail__hero" />
      <h2 className="dish-card__name">{recipe.name}</h2>
      <p className="dish-card__meta">⏱ {recipe.timeMin} min · {[...recipe.tasteTags, ...recipe.nutritionTags].join(' · ')}</p>
      <h3 className="group-label">🛒 Ingredients</h3>
      <ul className="ingredients">{recipe.ingredients.map((i) => <li key={i}>{i}</li>)}</ul>
      <h3 className="group-label">👩‍🍳 Steps</h3>
      <ol className="steps">{recipe.steps.map((s, idx) => <li key={idx}>{s}</li>)}</ol>
      <p className="love-card__love">Made with love by Coraline 💕</p>
    </div>
  )
}
