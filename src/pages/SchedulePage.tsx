import { CalendarDays } from 'lucide-react'
import { EmptyState } from '@/components/common/EmptyState'
import { PageHeader } from '@/components/common/PageHeader'

export function SchedulePage() {
  return (
    <>
      <PageHeader title="Schedule" description="Plan, assign and move shifts." />
      <EmptyState icon={CalendarDays} title="Schedule is being built" description="This page is implemented in Phase 3." />
    </>
  )
}
