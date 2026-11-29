import { History } from 'lucide-react'
import { EmptyState } from '@/components/common/EmptyState'
import { PageHeader } from '@/components/common/PageHeader'

export function ActivityLogPage() {
  return (
    <>
      <PageHeader title="Activity Log" description="Audit history of all changes." />
      <EmptyState
        icon={History}
        title="Activity Log is being built"
        description="This page is implemented in Phase 5."
      />
    </>
  )
}
