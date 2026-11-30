import { Suspense } from 'react'
import { Outlet } from 'react-router'
import { LoaderCircle } from 'lucide-react'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'

/** Shell shared by all pages: sidebar on the left, top bar, and the routed page in <Outlet />. */
export function AppLayout() {
  return (
    <div className="min-h-full">
      <Sidebar />
      <div className="flex min-h-full flex-col lg:pl-64">
        <Topbar />
        <main className="mx-auto w-full max-w-[1400px] flex-1 p-4 sm:p-6 lg:p-8">
          {/* Pages are loaded on demand (see App.tsx); the shell stays visible meanwhile. */}
          <Suspense fallback={<PageLoading />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}

function PageLoading() {
  return (
    <p role="status" className="flex items-center gap-2 py-16 text-sm text-muted-foreground">
      <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> Loading…
    </p>
  )
}
