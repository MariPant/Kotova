# Phase 1 — Brand Analysis & Architecture Plan

> Kotova Workforce is an independent demo/prototype. It is not an official Kotova
> system and is not connected to or endorsed by Kotova. All data is fictional.

## 1. How the brand was analysed

Source: public homepage `https://kotova.fi/` (inspected 29.11.2026).

Method:

1. Downloaded the page HTML (WordPress + Elementor site).
2. Read the Elementor **global design tokens** (`--e-global-color-*`,
   `--e-global-typography-*`). These are the colours and fonts the site owner set
   centrally, so they are the most reliable source.
3. Counted how often each HEX colour appears in the inline CSS, to see which colours
   are actually used (not just defined).
4. Checked context: which colour is used for buttons, button hover, links and headings.
5. Downloaded the public logo SVG (`/wp-content/uploads/2022/02/logo-dark.svg`) and
   read its `fill` value.

## 2. Colours found

| Role on kotova.fi                                          | HEX       | Evidence                                                       |
| ---------------------------------------------------------- | --------- | -------------------------------------------------------------- |
| Primary (navy) — buttons, links, headings                  | `#000C54` | `--e-global-color-primary`, button `background-color`, 19 uses |
| Darker navy variant                                        | `#000C45` | `--e-global-color-0b9214d`                                     |
| Hover blue (button/link hover)                             | `#213F80` | `--e-global-color-c4e09d9`, `.elementor-button:hover`          |
| Medium blue with purple undertone — heading accents, icons | `#4054B2` | 27 uses, `.elementor-heading-title{color:#4054b2}`             |
| Logo navy                                                  | `#1A1D38` | `fill` in `logo-dark.svg`                                      |
| Light background                                           | `#F7FAFD` | used as section background                                     |
| Light blue border/tint                                     | `#CCDDEE` | 4 uses                                                         |
| White                                                      | `#FFFFFF` | 104 uses (dominant)                                            |

Ignored on purpose: `#61CE70` (Elementor default "accent" green, not really used by the
brand — and the brief says to avoid green), `#25D366` (WhatsApp widget), review-widget
colours.

**These are extracted from the live CSS, not invented.** Only the derived colours
below (text-secondary, status colours) are my own choices.

### Derived / accessibility adjustments

| Token                                  | HEX                               | Why                                                                                                                                    |
| -------------------------------------- | --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `--text-primary`                       | `#0F1535`                         | Near-navy text, high contrast on white                                                                                                 |
| `--text-secondary`                     | `#5B6178`                         | The site's grey `#7A7A7A` is only ~4.3:1 on white (fails WCAG AA for small text). This navy-tinted grey is ≈ 6:1 and fits the palette. |
| `--success` / `--warning` / `--danger` | `#16A36A` / `#E9A23B` / `#DC5353` | Status colours from the brief; used only for status badges, never as brand accents                                                     |

## 3. Typography

| Usage on kotova.fi                          | Font            |
| ------------------------------------------- | --------------- |
| Headings (primary/secondary typography)     | **Nunito Sans** |
| Body text, buttons (text/accent typography) | **Roboto**      |

Both are free Google Fonts, so the app can use the same pair.

## 4. Shapes and visual language

- Buttons: bold (700) white text on navy, hover to `#213F80`.
- Border radius: mostly small (`4px`), some pill buttons (~`40px`) → app uses
  `6–8px` for cards/inputs and full-pill for badges.
- Lots of white space, white dominates, navy for text/headers, blue as accent.
- Personality: Finnish, trustworthy, calm, personal ("your own familiar cleaner").

## 5. Logo

A public SVG exists: navy circle (`#1A1D38`) with a white "K".
**Open decision for the author:** use the real logo with a clear "independent demo"
disclaimer, or use a neutral text wordmark "KOTOVA WORKFORCE" only.

## 6. Architecture plan

### Layers (dependencies point downwards only)

```
pages/ + components/        UI layer (React). Shows data, collects input.
        │  calls actions
store/useAppStore.ts        State layer (Zustand). Holds app data, calls services,
        │                   writes changes + activity log, persists.
services/                   Business logic. Pure TypeScript, NO React.
        │                   scheduling, replacement engine, geographic, incidents.
utils/                      Pure helpers: Haversine, scoring maths, Finnish dates.
types/                      Domain models (Employee, Location, Shift, Incident, ...).
data/ + storageService      Data layer: demo seed data + LocalStorage adapter.
```

### Key decisions

1. **Business logic is pure functions.** `findReplacementCandidates(shift, data, settings)`
   takes plain data and returns plain results. It never touches React or LocalStorage.
   → Easy to unit-test with Vitest, easy to move to a backend later.
2. **Storage behind an interface.** `storageService` exposes `load()` / `save()` /
   `reset()`. Today it uses LocalStorage; later a REST/PostgreSQL implementation can
   replace it without changing components.
3. **Settings are inputs, not constants.** Cost per km (0.53), road multiplier (1.25),
   travel buffer, weights, max weekly hours are passed into the services, so changing
   them in Settings changes real results.
4. **Hard rules vs. soft scores.** Availability, skills, certifications, overlaps,
   travel feasibility and max hours are _eligibility filters_ (pass/fail with a
   reason). Only eligible candidates get a _score_ (weighted 35/20/15/15/10/5).
5. **Honest geography.** Straight-line distance (Haversine) × multiplier = _estimated_
   road distance. The UI always labels it "estimated". `geographicService` is the single
   place to plug in a real routing API later.
6. **Manager confirms every replacement.** The engine only recommends; one store action
   (`assignReplacement`) applies all side effects (shift, incident, log, workloads) at once.

### Build phases

| Phase | Result you can see                                                                           |
| ----- | -------------------------------------------------------------------------------------------- |
| 2     | Vite + React + TS + Tailwind + shadcn/ui, brand tokens, sidebar layout, empty pages          |
| 3     | Domain types, demo data, LocalStorage, Employees / Locations / Schedule CRUD with validation |
| 4     | Smart Replacement engine + tests + comparison UI + confirm workflow                          |
| 5     | Incidents, deadlines, "start replacement from incident", Activity Log                        |
| 6     | Leaflet map connected to Smart Replacement                                                   |
| 7     | Full test suite, type check, production build                                                |
| 8     | README, Vercel config, final review                                                          |

Environment checked: Node 20.11.1, npm 10.2.4 — compatible with Vite 5/6.
