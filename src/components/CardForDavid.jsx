import { useRef, useState } from 'react'
import DishImage from './DishImage'
import { downloadCardImage } from '../lib/cardImage'
import { encodeRecipeLink } from '../lib/share'

export default function CardForDavid({ recipe, builtinIds, onBack }) {
  const cardRef = useRef(null)
  const [copied, setCopied] = useState(false)

  const save = () => downloadCardImage(cardRef.current, recipe.id)
  const copyLink = async () => {
    const url = encodeRecipeLink(recipe, builtinIds)
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="screen card-screen">
      <div className="love-card" ref={cardRef}>
        <div className="love-card__header">💕 CORALINE WOULD LIKE… 💕</div>
        <DishImage photoUrl={recipe.photoUrl} emoji={recipe.emoji} name={recipe.name} className="love-card__hero" />
        <div className="love-card__body">
          <div className="love-card__name">{recipe.name}</div>
          <div className="dish-card__meta">⏱ {recipe.timeMin} min · {[...recipe.tasteTags, ...recipe.nutritionTags].join(' · ')}</div>
          <div className="love-card__section"><b>🛒</b> {recipe.ingredients.join(', ')}</div>
          <ol className="love-card__steps">{recipe.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
          <div className="love-card__love">"Made with love, cook with love 💕"</div>
        </div>
      </div>
      <button type="button" className="cta" onClick={save}>⬇ Save image</button>
      <button type="button" className="cta cta--ghost" onClick={copyLink}>{copied ? '✓ Copied!' : '🔗 Copy link for David'}</button>
      <button type="button" className="cta cta--ghost" onClick={onBack}>← Back</button>
    </div>
  )
}
