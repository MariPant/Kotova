# Assignment brief (original text)

<pasted_content id="9016">
# PROJECT: KOTOVA WORKFORCE — Smart Cleaning Operations Management

## 1. ROLE AND OBJECTIVE

Act as a Senior Full-Stack Developer, Software Architect and UI/UX Designer.

Build a professional, fully functional browser-based workforce management application for Kotova (kotova.fi), a Finnish cleaning services company.

This is an internship technical assignment. The objective is to demonstrate practical software engineering skills, business process understanding, clean architecture, thoughtful UI/UX and working business logic.

The application should help managers:

- Plan employee shifts.
- Assign cleaners to customer locations.
- Monitor employee availability.
- Handle employee absences.
- Find suitable replacements.
- Manage cleaning locations and daily tasks.
- Handle urgent incidents and deadlines.
- Optimize travel distances and transportation costs.
- Maintain continuity of customer service.

The key differentiator is an intelligent replacement engine that finds the most suitable employee while minimizing travel expenses and preserving customer continuity.

IMPORTANT:
This is an independent demonstration/prototype, not an official Kotova internal system. Do not claim that it is connected to or endorsed by Kotova.

Use exclusively fictional employee and customer data.

Do not connect to real company systems.

---

# 2. BRAND RESEARCH AND VISUAL IDENTITY — VERY IMPORTANT

Before developing the interface, inspect:

https://kotova.fi/

Study the website and identify the company's visual identity.

Analyze:

- Brand colors.
- Logo.
- Typography.
- Background colors.
- Buttons and interactive elements.
- Border radius and shapes.
- Overall visual language.
- Brand personality.

### Brand colors

Kotova's visual identity is characterized by:

- Dark navy blue.
- Medium blue with a slight purple undertone.
- White.

Your first task is to inspect the actual website CSS, publicly available assets, logo and computed styles to identify the closest accurate HEX color values.

Do not invent brand colors.

If exact official HEX values are not available, extract representative colors from the publicly available brand assets and document them as estimated values.

Create a centralized design token file:

src/styles/brand-tokens.css

Example structure:

```css
:root {
  --brand-primary: /* extracted Kotova navy */;
  --brand-secondary: /* extracted blue */;
  --brand-white: #FFFFFF;

  --background: /* brand-compatible light background */;
  --surface: #FFFFFF;
  --text-primary: /* accessible dark text */;
  --text-secondary: /* muted text */;

  --success: #16A36A;
  --warning: #E9A23B;
  --danger: #DC5353;
}
```

The brand colors must be used consistently throughout the application.

Use the actual Kotova logo only if a suitable publicly accessible asset is available.

Do not create a different logo and present it as the official Kotova logo.

### Design direction

Create a modern Scandinavian SaaS interface that feels like a natural extension of Kotova's existing visual identity.

The result should be:

- Professional.
- Minimalist.
- Elegant.
- Clean.
- Friendly.
- Easy to navigate.
- Suitable for everyday business operations.

Avoid generic green cleaning-company templates.

Do not use random purple, green or turquoise accents that conflict with Kotova's brand identity.

Use blue as the primary interactive color, with dark navy for navigation and typography.

White and subtle neutral backgrounds should dominate the workspace.

---

# 3. TECHNOLOGY STACK

Use:

- React
- TypeScript
- Vite
- Tailwind CSS
- shadcn/ui
- Lucide React
- React Router
- Zustand
- React Hook Form
- Zod
- date-fns
- Leaflet
- React Leaflet
- Vitest
- React Testing Library

Data storage:

- Fictional mock data.
- LocalStorage persistence.
- Separate service layer.
- Independent business logic modules.

Structure the application so that a REST API and PostgreSQL database can be integrated later without rewriting the frontend.

Use TypeScript strict mode.

---

# 4. APPLICATION STRUCTURE

Application name:

KOTOVA WORKFORCE

Subtitle:

Smart Cleaning Operations

Create a sidebar navigation with:

1. Dashboard
2. Schedule
3. Employees
4. Locations
5. Tasks & Incidents
6. Smart Replacement
7. Activity Log
8. Settings

Use English for the demo interface.

Use Finnish date formatting:

DD.MM.YYYY

Use 24-hour time.

Currency: EUR.

Make the application responsive.

