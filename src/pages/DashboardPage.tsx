import { LayoutDashboard } from 'lucide-react'
import { EmptyState } from '@/components/common/EmptyState'
import { PageHeader } from '@/components/common/PageHeader'

export function DashboardPage() {
  return (
    <>
      <PageHeader title="Dashboard" description="Overview of today’s cleaning operations." />
      <EmptyState icon={LayoutDashboard} title="Dashboard is being built" description="This page is implemented in Phase 3." />
    </>
  )
}
