import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import RecipeDetail from '../RecipeDetail'

const recipe = {
  id: 'a', name: 'Alpha', emoji: '🍲', photoUrl: '', timeMin: 25, calorieLevel: 'med',
  tasteTags: ['Light'], nutritionTags: ['Protein'],
  ingredients: ['Rice', 'Egg'], steps: ['Cook rice', 'Add egg'],
}

describe('RecipeDetail', () => {
  it('shows name, ingredients and steps', () => {
    render(<RecipeDetail recipe={recipe} onSend={() => {}} onBack={() => {}} />)
    expect(screen.getByText('Alpha')).toBeInTheDocument()
    expect(screen.getByText('Rice')).toBeInTheDocument()
    expect(screen.getByText(/Cook rice/)).toBeInTheDocument()
  })
  it('fires onSend', () => {
    const onSend = vi.fn()
    render(<RecipeDetail recipe={recipe} onSend={onSend} onBack={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: /Send to David/i }))
    expect(onSend).toHaveBeenCalled()
  })
})