---

# 5. DASHBOARD

Create an operational dashboard for managers.

Statistics:

- Total Employees
- Available Employees
- Today's Shifts
- Unassigned Shifts
- Active Incidents
- Completed Tasks

Dashboard sections:

- Today's Schedule
- Employee Availability
- Upcoming Shifts
- Urgent Issues
- Recent Activity
- Weekly Workload
- Travel Cost Overview

Use interactive cards and charts.

All statistics must update dynamically when application data changes.

Add clear status indicators:

- Confirmed
- In Progress
- Completed
- Open
- Needs Replacement
- Urgent

---

# 6. SCHEDULE MANAGEMENT

Create a functional shift scheduling system.

Calendar views:

- Day
- Week
- Month

Every shift contains:

- Employee
- Customer
- Location
- Date
- Start Time
- End Time
- Duration
- Priority
- Status
- Required Skills

Features:

- Create shifts.
- Edit shifts.
- Delete shifts.
- Assign employees.
- Reassign employees.
- Move shifts.
- Change working hours.
- Filter by employee.
- Filter by location.
- Filter by status.
- Open shift details.

### Validation rules

Before saving an assignment, verify:

1. Employee availability.
2. Schedule conflicts.
3. Required skills.
4. Required certifications.
5. Maximum weekly working hours.
6. Travel time between consecutive shifts.

Do not allow invalid assignments.

Display understandable validation messages.

---

# 7. EMPLOYEE MANAGEMENT

Create a fictional employee directory.

Employee fields:

- ID
- Full Name
- Avatar
- Skills
- Certifications
- Availability
- Weekly Working Hours
- Maximum Weekly Hours
- Home Location
- Preferred Work Areas
- Employment Status
- Current Assignments

Statuses:

- Available
- Working
- Sick Leave
- Unavailable
- On Vacation

Features:

- Add employee.
- Edit employee.
- Change availability.
- Mark employee as sick.
- View employee schedule.
- View working hours.
- View previous assignments.

Use fictional Finnish names.

---

# 8. CUSTOMER AND LOCATION MANAGEMENT

Create a location directory.

Use fictional customer names and addresses.

The demonstration geography should reflect Kotova's operating area:

- Helsinki
- Espoo
- Vantaa
- Kauniainen
- Kerava
- Tuusula
- Järvenpää
- Nurmijärvi

Location fields:

- ID
- Customer Name
- Location Name
- Address
- Latitude
- Longitude
- Required Skills
- Priority
- Cleaning Duration
- Preferred Cleaning Time
- Special Instructions
- Regular Cleaner ID

Include different cleaning types:

- Regular Home Cleaning
- Deep Cleaning
- Move-out Cleaning
- Window Cleaning
- Office Cleaning

Allow managers to create, edit and delete locations.

Show assigned employees and upcoming cleaning visits.

---

# 9. CUSTOMER CONTINUITY — KOTOVA-SPECIFIC FEATURE

Kotova emphasizes the importance of a familiar regular cleaner for recurring customers.

Reflect this business principle in the scheduling and replacement algorithm.

Each recurring customer should have a preferred regular cleaner.

When a replacement is needed:

1. First check whether the regular cleaner is available.
2. If the regular cleaner is unavailable, search for alternatives.
3. Prefer an employee who has previously worked at the same customer location.
4. Consider customer familiarity as an additional scoring criterion.
5. Never violate mandatory availability, qualification or scheduling requirements just to preserve continuity.

Add a visual indicator:

- Regular Cleaner
- Previous Cleaner
- New Replacement

In the candidate details, explain whether the candidate has previous experience at that location.

This feature should demonstrate an understanding of Kotova's actual service philosophy.

---

# 10. TASKS & INCIDENT MANAGEMENT

Create a system for daily operational tasks and exceptions.

Incident types:

- Employee Absence
- Missed Shift
- Urgent Cleaning Request
- Schedule Conflict
- Employee Replacement
- Customer Request
- Location Issue

Fields:

- ID
- Title
- Description
- Employee
- Customer
- Location
- Related Shift
- Priority
- Created At
- Deadline
- Assigned Manager
- Status

Priority:

- Low
- Medium
- High
- Critical

Status:

- Open
- In Progress
- Resolved
- Cancelled

Features:

