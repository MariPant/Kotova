import { MapPin } from 'lucide-react'
import { EmptyState } from '@/components/common/EmptyState'
import { PageHeader } from '@/components/common/PageHeader'

export function LocationsPage() {
  return (
    <>
      <PageHeader title="Locations" description="Customers, cleaning sites and regular cleaners." />
      <EmptyState icon={MapPin} title="Locations is being built" description="This page is implemented in Phase 3." />
    </>
  )
}
