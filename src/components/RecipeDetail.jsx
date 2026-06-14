import DishImage from './DishImage'

export default function RecipeDetail({ recipe, onSend, onBack }) {
  return (
    <div className="screen detail">
      <DishImage photoUrl={recipe.photoUrl} emoji={recipe.emoji} name={recipe.name} className="detail__hero" />
      <h2 className="dish-card__name">{recipe.name}</h2>
      <p className="dish-card__meta">
        ⏱ {recipe.timeMin} min · {[...recipe.tasteTags, ...recipe.nutritionTags].join(' · ')} · {recipe.calorieLevel} cal
      </p>
      <h3 className="group-label">🛒 Ingredients</h3>
      <ul className="ingredients">{recipe.ingredients.map((i) => <li key={i}>{i}</li>)}</ul>
      <h3 className="group-label">👩‍🍳 Steps</h3>
      <ol className="steps">{recipe.steps.map((s, idx) => <li key={idx}>{s}</li>)}</ol>
      <button type="button" className="cta" onClick={() => onSend(recipe)}>💌 Send to David</button>
      <button type="button" className="cta cta--ghost" onClick={onBack}>← Back</button>
    </div>
  )
}
