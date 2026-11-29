import { NavLink } from 'react-router'
import { cn } from '@/lib/utils'
import { BrandMark } from './BrandMark'
import { NAV_ITEMS } from './navigation'

interface SidebarContentProps {
  /** Called after a link is clicked (used to close the mobile drawer). */
  onNavigate?: () => void
}

/** Sidebar body. Rendered as a fixed column on desktop and inside a drawer on mobile. */
export function SidebarContent({ onNavigate }: SidebarContentProps) {
  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="px-5 py-6">
        <BrandMark />
      </div>

      <nav aria-label="Main navigation" className="flex-1 space-y-1 px-3">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/'}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'group flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors',
                isActive ? 'bg-white text-primary shadow-sm' : 'text-white/80 hover:bg-white/10 hover:text-white',
              )
            }
          >
            {({ isActive }) => (
              <>
                <item.icon
                  aria-hidden="true"
                  className={cn('size-[18px]', isActive ? 'text-secondary' : 'text-white/70 group-hover:text-white')}
                />
                <span className="flex-1">{item.label}</span>
                {item.highlight && (
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase',
                      isActive ? 'bg-secondary text-white' : 'bg-secondary/80 text-white',
                    )}
                  >
                    Key
                  </span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="m-3 rounded-md border border-white/15 bg-white/5 p-3 text-[11px] leading-relaxed text-white/70">
        Independent demo prototype. Not an official Kotova system. All data is fictional.
      </div>
    </div>
  )
}

export function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
      <SidebarContent />
    </aside>
  )
}
