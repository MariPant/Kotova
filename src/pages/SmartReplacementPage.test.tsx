import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { App } from '@/App'
import { useAppStore } from '@/store/useAppStore'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('Smart Replacement page (main scenario)', () => {
  beforeEach(() => useAppStore.getState().resetDemoData())

  it('shows the recommendation, comparison table and rejected candidates', () => {
    renderAt('/replacement/sh-09')

    const recommendation = screen.getByRole('region', { name: 'Recommendation' })
    expect(within(recommendation).getByText(/Johanna Koskinen/)).toBeInTheDocument()

    const table = screen.getByRole('table', { name: 'Candidate comparison' })
    expect(within(table).getAllByRole('row')).toHaveLength(5) // header + 4 eligible

    const rejected = screen.getByRole('region', { name: 'Rejected candidates' })
    expect(within(rejected).getByText('Missing required skills: Floor Care.')).toBeInTheDocument()
    expect(screen.getByText(/Regular cleaner:/)).toHaveTextContent('Anna Korhonen')
  })

  it('assigns the replacement only after the manager confirms', async () => {
    const user = userEvent.setup()
    renderAt('/replacement/sh-09')

    const recommendation = screen.getByRole('region', { name: 'Recommendation' })
    await user.click(within(recommendation).getByRole('button', { name: /assign replacement/i }))

    // Nothing changed yet: a confirmation dialog is open.
    expect(useAppStore.getState().shifts.find((s) => s.id === 'sh-09')?.employeeId).toBe('emp-01')
    const dialog = screen.getByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Assign replacement' }))

    expect(useAppStore.getState().shifts.find((s) => s.id === 'sh-09')).toMatchObject({
      employeeId: 'emp-07',
      status: 'Confirmed',
    })
    expect(screen.getByRole('status')).toHaveTextContent('Johanna Koskinen now covers this shift')
  })

  it('lets the manager pick another candidate from the table', async () => {
    const user = userEvent.setup()
    renderAt('/replacement/sh-09')
    await user.click(screen.getByRole('button', { name: /Sanna Lehtonen/ }))
    const details = screen.getByRole('region', { name: 'Details for Sanna Lehtonen' })
    expect(
      within(details).getByText('Previously worked at this customer location (1 completed visit).'),
    ).toBeInTheDocument()
  })

  it('shows the map with the estimated-journey disclaimer', () => {
    renderAt('/replacement/sh-09')
    const map = screen.getByRole('region', { name: 'Map' })
    expect(within(map).getByText(/Johanna Koskinen’s estimated journey/)).toBeInTheDocument()
    expect(within(map).getByText(/not real road routes/)).toBeInTheDocument()
    expect(within(map).getByRole('list', { name: 'Map legend' })).toBeInTheDocument()
  })
})
