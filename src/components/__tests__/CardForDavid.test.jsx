import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'

vi.mock('../../lib/cardImage', () => ({ downloadCardImage: vi.fn().mockResolvedValue('data:...') }))
import { downloadCardImage } from '../../lib/cardImage'
import CardForDavid from '../CardForDavid'

const recipe = {
  id: 'miso-soup', name: 'Miso Soup', emoji: '🍲', photoUrl: '', timeMin: 25,
  tasteTags: ['Light'], nutritionTags: ['Protein'], ingredients: ['Miso'], steps: ['Boil'],
}

beforeEach(() => {
  Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue() } })
})

describe('CardForDavid', () => {
  it('renders the love card with the dish name', () => {
    render(<CardForDavid recipe={recipe} builtinIds={new Set(['miso-soup'])} onBack={() => {}} />)
    expect(screen.getByText(/CORALINE WOULD LIKE/i)).toBeInTheDocument()
    expect(screen.getByText('Miso Soup')).toBeInTheDocument()
  })
  it('saves an image on click', async () => {
    render(<CardForDavid recipe={recipe} builtinIds={new Set(['miso-soup'])} onBack={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: /Save image/i }))
    await waitFor(() => expect(downloadCardImage).toHaveBeenCalled())
  })
  it('copies a link for David', async () => {
    render(<CardForDavid recipe={recipe} builtinIds={new Set(['miso-soup'])} onBack={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: /Copy link/i }))
    await waitFor(() => expect(navigator.clipboard.writeText).toHaveBeenCalledWith(expect.stringContaining('?id=miso-soup')))
  })
})
