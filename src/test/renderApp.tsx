import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { App } from '@/App'

/**
 * Renders the whole app at a URL and waits until the (lazy-loaded) page has appeared,
 * recognised by its <h1>. After this, synchronous getBy* queries work as usual.
 */
export async function renderApp(path: string) {
  const result = render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
  // hidden: true -> also works when a URL opens a modal sheet, which hides the page from assistive tech.
  await screen.findByRole('heading', { level: 1, hidden: true })
  return result
}
