import { Route, Routes } from 'react-router'
import { AppLayout } from '@/components/layout/AppLayout'
import { TooltipProvider } from '@/components/ui/tooltip'
import { ActivityLogPage } from '@/pages/ActivityLogPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { EmployeesPage } from '@/pages/EmployeesPage'
import { IncidentsPage } from '@/pages/IncidentsPage'
import { LocationsPage } from '@/pages/LocationsPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { SchedulePage } from '@/pages/SchedulePage'
import { SettingsPage } from '@/pages/SettingsPage'
import { SmartReplacementPage } from '@/pages/SmartReplacementPage'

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
