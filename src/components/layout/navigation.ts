import {
  CalendarDays,
  History,
  LayoutDashboard,
  MapPin,
  Settings,
  Sparkles,
  TriangleAlert,
  Users,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  path: string
  label: string
  description: string
  icon: LucideIcon
  /** Visually emphasised in the sidebar (the key feature of the app). */
  highlight?: boolean
}

/**
 * Single source of truth for navigation.
 * Used by the sidebar, the top bar title and the router in App.tsx,
 * so a page is added in one place only.
 */
export const NAV_ITEMS: NavItem[] = [
  { path: '/', label: 'Dashboard', description: 'Overview of today’s operations', icon: LayoutDashboard },
  { path: '/schedule', label: 'Schedule', description: 'Plan and manage shifts', icon: CalendarDays },
  { path: '/employees', label: 'Employees', description: 'Cleaners, skills and availability', icon: Users },
  { path: '/locations', label: 'Locations', description: 'Customers and cleaning sites', icon: MapPin },
  {
    path: '/incidents',
    label: 'Tasks & Incidents',
    description: 'Absences, urgent requests and deadlines',
    icon: TriangleAlert,
  },
  {
    path: '/replacement',
    label: 'Smart Replacement',
    description: 'Find the best replacement cleaner',
    icon: Sparkles,
    highlight: true,
  },
  { path: '/activity', label: 'Activity Log', description: 'History of all changes', icon: History },
  { path: '/settings', label: 'Settings', description: 'Costs, limits and matching weights', icon: Settings },
]

export function findNavItem(pathname: string): NavItem | undefined {
  // "/" must match exactly; other items also match their sub-paths (e.g. /replacement/s-12).
  return NAV_ITEMS.find((item) =>
    item.path === '/' ? pathname === '/' : pathname === item.path || pathname.startsWith(`${item.path}/`),
  )
}
