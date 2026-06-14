import { useState } from 'react'
import DishImage from './DishImage'
import { CUISINES, CUISINE_EMOJI } from '../constants/options'

export default function Browse({ recipes, onSelect, onAdd, onBack }) {
  const [cuisine, setCuisine] = useState('')
  const shown = cuisine ? recipes.filter((r) => r.cuisine === cuisine) : recipes
  return (
    <div className="screen browse">
      <div className="browse__bar">
        <button type="button" className="cta cta--ghost" onClick={onBack}>←</button>
        <label htmlFor="filter-cuisine" className="sr-only">Filter cuisine</label>
        <select id="filter-cuisine" className="dropdown" value={cuisine} onChange={(e) => setCuisine(e.target.value)}>
          <option value="">All cuisines</option>
          {CUISINES.map((c) => <option key={c} value={c}>{CUISINE_EMOJI[c]} {c}</option>)}
        </select>
        <button type="button" className="cta" onClick={onAdd}>➕ Add new recipe</button>
      </div>
      <div className="browse__grid">
        {shown.map((r) => (
          <button key={r.id} type="button" className="dish-card" onClick={() => onSelect(r)}>
            <DishImage photoUrl={r.photoUrl} emoji={r.emoji} name={r.name} />
            <span className="dish-card__name">{r.name}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
