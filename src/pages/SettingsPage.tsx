import { Settings } from 'lucide-react'
import { EmptyState } from '@/components/common/EmptyState'
import { PageHeader } from '@/components/common/PageHeader'

export function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" description="Travel costs, working-hour limits and matching weights." />
      <EmptyState icon={Settings} title="Settings is being built" description="This page is implemented in Phase 3." />
    </>
  )
}
