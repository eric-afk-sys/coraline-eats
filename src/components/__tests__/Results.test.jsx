import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import Results from '../Results'

const recipes = [
  { id: 'a', name: 'Alpha', emoji: '🍲', photoUrl: '', tasteTags: ['Light'], nutritionTags: [], timeMin: 20 },
  { id: 'b', name: 'Beta', emoji: '🥣', photoUrl: '', tasteTags: [], nutritionTags: [], timeMin: 15 },
]

describe('Results', () => {
  it('renders each recommended dish name', () => {
    render(<Results recipes={recipes} onSelect={() => {}} onSurprise={() => {}} onBack={() => {}} />)
    expect(screen.getByText('Alpha')).toBeInTheDocument()
    expect(screen.getByText('Beta')).toBeInTheDocument()
  })
  it('shows an empty hint when no matches', () => {
    render(<Results recipes={[]} onSelect={() => {}} onSurprise={() => {}} onBack={() => {}} />)
    expect(screen.getByText(/Nothing matches today/i)).toBeInTheDocument()
  })
  it('selects a dish on click', () => {
    const onSelect = vi.fn()
    render(<Results recipes={recipes} onSelect={onSelect} onSurprise={() => {}} onBack={() => {}} />)
    fireEvent.click(screen.getByText('Alpha'))
    expect(onSelect).toHaveBeenCalledWith(recipes[0])
  })
  it('fires surprise me', () => {
    const onSurprise = vi.fn()
    render(<Results recipes={recipes} onSelect={() => {}} onSurprise={onSurprise} onBack={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: /Surprise me/i }))
    expect(onSurprise).toHaveBeenCalled()
  })
})
