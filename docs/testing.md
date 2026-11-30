# Testing

```bash
npm run test            # all tests once (Vitest + React Testing Library, jsdom)
npm run test:watch      # watch mode
npm run test:coverage   # coverage report (text + coverage/index.html)
```

Business logic lives in pure functions (`src/services`, `src/utils`), so most tests run without React.
UI tests render the real app (`src/test/renderApp.tsx`) with the demo data and click through workflows.
Tests use a fixed clock (Sunday 29.11.2026 09:00 → scenario Monday 30.11.2026) so results never depend on today's date.

## Required areas (brief, section 18) → where they are tested

| #   | Area                      | Success case                                                            | Failure case                                          | File                                                                                      |
| --- | ------------------------- | ----------------------------------------------------------------------- | ----------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| 1   | Haversine distance        | known distances, symmetry, 0 for same point                             | — (pure maths)                                        | `services/geographicService.test.ts`                                                      |
| 2   | Estimated road distance   | straight line × 1.25, custom multiplier                                 | —                                                     | `services/geographicService.test.ts`                                                      |
| 3   | Travel cost               | road km × 0.53 EUR, changed settings                                    | —                                                     | `services/geographicService.test.ts`                                                      |
| 4   | Employee availability     | eligible candidates accepted; derived status Working/Available          | absent, day off, outside hours, inactive              | `services/schedulingService.test.ts`, `services/employeeService.test.ts`                  |
| 5   | Schedule conflicts        | touching shifts (11:00/11:00) are fine                                  | overlapping shifts rejected                           | `services/schedulingService.test.ts`                                                      |
| 6   | Mandatory skills          | accepted once the skill is added                                        | `MISSING_SKILLS` with message                         | `services/schedulingService.test.ts`                                                      |
| 7   | Certifications            | accepted once the certificate is added                                  | `MISSING_CERTIFICATIONS`                              | `services/schedulingService.test.ts`                                                      |
| 8   | Weekly workload limit     | reaching the limit exactly is allowed                                   | exceeding it is rejected                              | `services/schedulingService.test.ts`                                                      |
| 9   | Travel feasibility        | near next shift accepted                                                | far next shift rejected; configurable buffer          | `services/schedulingService.test.ts`                                                      |
| 10  | Customer continuity score | regular > previous (by visits) > new                                    | —                                                     | `utils/scoringUtils.test.ts`, `services/replacementService.test.ts`                       |
| 11  | Geographic score          | closer = higher                                                         | 0 beyond max distance                                 | `utils/scoringUtils.test.ts`                                                              |
| 12  | Total candidate score     | 35/20/15/15/10/5 weights, contributions = total, deterministic          | —                                                     | `utils/scoringUtils.test.ts`, `services/replacementService.test.ts`                       |
| 13  | Candidate sorting         | all 5 sort modes; regular cleaner first; input not mutated              | —                                                     | `services/replacementService.test.ts`                                                     |
| 14  | Replacement confirmation  | assigns, confirms shift, resolves incident, logs; only after the dialog | rejected candidate / double assignment change nothing | `store/storeActions.test.ts`, `pages/SmartReplacementPage.test.tsx`                       |
| 15  | Activity Log updates      | every store action logs; newest first; max 500; filters                 | no entry when nothing changed / action rejected       | `store/*.test.ts`, `services/activityService.test.ts`, `services/incidentService.test.ts` |
| 16  | LocalStorage persistence  | save/load, survives a "refresh" (new store)                             | corrupted JSON, old schema, missing fields ignored    | `services/storageService.test.ts`, `store/useAppStore.test.ts`                            |

**Invalid assignments cannot be saved:** `validateAssignment` is the single rule set used by the shift form, the
store and the Smart Replacement engine. Tested in `store/storeActions.test.ts` (create and update rejected, state
and log unchanged) and `components/schedule/ShiftFormDialog.test.tsx` (form explains the problem and blocks saving).

## Other covered areas

Demo data invariants (`data/demoData.test.ts`), dashboard figures, incidents (filters, sorting, overdue,
change logging), map data, map fallback when Leaflet fails, Zod form schemas, navigation and pages.
