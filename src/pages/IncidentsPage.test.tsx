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

describe('Tasks & Incidents page', () => {
  beforeEach(() => useAppStore.getState().resetDemoData())

  it('lists active incidents, highlights the overdue one and offers Smart Replacement for the absence', () => {
    renderAt('/incidents')
    const list = screen.getByRole('list', { name: 'Incidents' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(4) // resolved one is hidden by default

    const overdue = within(list).getByText('Clinic window cleaning has no cleaner').closest('li')!
    expect(within(overdue).getByText('Overdue')).toBeInTheDocument()
    expect(within(overdue).getByText(/Overdue since/)).toBeInTheDocument()

    const absence = within(list).getByText('Anna Korhonen reported sick').closest('li')!
    expect(within(absence).getByRole('link', { name: /start smart replacement/i })).toHaveAttribute(
      'href',
      '/replacement/sh-09',
    )
  })

  it('filters by the overdue tile', async () => {
    const user = userEvent.setup()
    renderAt('/incidents')
    await user.click(screen.getByRole('button', { name: /^Overdue/ }))
    const list = screen.getByRole('list', { name: 'Incidents' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(1)
  })

  it('creates an incident through the form and logs it', async () => {
    const user = userEvent.setup()
    renderAt('/incidents')
    await user.click(screen.getByRole('button', { name: /new incident/i }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: /create incident/i }))
    expect(within(dialog).getByText('Enter a short title.')).toBeInTheDocument() // Zod validation

    await user.type(within(dialog).getByLabelText('Title'), 'Broken vacuum cleaner')
    await user.selectOptions(within(dialog).getByLabelText('Priority'), 'High')
    await user.click(within(dialog).getByRole('button', { name: /create incident/i }))

    expect(screen.getByText('Broken vacuum cleaner')).toBeInTheDocument()
    expect(useAppStore.getState().activityLog[0]?.action).toBe('Incident Created')
  })

  it('resolves an incident only after confirmation', async () => {
    const user = userEvent.setup()
    renderAt('/incidents?incident=inc-02')
    const sheet = screen.getByRole('dialog')
    await user.click(within(sheet).getByRole('button', { name: /resolve/i }))
    expect(useAppStore.getState().incidents.find((i) => i.id === 'inc-02')?.status).toBe('Open')

    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Resolve' }))
    expect(useAppStore.getState().incidents.find((i) => i.id === 'inc-02')?.status).toBe('Resolved')
    expect(useAppStore.getState().activityLog[0]?.action).toBe('Incident Resolved')
  })
})

describe('Activity Log page', () => {
  beforeEach(() => useAppStore.getState().resetDemoData())

  it('shows the audit trail and filters it by action', async () => {
    const user = userEvent.setup()
    renderAt('/activity')
    expect(screen.getByText('Demo data restored to the original data set.')).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Action'), 'Demo Data Reset')
    expect(screen.getByText(/Showing 1 of 1/)).toBeInTheDocument()
  })
})
