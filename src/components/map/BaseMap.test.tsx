import { render, screen } from '@testing-library/react'
import { BaseMap } from './BaseMap'

const BOUNDS: [[number, number], [number, number]] = [
  [60.1, 24.8],
  [60.4, 25.2],
]

function Broken(): never {
  throw new Error('Leaflet failed')
}

describe('BaseMap', () => {
  it('renders the map region with OpenStreetMap attribution', () => {
    render(
      <BaseMap bounds={BOUNDS} ariaLabel="Test map">
        {null}
      </BaseMap>,
    )
    expect(screen.getByRole('region', { name: 'Test map' })).toHaveTextContent('OpenStreetMap')
  })

  it('shows a fallback instead of crashing the page when the map fails', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {}) // React logs caught errors
    render(
      <BaseMap bounds={BOUNDS} ariaLabel="Test map">
        <Broken />
      </BaseMap>,
    )
    expect(screen.getByText(/map could not be displayed/i)).toBeInTheDocument()
    spy.mockRestore()
  })
})
