import { RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useAppStore } from '@/store/useAppStore'
import { ConfirmDialog } from './ConfirmDialog'

export function ResetDemoDataButton() {
  const resetDemoData = useAppStore((state) => state.resetDemoData)

  return (
    <ConfirmDialog
      trigger={
        <Button variant="outline" size="sm">
          <RotateCcw />
          <span className="hidden sm:inline">Reset Demo Data</span>
        </Button>
      }
      title="Reset demo data?"
      description="All changes (shifts, employees, locations, incidents and settings) will be replaced with the original demo data set. This cannot be undone."
      confirmLabel="Reset Demo Data"
      destructive
      onConfirm={() => {
        resetDemoData()
        toast.success('Demo data restored')
      }}
    />
  )
}
