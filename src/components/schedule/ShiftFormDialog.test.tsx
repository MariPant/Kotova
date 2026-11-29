import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createDemoContext } from '@/data/demoContext'
import { useAppStore } from '@/store/useAppStore'
import { ShiftFormDialog } from './ShiftFormDialog'

describe('ShiftFormDialog', () => {
  beforeEach(() => useAppStore.getState().resetDemoData())

  // Pasila office on the scenario Monday afternoon: needs Office Cleaning + Floor Care.
  async function fillPasilaShift(employeeId: string) {
    const date = createDemoContext(new Date()).scenarioDate
    render(<ShiftFormDialog open onOpenChange={() => {}} defaultDate={date} />)
    const user = userEvent.setup()
    await user.selectOptions(screen.getByLabelText('Location'), 'loc-01')
    await user.clear(screen.getByLabelText('Start'))
    await user.type(screen.getByLabelText('Start'), '13:00')
    await user.clear(screen.getByLabelText('End'))
    await user.type(screen.getByLabelText('End'), '15:00')
    await user.selectOptions(screen.getByLabelText('Employee'), employeeId)
    return user
  }

  it('explains why an assignment is invalid and blocks saving', async () => {
    await fillPasilaShift('emp-03') // Liisa: no Floor Care
    expect(screen.getByText('Missing required skills: Floor Care.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Create shift' })).toBeDisabled()
  })

  it('saves a valid assignment to the store', async () => {
    const before = useAppStore.getState().shifts.length
    const user = await fillPasilaShift('emp-05') // Sanna: qualified and free
    expect(screen.getByText(/Sanna Lehtonen can work this shift/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Create shift' }))
    expect(useAppStore.getState().shifts).toHaveLength(before + 1)
    expect(useAppStore.getState().activityLog[0]?.action).toBe('Employee Assigned')
  })
})
