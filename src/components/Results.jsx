import DishImage from './DishImage'

export default function Results({ recipes, onSelect, onSurprise, onBack }) {
  if (recipes.length === 0) {
    return (
      <div className="screen results">
        <p className="empty-hint">Nothing matches today — try fewer filters or Surprise me ✨</p>
        <button type="button" className="cta cta--ghost" onClick={onBack}>← Back</button>
      </div>
    )
  }
  return (
    <div className="screen results">
      <h2 className="screen-title">Top picks for you 💕</h2>
      {recipes.map((r, i) => (
        <button key={r.id} type="button" className={`dish-card ${i === 0 ? 'dish-card--big' : ''}`} onClick={() => onSelect(r)}>
          <DishImage photoUrl={r.photoUrl} emoji={r.emoji} name={r.name} />
          <div className="dish-card__body">
            <span className="dish-card__name">{r.name}</span>
            <span className="dish-card__meta">⏱ {r.timeMin} min · {[...r.tasteTags, ...r.nutritionTags].join(' · ')}</span>
          </div>
        </button>
      ))}
      <button type="button" className="cta cta--ghost" onClick={onSurprise}>🎲 Surprise me</button>
      <button type="button" className="cta cta--ghost" onClick={onBack}>← Back</button>
    </div>
  )
}
