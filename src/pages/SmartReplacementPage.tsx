import { Sparkles } from 'lucide-react'
import { EmptyState } from '@/components/common/EmptyState'
import { PageHeader } from '@/components/common/PageHeader'

export function SmartReplacementPage() {
  return (
    <>
      <PageHeader title="Smart Replacement" description="Find the most suitable replacement while minimising travel cost and keeping customer continuity." />
      <EmptyState icon={Sparkles} title="Smart Replacement is being built" description="This page is implemented in Phase 4." />
    </>
  )
}
