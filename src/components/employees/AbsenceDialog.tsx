import { useState } from 'react'
import { toast } from 'sonner'
import { FormField, NativeSelect } from '@/components/common/FormField'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useAppStore } from '@/store/useAppStore'
import { ABSENCE_TYPES, type AbsenceType, type Employee } from '@/types'
import { toDateKey } from '@/utils/dateUtils'
import { plural } from '@/utils/formatUtils'

interface AbsenceDialogProps {
  employee: Employee
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Pre-selected type, e.g. "Sick Leave" for the "Mark as sick" button. */
  defaultType?: AbsenceType
}

/** Registers sick leave / vacation / unavailability. Affected shifts become "Needs Replacement". */
export function AbsenceDialog({ employee, open, onOpenChange, defaultType = 'Sick Leave' }: AbsenceDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card">
        <DialogHeader>
          <DialogTitle className="text-primary">Register absence — {employee.fullName}</DialogTitle>
          <DialogDescription>
            Upcoming shifts in this period are marked “Needs Replacement” and an incident is opened for each of them.
          </DialogDescription>
        </DialogHeader>
        <AbsenceForm employee={employee} defaultType={defaultType} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

function AbsenceForm({
  employee,
  defaultType,
  onDone,
}: {
  employee: Employee
  defaultType: AbsenceType
  onDone: () => void
}) {
  const addAbsence = useAppStore((s) => s.addAbsence)
  const today = toDateKey(new Date())
  const [type, setType] = useState<AbsenceType>(defaultType)
  const [from, setFrom] = useState(today)
  const [to, setTo] = useState(today)
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState<string[]>([])

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const result = addAbsence(employee.id, { type, from, to, note: note.trim() || undefined })
    if (!result.ok) {
      setErrors(result.errors)
      return
    }
    const count = result.value.affectedShifts.length
    toast.success(`${employee.fullName}: ${type} registered`, {
      description:
        count > 0
          ? `${plural(count, 'shift')} now need${count === 1 ? 's' : ''} a replacement.`
          : 'No upcoming shifts were affected.',
    })
    onDone()
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <FormField label="Type" htmlFor="absence-type">
        <NativeSelect id="absence-type" value={type} onChange={(e) => setType(e.target.value as AbsenceType)}>
          {ABSENCE_TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </NativeSelect>
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="From" htmlFor="absence-from">
          <Input id="absence-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </FormField>
        <FormField label="To (inclusive)" htmlFor="absence-to">
          <Input id="absence-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </FormField>
      </div>
      <FormField label="Note (optional)" htmlFor="absence-note">
        <Textarea id="absence-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
      </FormField>
      {errors.length > 0 && (
        <div role="alert" className="rounded-md border border-danger/30 bg-danger/5 p-3 text-sm text-danger-strong">
          {errors.join(' ')}
        </div>
      )}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit">Register {type}</Button>
      </DialogFooter>
    </form>
  )
}
