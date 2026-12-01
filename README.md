# Kotova Workforce — Smart Cleaning Operations Management

**Live demo:** https://kotova-seven.vercel.app

> **Independent demo.** Kotova Workforce is an internship / portfolio prototype inspired by the public website of
> [Kotova](https://kotova.fi/). It is **not** an official Kotova system and is not connected to, endorsed by or
> integrated with Kotova or any of its systems. All employees, customers, addresses and events are **fictional**.
> The real Kotova logo is not used; the app uses a text wordmark.

## Project overview

A browser-based workforce management tool for a cleaning company in the Helsinki metropolitan area. Managers plan
shifts, manage cleaners and customer locations, handle absences and incidents — and, as the key feature, find the
best replacement when a cleaner is suddenly unavailable.

Everything runs in the browser: data is stored in LocalStorage and the app works without a backend.

## Business problem

When a cleaner calls in sick at 06:00, a manager has to find a replacement quickly. A good replacement must:

- be **allowed** to do the job: available, not already booked, has the required skills and certificates, does not
  exceed the weekly working-time limit, and can travel between shifts in time;
- be **sensible** for the business: short travel (cost and time), fair workload,
  and — following Kotova's principle of a _familiar cleaner for recurring customers_ — preferably someone the customer
  already knows.

Doing this by hand with phone calls and spreadsheets is slow and error-prone. Kotova Workforce checks all rules
automatically, ranks the candidates with a transparent score and explains every recommendation. The manager makes
the final decision.

## Main features

| Page                        | What it does                                                                                                                                                                                                 |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Dashboard**         | Key figures, urgent issues, employee availability, today's and upcoming shifts, operations map, weekly workload, estimated travel costs, recent activity.                                                    |
| **Schedule**          | Day / week / month calendar, filters, create / edit / delete / reassign shifts. Every assignment is validated live; invalid assignments cannot be saved.                                                     |
| **Employees**         | Cleaners with skills, certificates, weekly availability, home location and weekly limit. Recording an absence marks affected shifts as _Needs Replacement_ and opens incidents automatically.              |
| **Locations**         | Customers and sites with required skills / certificates, regular cleaner, visit history and cleaners familiar with the customer.                                                                             |
| **Tasks & Incidents** | Priorities, deadlines, overdue highlighting, assigned manager and reassignment, resolve / cancel / reopen, filters and sorting, _Start Smart Replacement_ directly from an incident.                       |
| **Smart Replacement** | Eligibility check, ranked candidate comparison, score breakdown, "why recommended" explanations, rejected candidates with reasons, map of the estimated journey, assignment only after manager confirmation. |
| **Activity Log**      | Automatic audit trail of every change, filterable by text, action, employee, location and date range.                                                                                                        |
| **Settings**          | Cost per km, road multiplier, average speed, travel buffer, default weekly limit, max matching distance and the scoring weights — all used by the real calculations.                                        |

Also: **Reset Demo Data** (top bar), persistence across page refreshes, responsive layout, dates as `DD.MM.YYYY`,
24-hour times, amounts in EUR.

## Technology stack

| Area       | Choice                                                               |
| ---------- | -------------------------------------------------------------------- |
| UI         | React 19, TypeScript (strict), Vite 6                                |
| Styling    | Tailwind CSS 4, shadcn/ui (Radix UI), Lucide icons                   |
| Routing    | React Router 7                                                       |
| State      | Zustand 5 (persisted to LocalStorage through a repository interface) |
| Forms      | React Hook Form + Zod                                                |
| Dates      | date-fns                                                             |
| Maps       | Leaflet + React Leaflet with free OpenStreetMap tiles (no API key)   |
| Tests      | Vitest, React Testing Library, jsdom                                 |
| Formatting | Prettier                                                             |

## Architecture

```
src/
  pages/, components/   React UI only (components/ui = shadcn/ui primitives)
  store/                Zustand store: the only place that changes data; writes the Activity Log; persists
  services/             Business logic as pure TypeScript functions (no React, no LocalStorage)
  utils/                Small pure helpers: dates, distances, formatting, scoring formulas
  types/                Domain models (Employee, Location, Shift, Incident, ActivityLogEntry, AppSettings)
  data/                 Fictional demo data, generated relative to the current date
  styles/brand-tokens.css  Brand colours and fonts (single source of truth)
```

Key decisions:

- **Dependencies point downwards only** (UI → store → services → utils/types). The Smart Replacement engine is plain
  TypeScript and fully unit-tested without React.
- **One rule set for assignments.** `validateAssignment` is used by the shift form (live feedback), the store (blocks
  saving) and the Smart Replacement engine (hard filters). A rule can never differ between screens.
- **Derived values are never stored.** Employee status, weekly hours, dashboard figures and travel costs are computed
  from shifts, so they are always consistent after any change.
- **Storage behind an interface.** `DataRepository` has a LocalStorage implementation (app) and an in-memory one
  (tests). Saved data carries a schema version; corrupted or outdated data is ignored instead of crashing the app.
  A real backend could replace the repository without touching the business logic.
- **Testable store.** `createAppStore(repository, clock)` lets tests inject storage and a fixed time.
- **Code splitting.** Pages are lazy-loaded; Leaflet is only downloaded by pages that show a map.

More detail: [`docs/phase-1-brand-and-architecture.md`](docs/phase-1-brand-and-architecture.md).

## Kotova brand identity

Colours and fonts were **extracted from the public kotova.fi CSS** (Elementor global tokens) and the public logo SVG,
not guessed:

| Token            | Value                                 | Use                             |
| ---------------- | ------------------------------------- | ------------------------------- |
| Primary navy     | `#000C54`                           | Sidebar, buttons, headings      |
| Hover blue       | `#213F80`                           | Button / link hover             |
| Medium blue      | `#4054B2`                           | Accents, icons, selected states |
| Light background | `#F7FAFD`                           | Page background                 |
| Light tint       | `#CCDDEE`                           | Borders, tints                  |
| Fonts            | Nunito Sans (headings), Roboto (body) | as on kotova.fi                 |

Status colours (success / warning / danger) and a darker grey for secondary text (for WCAG contrast) were added to
fit the brand. All values live in `src/styles/brand-tokens.css`; components never use raw HEX values. The overall
feel follows kotova.fi: clean, white, navy, calm and professional.

## Smart Replacement algorithm

**Step 1 — hard requirements.** Every employee is checked; failing any rule means _rejected_, with the exact reason
shown (for example _"Missing required skills: Floor Care."_):

1. active and not absent (sick leave, vacation) on that day;
2. works that weekday and the shift fits inside the available hours;
3. has all required skills and certifications;
4. no overlapping shift;
5. can reach this shift from the previous one, and the next shift from this one, in time
   (estimated travel time + travel buffer ≤ gap between shifts);
6. weekly hours including this shift stay within the employee's limit.

**Step 2 — scoring (only eligible candidates).** Six component scores from 0 to 100, combined as a weighted average.
Default weights (editable in Settings):

| Component                   | Weight | Formula                                                                                |
| --------------------------- | -----: | -------------------------------------------------------------------------------------- |
| Geographic proximity        |   35 % | `100 × (1 − estimated km / max distance)`; uses the actual start point (see below) |
| Customer continuity         |   20 % | regular cleaner 100; previous cleaner `50 + 15 × visits` (max 95); new 0            |
| Workload balance            |   15 % | `100 × (1 − hours this week / weekly limit)`                                       |
| Skill match                 |   15 % | 50 for meeting all required skills + up to 50 for extra relevant skills                |
| Previous location proximity |   10 % | how close the employee's previous / next shift that day is (0 if no other shift)       |
| Preferred work area         |    5 % | 100 if the location is in one of the employee's preferred areas, otherwise 0           |

Scores are **deterministic** — no randomness. The UI shows each component, its weight and the points it adds; the
points add up to the total.

**Step 3 — recommendation.** If the customer's regular cleaner is eligible, they are recommended first (continuity).
Continuity never overrides a hard requirement. The manager can sort by best match, lowest travel cost, shortest
distance, best continuity or lowest workload.

**Step 4 — confirmation.** Nothing changes until the manager clicks **ASSIGN REPLACEMENT** and confirms. The engine
then runs again on the current data, and in one step the shift gets the new cleaner and status _Confirmed_, related
incidents are resolved and the Activity Log is updated. Dashboard, workloads and travel costs update automatically.

## Geographic optimization

- **Straight-line distance** with the Haversine formula.
- **Estimated road distance** = straight line × **1.25** (configurable).
- **Estimated travel time** = estimated road distance ÷ average speed (35 km/h), rounded up.
- **Estimated travel cost** = estimated road distance × **0.53 EUR/km** (configurable).
- **Start point:** if the employee has an earlier shift that day, the trip starts from that location, not from home.
  A cleaner finishing nearby can be a better (cheaper) choice than someone living close by.

These are **estimates**, and the UI labels them as such. The app does not calculate real road routes or traffic.
The maps draw straight dashed lines between points.

## Customer continuity

Kotova emphasises that recurring customers get a familiar cleaner. The app supports this by:

- storing a **regular cleaner** for each recurring location (required by the location form);
- checking the regular cleaner first and recommending them whenever they are eligible;
- labelling every candidate as **Regular Cleaner**, **Previous Cleaner** (with number of visits) or **New Replacement**;
- giving continuity its own scoring weight, which can be increased in Settings.

## Demo scenarios

The demo data (12 employees, 8 locations, 24 shifts, 5 incidents) is generated **relative to today**, so the demo
always looks current. Use **Reset Demo Data** to start over.

**Main scenario — sick regular cleaner.** Anna Korhonen, the regular cleaner of _Pasila Office Center_, is on sick
leave. Her shift on the coming **Monday 07:00–12:00** needs a replacement.

1. Dashboard → _Urgent Issues_ → **Find replacement** (or Tasks & Incidents → _Start Smart Replacement_).
2. Four employees are eligible; eight are rejected, each with a concrete reason (absence, missing skill or
   certificate, overlap, cannot reach the next shift in time, weekly limit).
3. **Johanna Koskinen** is recommended (68.0 points): her previous shift ends at 06:30 in nearby Kallio, so the
   estimated trip is only 2.4 km (1.26 EUR) instead of 8.7 km from her home.
4. **Sanna Lehtonen** (65.4) has cleaned at this customer before — the continuity choice.
5. Try Settings → raise _Customer continuity_ to 30 % and lower _Previous location proximity_ to 0 %: Sanna moves
   to first place.
6. Click **ASSIGN REPLACEMENT** and confirm. The schedule, incident, dashboard and Activity Log update.

**Other scenarios to try**

- **Overdue incident:** the clinic window cleaning (Tasks & Incidents, highlighted in red) has no cleaner and its
  deadline has passed.
- **Live validation:** in Schedule, assign Liisa Mäkinen to an office shift that needs Floor Care. The form explains
  why the assignment is invalid and blocks saving.
- **Record an absence:** Employees → open a cleaner → _Mark as sick_ or _Register absence_. Their upcoming shifts become _Needs Replacement_
  and incidents are created.
- **Persistence:** make changes and refresh the page — the data is kept.

## Installation

Requirements: **Node.js 20.11 or newer** and npm.

```bash
npm install
```

## Running locally

```bash
npm run dev       # development server, http://localhost:5173
npm run build     # type check + production build into dist/
npm run preview   # serve the production build locally
```

## Testing

```bash
npm run test            # run all tests once
npm run test:watch      # watch mode
npm run test:coverage   # coverage report
npm run typecheck       # TypeScript only
```

169 tests in 20 files cover all areas required by the brief — Haversine distance, estimated road distance, travel
cost, availability, schedule conflicts, skills, certifications, weekly limits, travel feasibility, continuity and
geographic scoring, total score, sorting, replacement confirmation, Activity Log updates and LocalStorage
persistence — with both successful and unsuccessful cases. Business logic coverage is about 95 %.
See [`docs/testing.md`](docs/testing.md) for the mapping of requirements to test files.

## Deployment

Deployed on [Vercel](https://vercel.com/): https://kotova-seven.vercel.app `vercel.json` sets the Vite build (`npm run build`, output
`dist/`) and rewrites all paths to `index.html`, so direct links such as `/replacement/sh-09` work.

1. Push the repository to GitHub (or GitLab / Bitbucket).
2. In Vercel, choose **Add New → Project** and import the repository. The settings are read from `vercel.json`.
3. Deploy. No environment variables are needed.

Alternatively, with the Vercel CLI: `npx vercel` (preview) and `npx vercel --prod`.

Any static host works as well, as long as unknown paths are served `index.html`.

## Known limitations

- **No backend.** Data lives in the browser's LocalStorage: it is per browser and device, not shared between users,
  and can be cleared by the browser. There is no login, roles or permissions; the two managers are a fixed list.
- **Distances and times are estimates** (straight line × multiplier, average speed). No real road routing, traffic or
  public transport.
- **Map tiles** come from the public OpenStreetMap tile server, which is fine for a demo but not intended for heavy
  production traffic. Without network access the map shows markers on a plain background.
- **Recurring visits are not generated automatically.** The _recurring_ flag marks a customer and requires a regular
  cleaner; shifts are created individually.
- **Shifts cannot cross midnight**, and times use the browser's local time zone (Finland assumed).
- **Nobody is notified.** Assigning a replacement does not send messages to employees or customers.
- The Activity Log keeps the newest 500 entries.
- The UI is in English only.
