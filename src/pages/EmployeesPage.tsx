import { Users } from 'lucide-react'
import { EmptyState } from '@/components/common/EmptyState'
import { PageHeader } from '@/components/common/PageHeader'

export function EmployeesPage() {
  return (
    <>
      <PageHeader title="Employees" description="Cleaners, their skills, certifications and availability." />
      <EmptyState icon={Users} title="Employees is being built" description="This page is implemented in Phase 3." />
    </>
  )
}
