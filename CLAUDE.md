# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Kotova Workforce — an independent demo (internship assignment) of a cleaning-operations management app
inspired by kotova.fi. Not an official Kotova system; all data is fictional. Do not use the real Kotova logo.
The original brief (`docs/assignment-brief.md`), brand research and architecture plan live in `docs/`;
`docs/testing.md` maps the brief's 16 required test areas to test files.

The project is built phase by phase (see `docs/phase-1-brand-and-architecture.md`). Stop after each phase for
the author's review: they must be able to explain every part of the code in an interview, so prefer simple,
readable code over clever abstractions.

## Commands

- `npm run dev` — Vite dev server
- `npm run build` — type check (`tsc -b`) + production build
- `npm run typecheck` — TypeScript only
- `npm test` — Vitest once; `npm run test:watch` for watch mode
- Single test file: `npx vitest run src/path/to/file.test.ts`; single test: add `-t "test name"`
- `npm run test:coverage` — coverage report (generated `components/ui` excluded)
- `npm run format` / `npm run format:check` — Prettier (single quotes, no semicolons, width 120)

Local Node is 20.11, so Vite is pinned to v6 (Vite 7 needs Node 20.19+). The global npm 10.2.4 crashes with
`Cannot read properties of null (reading 'edgesOut')` when adding packages; use `npx -y npm@10.9 install <pkg>`.

## Architecture

Layers, dependencies point down only:

1. `src/pages`, `src/components` — React UI. `components/ui` are shadcn/ui components (CLI-generated, then
   brand-tuned); `components/layout/navigation.ts` is the single source for sidebar items and page titles, and
   routes in `App.tsx` must match it.
2. `src/store` — Zustand store: holds data, calls services, writes the activity log, persists.
3. `src/services` — business logic as pure TypeScript functions (no React, no LocalStorage). Settings (cost/km,
   road multiplier, travel buffer, weights, max hours) are passed in as arguments, never hard-coded.
4. `src/utils`, `src/types`, `src/data` — pure helpers, domain models, demo seed data.

Smart Replacement rule: availability, skills, certifications, overlaps, travel feasibility and max weekly hours
are hard eligibility filters with a rejection reason; only eligible candidates are scored. Distances are
Haversine × road multiplier and must be labelled "estimated" in the UI. A replacement is only applied after
manager confirmation.

Pages are lazy-loaded (`React.lazy` in `App.tsx`, `Suspense` in `AppLayout`). Tests that render the whole app must
use `renderApp()` from `src/test/renderApp.tsx`, which waits for the page's `<h1>`.

## Styling

All colours/fonts come from `src/styles/brand-tokens.css` (values extracted from kotova.fi) and are mapped to
Tailwind/shadcn names in `src/index.css` (`bg-primary`, `text-secondary`, `text-muted-foreground`, ...).
Never use raw HEX values in components. Dates are shown as `dd.MM.yyyy`, times in 24 h, currency EUR.

## Demo data

`src/data/createDemoData(now)` builds the data set relative to the current date: shifts for "today" are today, and
the main Smart Replacement scenario (Anna Korhonen sick, Pasila Office Center 07:00–12:00, shift `sh-09`) is on the
next Monday, so the scenario week's workloads are identical on any weekday. The header comment in
`src/data/employees.ts` maps each employee to the replacement case they demonstrate (eligible, overlap, missing
skill/cert, travel infeasible, weekly limit, ...). `src/data/demoData.test.ts` guards those invariants — keep it
passing when editing seed data. Changing the `AppData` shape requires bumping `SCHEMA_VERSION` (old LocalStorage
data is then ignored).

## Maps

Leaflet + React Leaflet with free OpenStreetMap tiles (`src/components/map`). Map data is prepared by pure functions in
`src/services/mapService.ts`; components only draw it. `BaseMap` shows a notice when tiles fail and an error-boundary
fallback when the map cannot render, so pages never depend on the map. Marker colours come from CSS classes in
`map.css` (brand tokens). Pass `className` as a component prop, not inside `pathOptions` (react-leaflet applies
`pathOptions` via `setStyle`, which ignores `className`), and change the `key` when the class must change.
Journey lines are straight lines and must be labelled as estimates, never as road routes.