- Create incident.
- Edit incident.
- Change priority.
- Set deadlines.
- Assign responsible manager.
- Reassign tasks.
- Resolve incidents.
- Filter and sort incidents.

Highlight overdue incidents.

When an employee absence is registered, allow the manager to start Smart Replacement directly from the incident.

---

# 11. SMART REPLACEMENT ENGINE

THIS IS THE MOST IMPORTANT FEATURE OF THE APPLICATION.

Build an independent and testable business logic module.

The system must intelligently identify the best replacement employee when a cleaner becomes unavailable.

Example scenario:

Employee Anna Korhonen reports sick.

Her shift:

- Date: 30.11.2026
- Time: 07:00–12:00
- Customer: Example Customer
- Location: Office Center
- Required Skills: Office Cleaning, Floor Care
- Priority: High
- Regular Cleaner: Anna Korhonen

The manager clicks:

FIND REPLACEMENT

The system evaluates all employees.

## 11.1 Mandatory eligibility conditions

An employee must:

- Be available for the entire shift.
- Have all mandatory skills.
- Have all mandatory certifications.
- Have no overlapping shifts.
- Have enough time to travel between consecutive assignments.
- Stay within maximum working hour limits.

Candidates failing mandatory conditions must not be presented as eligible.

Display them separately as Rejected Candidates, including the exact reason for rejection.

## 11.2 Geographic optimization

This is a central feature.

The system must minimize estimated transportation costs.

Use:

- Employee home coordinates.
- Customer location coordinates.
- Previous shift location.
- Next shift location.
- Estimated travel distance.
- Estimated travel time.

Implement the Haversine formula.

For MVP, calculate estimated road distance using:

Straight-line distance × configurable road distance multiplier.

Default multiplier:

1.25

Make the multiplier configurable.

Calculate estimated transportation cost:

Estimated Distance × Cost per Kilometer.

Default rate:

0.53 EUR/km.

Display:

- Distance from Home.
- Distance from Previous Location.
- Estimated Travel Distance.
- Estimated Travel Time.
- Estimated Travel Cost.

IMPORTANT:

Distinguish between straight-line distance and estimated road distance.

Do not claim that the MVP calculates actual road routes.

For the MVP, use a transparent approximation. Keep the geographic service modular so that a real routing provider can be integrated later.

## 11.3 Travel feasibility

Do not only calculate distance.

Check whether the employee can realistically arrive at the next location.

Example:

Shift A:
07:00–10:00

Shift B:
10:30–13:00

If estimated travel time is 45 minutes, the second assignment is not feasible.

Include a configurable travel buffer.

Prevent invalid assignments.

## 11.4 Scoring algorithm

Implement a transparent scoring model.

Initial weights:

- Geographic Proximity: 35%
- Customer Continuity: 20%
- Workload Balance: 15%
- Skill Match: 15%
- Previous Location Proximity: 10%
- Preferred Work Area: 5%

Total: 100%.

Availability, mandatory skills, certifications and schedule conflicts are hard eligibility requirements, not scoring bonuses.

The geographic score must decrease as estimated travel distance increases.

Customer Continuity should reward employees who have previously cleaned the same customer's home.

Workload Balance should favor employees with fewer assigned weekly hours.

Skill Match should reward additional relevant skills without allowing missing mandatory skills.

All scores must be calculated from actual mock data.

Never generate random scores.

## 11.5 Candidate comparison

Create a professional Smart Replacement interface.

Display a comparison table:

| Employee | Distance | Travel Cost | Availability | Skills | Customer Familiarity | Score |
|---|---|---|---|---|---|---|

Sorting:

- Best Match
- Lowest Travel Cost
- Shortest Distance
- Best Customer Continuity
- Lowest Workload

Show at least three candidates in the initial demo scenario.

For each candidate, show:

- Total Score.
- Geographic Score.
- Customer Continuity Score.
- Workload Score.
- Skill Match Score.
- Estimated Travel Cost.

Add a detailed explanation:

Why is this candidate recommended?

Example:

- Available for the entire shift.
- All required skills matched.
- No schedule conflicts.
- Previously worked at this customer location.
- Estimated travel distance: 4.2 km.
- Estimated travel cost: 2.23 EUR.
- Weekly workload: 24 hours.

