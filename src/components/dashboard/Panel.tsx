import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import { cn } from '@/lib/utils'

interface PanelProps {
  title: string
  description?: string
  /** "View all" style link in the header. */
  link?: { to: string; label: string }
  actions?: ReactNode
  children: ReactNode
  className?: string
}

/** White card with a header, used for every dashboard section. */
export function Panel({ title, description, link, actions, children, className }: PanelProps) {
  return (
    <section className={cn('flex flex-col rounded-lg border bg-card', className)} aria-label={title}>
      <header className="flex flex-wrap items-start justify-between gap-2 border-b px-4 py-3">
        <div>
          <h2 className="text-base font-bold text-primary">{title}</h2>
          {description && <p className="text-xs text-muted-foreground">{description}</p>}
        </div>
        {actions}
        {link && (
          <Link
            to={link.to}
            className="inline-flex items-center gap-1 text-sm font-semibold text-secondary hover:text-primary"
          >
            {link.label} <ArrowRight aria-hidden="true" className="size-3.5" />
          </Link>
        )}
      </header>
      <div className="flex-1 p-4">{children}</div>
    </section>
  )
}
