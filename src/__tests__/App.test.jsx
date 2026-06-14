import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'

vi.mock('../data/recipes.json', () => ({
  default: [{
    id: 'miso-soup', name: 'Miso Soup', emoji: '🍲', photoUrl: '',
    cuisine: 'Japanese', mainIngredient: 'Fish', timeMin: 25, calorieLevel: 'med',
    moodTags: ['Tired'], tasteTags: ['Light'], nutritionTags: ['Protein'],
    seasonTags: ['Summer'], ingredients: ['Miso'], steps: ['Boil'],
  }],
}))

import App from '../App'

beforeEach(() => { localStorage.clear(); window.history.replaceState({}, '', '/') })

describe('App navigation', () => {
  it('starts on Home', () => {
    render(<App />)
    expect(screen.getByText(/what's your vibe today/i)).toBeInTheDocument()
  })
  it('flows Home → Results → Detail → Card', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /Find my dish/i }))
    fireEvent.click(screen.getByText('Miso Soup'))           // results → detail
    fireEvent.click(screen.getByRole('button', { name: /Send to David/i }))
    expect(screen.getByText(/CORALINE WOULD LIKE/i)).toBeInTheDocument()
  })
  it('renders DavidView when ?id= is present', () => {
    window.history.replaceState({}, '', '/?id=miso-soup')
    render(<App />)
    expect(screen.getByText(/Coraline would like you to make/i)).toBeInTheDocument()
  })
})