The manager must understand why the system recommends a particular employee.

## 11.6 Confirmation workflow

The manager must manually approve the replacement.

Button:

ASSIGN REPLACEMENT

After confirmation:

1. Update the shift.
2. Remove the unavailable employee.
3. Assign the selected employee.
4. Change shift status to Confirmed.
5. Update the incident.
6. Record the change in Activity Log.
7. Update Dashboard.
8. Update employee workloads.
9. Recalculate relevant transportation costs.

Show a success notification.

Never automatically assign an employee without manager confirmation.

---

# 12. GEOGRAPHIC MAP

Use Leaflet and React Leaflet.

Display:

- Cleaning locations.
- Employee home locations.
- Current work locations.
- Selected replacement candidate.

Use fictional coordinates within Kotova's operating area.

Interactions:

- Click a location to see its details.
- Click an employee to see availability.
- Select a replacement candidate and highlight their estimated journey.
- Show distances and estimated costs.

Add a legend.

Use OpenStreetMap tiles if available.

If map tiles are unavailable, the rest of the application must continue working.

Do not make the application dependent on a paid mapping service.

---

# 13. ACTIVITY LOG

Create an audit-style activity history.

Record:

- Shift Created
- Shift Updated
- Employee Assigned
- Employee Replaced
- Employee Marked Sick
- Incident Created
- Incident Resolved
- Task Reassigned

Each entry:

- Timestamp
- Action
- Description
- Employee
- Location

Persist the log in LocalStorage.

---

# 14. SETTINGS

Add configurable settings:

- Company Name: Kotova Demo
- Currency: EUR
- Cost per Kilometer: 0.53
- Road Distance Multiplier: 1.25
- Maximum Weekly Working Hours
- Minimum Travel Buffer
- Geographic Matching Preferences
- Customer Continuity Weight

Settings must affect actual application logic.

Keep brand colors in the centralized theme configuration rather than user-editable settings.

---

# 15. DEMO DATA

Create a realistic fictional dataset:

- 12 employees.
- 8 customer locations.
- 20–25 shifts.
- 3–5 active incidents.
- Several completed shifts.
- Several unassigned shifts.

Use fictional Finnish names.

Use fictional customer names and addresses.

Include locations around Helsinki metropolitan area.

Create intentionally designed scenarios:

1. Employee absence with multiple suitable replacements.
2. Nearest employee is already busy.
3. Employee lacks required skills.
4. Employee has suitable skills but is too far away.
5. Employee has overlapping shifts.
6. Employee is the regular cleaner for the customer.
7. Previous employee is closer to the next cleaning location than the employee's home.

The initial demo must showcase a meaningful geographic optimization result.

Add:

RESET DEMO DATA

Restore the initial dataset whenever the manager clicks this button.

Persist modifications across browser refreshes.

---

# 16. UI/UX REQUIREMENTS

Follow Kotova's actual brand identity.

Do not use the generic green cleaning SaaS appearance.

Use:

- Kotova navy blue.
- Kotova medium blue with purple undertone.
- White.
- Subtle neutral backgrounds.

Create a professional Scandinavian business application.

Use a consistent component system.

Prioritize:

- Clear navigation.
- Readable tables.
- Good information hierarchy.
- Useful filters.
- Accessible contrast.
- Responsive layout.
- Clear error messages.
- Confirmation dialogs.
- Toast notifications.
- Empty states.
- Loading states.

Avoid excessive animations.

Make Smart Replacement visually prominent without making the interface cluttered.

The design must feel like a real internal business application.

---

# 17. PROJECT ARCHITECTURE

Use a modular architecture.

Suggested structure:

src/
  components/
    layout/
    dashboard/
    schedule/
    employees/
    locations/
    incidents/
    smart-replacement/
    map/
    common/

  pages/
    DashboardPage.tsx
    SchedulePage.tsx
    EmployeesPage.tsx
    LocationsPage.tsx
    IncidentsPage.tsx
    SmartReplacementPage.tsx
    SettingsPage.tsx

  services/
    schedulingService.ts
    replacementService.ts
    geographicService.ts
    incidentService.ts
    storageService.ts

  store/
    useAppStore.ts

  data/
    employees.ts
    locations.ts
    shifts.ts
    incidents.ts

  types/
    index.ts

  utils/
    distanceUtils.ts
    scoringUtils.ts
    dateUtils.ts

  styles/
    brand-tokens.css

  hooks/

  App.tsx
  main.tsx

