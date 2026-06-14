import { useState } from 'react'
import {
  CUISINES, MAIN_INGREDIENTS, CALORIE_LEVELS, MOODS, TASTES, NUTRITION, SEASONS,
} from '../constants/options'

const slugify = (s) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

export default function AddRecipe({ onSave, onBack }) {
  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState('🍽')
  const [photoUrl, setPhotoUrl] = useState('')
  const [cuisine, setCuisine] = useState(CUISINES[0])
  const [mainIngredient, setMainIngredient] = useState(MAIN_INGREDIENTS[0])
  const [timeMin, setTimeMin] = useState(20)
  const [calorieLevel, setCalorieLevel] = useState('med')
  const [moodTags, setMoodTags] = useState([])
  const [tasteTags, setTasteTags] = useState([])
  const [nutritionTags, setNutritionTags] = useState([])
  const [seasonTags, setSeasonTags] = useState([])
  const [ingredients, setIngredients] = useState('')
  const [steps, setSteps] = useState('')
  const [error, setError] = useState('')

  const toggle = (val, list, set) =>
    set(list.includes(val) ? list.filter((x) => x !== val) : [...list, val])

  const submit = (e) => {
    e.preventDefault()
    if (!name.trim()) { setError('Name is required'); return }
    onSave({
      id: slugify(name), name: name.trim(), emoji, photoUrl,
      cuisine, mainIngredient, timeMin: Number(timeMin), calorieLevel,
      moodTags, tasteTags, nutritionTags, seasonTags,
      ingredients: ingredients.split(',').map((s) => s.trim()).filter(Boolean),
      steps: steps.split('\n').map((s) => s.trim()).filter(Boolean),
    })
  }

  const checkboxes = (label, options, list, set) => (
    <fieldset><legend>{label}</legend>
      {options.map((o) => (
        <label key={o} className="check">
          <input type="checkbox" checked={list.includes(o)} onChange={() => toggle(o, list, set)} /> {o}
        </label>
      ))}
    </fieldset>
  )

  return (
    <form className="screen add" onSubmit={submit}>
      <h2 className="screen-title">➕ Add a new recipe</h2>
      <label>Name<input value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label>Emoji<input value={emoji} onChange={(e) => setEmoji(e.target.value)} /></label>
      <label>Photo URL<input value={photoUrl} onChange={(e) => setPhotoUrl(e.target.value)} /></label>
      <label>Cuisine<select value={cuisine} onChange={(e) => setCuisine(e.target.value)}>{CUISINES.map((c) => <option key={c}>{c}</option>)}</select></label>
      <label>Main ingredient<select value={mainIngredient} onChange={(e) => setMainIngredient(e.target.value)}>{MAIN_INGREDIENTS.map((m) => <option key={m}>{m}</option>)}</select></label>
      <label>Time (min)<input type="number" value={timeMin} onChange={(e) => setTimeMin(e.target.value)} /></label>
      <label>Calorie level<select value={calorieLevel} onChange={(e) => setCalorieLevel(e.target.value)}>{CALORIE_LEVELS.map((c) => <option key={c}>{c}</option>)}</select></label>
      {checkboxes('Mood', MOODS, moodTags, setMoodTags)}
      {checkboxes('Taste', TASTES, tasteTags, setTasteTags)}
      {checkboxes('Nutrition', NUTRITION, nutritionTags, setNutritionTags)}
      {checkboxes('Season', SEASONS, seasonTags, setSeasonTags)}
      <label>Ingredients (comma separated)<input value={ingredients} onChange={(e) => setIngredients(e.target.value)} /></label>
      <label>Steps (one per line)<textarea value={steps} onChange={(e) => setSteps(e.target.value)} /></label>
      {error && <p className="error">{error}</p>}
      <button type="submit" className="cta">💾 Save recipe</button>
      <button type="button" className="cta cta--ghost" onClick={onBack}>← Back</button>
    </form>
  )
}
