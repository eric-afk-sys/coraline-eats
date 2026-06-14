import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import Browse from '../Browse'
import * as storage from '../../lib/storage'

const recipes = [
  { id: 'a', name: 'Sushi', emoji: '🍣', photoUrl: '', cuisine: 'Japanese', mainIngredient: 'Fish', tasteTags: [], nutritionTags: [], timeMin: 20 },
  { id: 'b', name: 'Pasta', emoji: '🍝', photoUrl: '', cuisine: 'Italian', mainIngredient: 'Noodles/Rice', tasteTags: [], nutritionTags: [], timeMin: 25 },
]

describe('Browse', () => {
  it('lists all recipes by default', () => {
    render(<Browse recipes={recipes} onSelect={() => {}} onAdd={() => {}} onBack={() => {}} />)
    expect(screen.getByText('Sushi')).toBeInTheDocument()
    expect(screen.getByText('Pasta')).toBeInTheDocument()
  })
  it('filters by cuisine dropdown', () => {
    render(<Browse recipes={recipes} onSelect={() => {}} onAdd={() => {}} onBack={() => {}} />)
    fireEvent.change(screen.getByLabelText(/filter cuisine/i), { target: { value: 'Italian' } })
    expect(screen.queryByText('Sushi')).not.toBeInTheDocument()
    expect(screen.getByText('Pasta')).toBeInTheDocument()
  })
  it('selects a recipe and opens add', () => {
    const onSelect = vi.fn(); const onAdd = vi.fn()
    render(<Browse recipes={recipes} onSelect={onSelect} onAdd={onAdd} onBack={() => {}} />)
    fireEvent.click(screen.getByText('Sushi'))
    expect(onSelect).toHaveBeenCalledWith(recipes[0])
    fireEvent.click(screen.getByRole('button', { name: /Add new recipe/i }))
    expect(onAdd).toHaveBeenCalled()
  })
  it('exports data via the export button', () => {
    const spy = vi.spyOn(storage, 'exportData').mockReturnValue('{}')
    render(<Browse recipes={recipes} onSelect={() => {}} onAdd={() => {}} onBack={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: /Export/i }))
    expect(spy).toHaveBeenCalled()
  })
})
