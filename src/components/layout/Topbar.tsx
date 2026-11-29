import { useState } from 'react'
import { useLocation } from 'react-router'
import { format } from 'date-fns'
import { Menu } from 'lucide-react'
import { ResetDemoDataButton } from '@/components/common/ResetDemoDataButton'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { SidebarContent } from './Sidebar'
import { findNavItem } from './navigation'

export function Topbar() {
  const { pathname } = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const current = findNavItem(pathname)

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-card/95 px-4 backdrop-blur sm:px-6">
      {/* Mobile: open the sidebar as a drawer */}
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        aria-label="Open navigation"
        onClick={() => setMobileOpen(true)}
      >
        <Menu />
      </Button>
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-64 border-0 p-0" aria-describedby={undefined}>
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarContent onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <p className="truncate font-heading text-base font-bold text-primary">{current?.label ?? 'Kotova Workforce'}</p>

      <div className="ml-auto flex items-center gap-3 text-sm text-muted-foreground">
        {/* Finnish date format DD.MM.YYYY */}
        <span className="hidden sm:inline">{format(new Date(), 'dd.MM.yyyy')}</span>
        <span className="rounded-full bg-secondary-soft px-2.5 py-1 text-xs font-semibold text-secondary">Demo</span>
        <ResetDemoDataButton />
      </div>
    </header>
  )
}
