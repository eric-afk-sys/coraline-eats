import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import DavidView from '../DavidView'

const recipe = {
  id: 'a', name: 'Alpha', emoji: '🍲', photoUrl: '', timeMin: 25,
  tasteTags: ['Light'], nutritionTags: [], ingredients: ['Rice'], steps: ['Cook'],
}

describe('DavidView', () => {
  it('shows the recipe read-only with a sweet header', () => {
    render(<DavidView recipe={recipe} />)
    expect(screen.getByText(/Coraline would like you to make/i)).toBeInTheDocument()
    expect(screen.getByText('Alpha')).toBeInTheDocument()
    expect(screen.getByText('Rice')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Send to David/i })).not.toBeInTheDocument()
  })
  it('shows a friendly error when recipe is missing', () => {
    render(<DavidView recipe={null} />)
    expect(screen.getByText(/couldn't load this recipe/i)).toBeInTheDocument()
  })
  it('renders a sparse custom recipe without crashing', () => {
    render(<DavidView recipe={{ id: 'x', name: 'Sparse', emoji: '🍽', photoUrl: '', timeMin: 10 }} />)
    expect(screen.getByText('Sparse')).toBeInTheDocument()
  })
})
