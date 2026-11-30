import { lazy } from 'react'
import { Route, Routes } from 'react-router'
import { AppLayout } from '@/components/layout/AppLayout'
import { TooltipProvider } from '@/components/ui/tooltip'
import { NotFoundPage } from '@/pages/NotFoundPage'

/*
 * Code splitting: each page is a separate JS file, downloaded the first time it is opened.
 * Heavy libraries (e.g. Leaflet) are then only loaded by the pages that use them.
 * The pages use named exports, so `lazy` gets a small `{ default: ... }` adapter.
 */
const DashboardPage = lazy(() => import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })))
const SchedulePage = lazy(() => import('@/pages/SchedulePage').then((m) => ({ default: m.SchedulePage })))
const EmployeesPage = lazy(() => import('@/pages/EmployeesPage').then((m) => ({ default: m.EmployeesPage })))
const LocationsPage = lazy(() => import('@/pages/LocationsPage').then((m) => ({ default: m.LocationsPage })))
const IncidentsPage = lazy(() => import('@/pages/IncidentsPage').then((m) => ({ default: m.IncidentsPage })))
const SmartReplacementPage = lazy(() =>
  import('@/pages/SmartReplacementPage').then((m) => ({ default: m.SmartReplacementPage })),
)
const ActivityLogPage = lazy(() => import('@/pages/ActivityLogPage').then((m) => ({ default: m.ActivityLogPage })))
const SettingsPage = lazy(() => import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })))

/**
 * Route table. Paths must match NAV_ITEMS in components/layout/navigation.ts.
 * TooltipProvider lives here (not in main.tsx) so tests that render <App /> get the same tree.
 */
export function App() {
  return (
    <TooltipProvider delayDuration={300}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="schedule" element={<SchedulePage />} />
          <Route path="employees" element={<EmployeesPage />} />
          <Route path="locations" element={<LocationsPage />} />
          <Route path="incidents" element={<IncidentsPage />} />
          <Route path="replacement" element={<SmartReplacementPage />} />
          <Route path="replacement/:shiftId" element={<SmartReplacementPage />} />
          <Route path="activity" element={<ActivityLogPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </TooltipProvider>
  )
}
