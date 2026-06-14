import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import DishImage from '../DishImage'

describe('DishImage', () => {
  it('renders an img with the photo url', () => {
    render(<DishImage photoUrl="https://x/y.jpg" emoji="🍲" name="Soup" />)
    expect(screen.getByRole('img', { name: 'Soup' })).toHaveAttribute('src', 'https://x/y.jpg')
  })
  it('falls back to emoji when the image errors', () => {
    render(<DishImage photoUrl="https://broken" emoji="🍲" name="Soup" />)
    fireEvent.error(screen.getByRole('img', { name: 'Soup' }))
    expect(screen.getByText('🍲')).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })
})
