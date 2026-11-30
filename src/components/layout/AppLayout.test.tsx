import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { App } from '@/App'
import { NAV_ITEMS, findNavItem } from './navigation'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('navigation', () => {
  it('shows all 8 sections in the sidebar', () => {
    renderAt('/')
    const nav = screen.getByRole('navigation', { name: 'Main navigation' })
    for (const item of NAV_ITEMS) {
      expect(nav).toHaveTextContent(item.label)
    }
    expect(NAV_ITEMS).toHaveLength(8)
  })

  it('opens a page when its link is clicked', async () => {
    renderAt('/')
    await userEvent.click(screen.getByRole('link', { name: /Smart Replacement/ }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Smart Replacement' })).toBeInTheDocument()
  })

  it('shows a not-found page for unknown routes', () => {
    renderAt('/does-not-exist')
    expect(screen.getByText('Page not found')).toBeInTheDocument()
  })

  it('matches sub-paths to their section', () => {
    expect(findNavItem('/replacement/shift-1')?.label).toBe('Smart Replacement')
    expect(findNavItem('/')?.label).toBe('Dashboard')
    expect(findNavItem('/unknown')).toBeUndefined()
  })
})
