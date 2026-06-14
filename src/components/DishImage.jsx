import { useState } from 'react'

export default function DishImage({ photoUrl, emoji, name, className = '' }) {
  const [failed, setFailed] = useState(false)
  return (
    <div className={`dish-image ${className}`}>
      {failed || !photoUrl ? (
        <span className="dish-image__emoji" aria-label={name}>{emoji}</span>
      ) : (
        <img src={photoUrl} alt={name} onError={() => setFailed(true)} />
      )}
    </div>
  )
}
