import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import Home from '../Home'

describe('Home', () => {
  it('renders greeting and the two dropdowns', () => {
    render(<Home onFind={() => {}} onBrowse={() => {}} />)
    expect(screen.getByText(/what's your vibe today/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/cuisine/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/main ingredient/i)).toBeInTheDocument()
  })
  it('calls onFind with chosen filters', () => {
    const onFind = vi.fn()
    render(<Home onFind={onFind} onBrowse={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: /Tired/ }))
    fireEvent.change(screen.getByLabelText(/cuisine/i), { target: { value: 'Japanese' } })
    fireEvent.click(screen.getByRole('button', { name: /Find my dish/i }))
    expect(onFind).toHaveBeenCalledWith(expect.objectContaining({
      moods: ['Tired'], cuisine: 'Japanese', mainIngredient: null,
    }))
  })
  it('calls onBrowse when browsing', () => {
    const onBrowse = vi.fn()
    render(<Home onFind={() => {}} onBrowse={onBrowse} />)
    fireEvent.click(screen.getByRole('button', { name: /Browse full menu/i }))
    expect(onBrowse).toHaveBeenCalled()
  })
})
