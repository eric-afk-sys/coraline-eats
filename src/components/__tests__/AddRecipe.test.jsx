import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import AddRecipe from '../AddRecipe'

describe('AddRecipe', () => {
  it('submits a normalized recipe with a kebab-case id', () => {
    const onSave = vi.fn()
    render(<AddRecipe onSave={onSave} onBack={() => {}} />)
    fireEvent.change(screen.getByLabelText(/name/i), { target: { value: 'My Special Dish' } })
    fireEvent.change(screen.getByLabelText(/ingredients/i), { target: { value: 'Egg, Rice' } })
    fireEvent.change(screen.getByLabelText(/steps/i), { target: { value: 'Cook rice\nFry egg' } })
    fireEvent.click(screen.getByRole('button', { name: /Save recipe/i }))
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
      id: 'my-special-dish', name: 'My Special Dish',
      ingredients: ['Egg', 'Rice'], steps: ['Cook rice', 'Fry egg'],
    }))
  })
  it('does not submit without a name', () => {
    const onSave = vi.fn()
    render(<AddRecipe onSave={onSave} onBack={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: /Save recipe/i }))
    expect(onSave).not.toHaveBeenCalled()
    expect(screen.getByText(/name is required/i)).toBeInTheDocument()
  })
})