Separate:

- UI Layer
- Business Logic Layer
- Data Layer
- Domain Models

Do not put the entire application logic inside React components.

Smart Replacement Engine must be independent of React and testable using unit tests.

---

# 18. TESTING

Use Vitest.

Write tests for:

1. Haversine distance calculation.
2. Estimated road distance.
3. Travel cost calculation.
4. Employee availability.
5. Schedule conflicts.
6. Mandatory skill matching.
7. Certification validation.
8. Weekly workload limits.
9. Travel feasibility.
10. Customer continuity scoring.
11. Geographic scoring.
12. Total candidate score.
13. Candidate sorting.
14. Replacement confirmation.
15. Activity Log updates.
16. LocalStorage persistence.

Test both successful and unsuccessful scenarios.

Ensure that invalid assignments cannot be saved.

---

# 19. README AND DEPLOYMENT

Prepare the project for Vercel deployment.

Create README.md in English.

Include:

- Project Overview.
- Business Problem.
- Main Features.
- Technology Stack.
- Architecture.
- Kotova Brand Identity.
- Smart Replacement Algorithm.
- Geographic Optimization.
- Customer Continuity.
- Demo Scenarios.
- Installation Instructions.
- Running Locally.
- Testing.
- Deployment.
- Known Limitations.

Required commands:

npm install
npm run dev
npm run build
npm run test

Add .gitignore.

Do not invent deployment URLs.

---

# 20. IMPLEMENTATION PHASES

Work incrementally.

PHASE 1 — BRAND AND PROJECT ANALYSIS

- Inspect the existing project directory.
- Inspect kotova.fi.
- Identify brand colors and typography.
- Extract actual color values where possible.
- Document the design tokens.
- Plan application architecture.

PHASE 2 — UI FOUNDATION

- Set up React, Vite and TypeScript.
- Configure Tailwind.
- Build the navigation.
- Build the layout.
- Implement the design system.
- Create the main pages.

PHASE 3 — DATA AND BUSINESS LOGIC

- Create TypeScript domain models.
- Create mock data.
- Implement LocalStorage.
- Implement shift management.
- Implement employee management.
- Implement location management.

PHASE 4 — SMART REPLACEMENT

- Build the eligibility engine.
- Implement geographic calculations.
- Implement scoring.
- Implement candidate comparison.
- Implement replacement confirmation.

PHASE 5 — INCIDENT MANAGEMENT

- Build absence handling.
- Implement incident priorities.
- Implement deadlines.
- Implement task reassignment.
- Implement Activity Log.

PHASE 6 — GEOGRAPHIC VISUALIZATION

- Integrate Leaflet.
- Display locations and employees.
- Connect the map with Smart Replacement.

PHASE 7 — TESTING

- Write unit tests.
- Test all main workflows.
- Fix errors.
- Verify TypeScript.
- Verify production build.
- Verify persistence.

PHASE 8 — FINALIZATION

- Prepare README.
- Prepare Vercel configuration.
- Verify demo functionality.
- Review visual consistency with Kotova branding.

---

# 21. DEFINITION OF DONE

The project is complete when a manager can:

1. Open the dashboard and see current operations.
2. View and manage shifts.
3. Create and assign shifts.
4. View employees and their availability.
5. View customer locations.
6. Register employee absence.
7. Create and manage incidents.
8. Launch Smart Replacement.
9. See eligible replacement candidates.
10. Compare estimated travel distances and costs.
11. Understand why a candidate is recommended.
12. See customer continuity information.
13. Confirm a replacement.
14. See the updated schedule.
15. Review Activity Log.
16. Refresh the browser without losing changes.
17. Restore the original demo data.

All major interactions must work.

Do not leave static buttons or fake functionality.

Do not stop after creating the visual interface.

Build, test and refine the actual application.

Start by inspecting the project and Kotova's visual identity. Then implement the application step by step.

At the end, provide a concise implementation report including completed features, architecture decisions, test results and known limitations.
</pasted_content id="9016">

 Делаем шаг за шагом что бы я могла контролировать процесс и могла потом обьяснить код на собеседовании
