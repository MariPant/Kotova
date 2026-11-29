import { History, Star, UserPlus } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { FamiliarityLevel } from '@/utils/scoringUtils'

const STYLES: Record<FamiliarityLevel, { icon: typeof Star; className: string }> = {
  'Regular Cleaner': { icon: Star, className: 'bg-primary text-primary-foreground border-primary' },
  'Previous Cleaner': { icon: History, className: 'bg-secondary-soft text-secondary border-secondary/25' },
  'New Replacement': { icon: UserPlus, className: 'bg-muted text-muted-foreground border-border' },
}

/** Customer continuity indicator: icon + label, never colour alone. */
export function FamiliarityBadge({ level }: { level: FamiliarityLevel }) {
  const { icon: Icon, className } = STYLES[level]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold whitespace-nowrap',
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-3" />
      {level}
    </span>
  )
}
