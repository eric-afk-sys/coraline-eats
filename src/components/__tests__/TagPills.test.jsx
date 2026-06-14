import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import TagPills from '../TagPills'

describe('TagPills', () => {
  it('renders an option per value', () => {
    render(<TagPills options={['A', 'B']} selected={[]} onChange={() => {}} />)
    expect(screen.getByRole('button', { name: /A/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /B/ })).toBeInTheDocument()
  })
  it('marks selected pills as pressed', () => {
    render(<TagPills options={['A', 'B']} selected={['A']} onChange={() => {}} />)
    expect(screen.getByRole('button', { name: /A/ })).toHaveAttribute('aria-pressed', 'true')
  })
  it('toggles selection on click', () => {
    const onChange = vi.fn()
    render(<TagPills options={['A', 'B']} selected={['A']} onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: /B/ }))
    expect(onChange).toHaveBeenCalledWith(['A', 'B'])
    fireEvent.click(screen.getByRole('button', { name: /A/ }))
    expect(onChange).toHaveBeenCalledWith([])
  })
})
