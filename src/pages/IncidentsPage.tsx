import { TriangleAlert } from 'lucide-react'
import { EmptyState } from '@/components/common/EmptyState'
import { PageHeader } from '@/components/common/PageHeader'

export function IncidentsPage() {
  return (
    <>
      <PageHeader title="Tasks & Incidents" description="Absences, urgent requests and deadlines." />
      <EmptyState
        icon={TriangleAlert}
        title="Tasks & Incidents is being built"
        description="This page is implemented in Phase 5."
      />
    </>
  )
}
