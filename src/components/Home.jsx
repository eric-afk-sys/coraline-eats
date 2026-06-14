import { useState } from 'react'
import TagPills from './TagPills'
import {
  MOODS, TASTES, NUTRITION, CUISINES, MAIN_INGREDIENTS,
  MOOD_EMOJI, TASTE_EMOJI, NUTRITION_EMOJI, CUISINE_EMOJI, MAIN_EMOJI,
} from '../constants/options'

export default function Home({ onFind, onBrowse }) {
  const [moods, setMoods] = useState([])
  const [tastes, setTastes] = useState([])
  const [nutrition, setNutrition] = useState([])
  const [cuisine, setCuisine] = useState('')
  const [mainIngredient, setMainIngredient] = useState('')

  const find = () =>
    onFind({ moods, tastes, nutrition, cuisine: cuisine || null, mainIngredient: mainIngredient || null })

  return (
    <div className="screen home">
      <p className="greeting">Hey Coraline 💕 what's your vibe today?</p>

      <label className="group-label">🎀 Mood</label>
      <TagPills options={MOODS} selected={moods} onChange={setMoods} emojiMap={MOOD_EMOJI} />

      <label className="group-label">👅 Taste</label>
      <TagPills options={TASTES} selected={tastes} onChange={setTastes} emojiMap={TASTE_EMOJI} />

      <label className="group-label">🥕 Nutrition</label>
      <TagPills options={NUTRITION} selected={nutrition} onChange={setNutrition} emojiMap={NUTRITION_EMOJI} />

      <label className="group-label" htmlFor="cuisine">🍱 Cuisine</label>
      <select id="cuisine" className="dropdown" value={cuisine} onChange={(e) => setCuisine(e.target.value)}>
        <option value="">Surprise me ✨</option>
        {CUISINES.map((c) => <option key={c} value={c}>{CUISINE_EMOJI[c]} {c}</option>)}
      </select>

      <label className="group-label" htmlFor="main">🍗 Main ingredient</label>
      <select id="main" className="dropdown" value={mainIngredient} onChange={(e) => setMainIngredient(e.target.value)}>
        <option value="">Anything ✨</option>
        {MAIN_INGREDIENTS.map((m) => <option key={m} value={m}>{MAIN_EMOJI[m]} {m}</option>)}
      </select>

      <button type="button" className="cta" onClick={find}>✨ Find my dish</button>
      <button type="button" className="cta cta--ghost" onClick={onBrowse}>📖 Browse full menu</button>
    </div>
  )
}
