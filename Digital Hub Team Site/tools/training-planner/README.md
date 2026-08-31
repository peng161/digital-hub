# Nomination Review Workspace

## Design foundations

The interface uses a framework-free, offline implementation of the PRIZM
Enterprise foundations: semantic colour roles, an Inter-compatible type scale,
2/4/6/8/12px radii, three elevation tiers, reduced-motion support, and
1.5-stroke inline SVG icons. Inter and JetBrains Mono remain optional local
system fonts so SharePoint never needs an internet font request.

The sidebar theme switch changes between PRIZM Enterprise dark and light
semantic palettes. Dark is the first-run default. The preference is stored in
browser `localStorage`; if a SharePoint policy blocks storage, Dark remains the
startup default and the switch still works for the current tab.

A dependency-free, static browser application designed for direct hosting in a SharePoint document library or site assets folder.

## Current scope: Recommendation engine

- Responsive corporate application shell
- Programme-centre-neutral Training Planner identity so the same package can be used by any centre
- Two-level information architecture: Training Budget Forecast first, followed by SEM Focus with its activities shown as subordinate section links; SEM Focus remains the opening workspace
- Training Utilisation & Reports lives under Training Budget Forecast and covers all training, with SEM-linked activity and credits included explicitly
- Reference-led SEM Focus workspace with fixed desktop navigation and collapsible mobile sidebar
- PRIZM Enterprise foundation tokens and interaction principles implemented locally with no framework or network dependency
- Compact Programme Centre and Financial Year controls in the page header
- Four-step Upload, Validate, Review, and Recommend workflow indicator
- Post-upload file cards, live upload summary, validation overview, and contextual next actions
- Tabbed Staff/Course data preview with local search, sorting, and pagination
- Management-first recommendation workspace ordered Summary, Cluster, Competency, Courses, Budget & Risk, then Staff evidence
- Context-aware cluster, competency, course and risk filters with visible removable filter chips
- Paginated staff recommendations at the bottom of the decision flow, with the existing detail drawer retained
- Configurable, transparent 0–100 priority score using supported SEM gap, deadline, required-course, and nomination-threshold factors
- Read-only decision-support workflow; operational follow-up is intentionally handled through the existing Outlook and Excel exports
- SEM Focus shows staff affected, confirmed credits, total credit gaps and required courses without an aggregate readiness percentage; all cost and budget comparison is confined to Training Budget Forecast
- Accessible file picker and drag-and-drop upload
- Native local CSV parsing with no third-party JavaScript libraries
- In-memory Staff and Course dataset extraction
- CSV file type checks with a 10 MB Staff.csv limit and 20 MB Course.csv limit
- Parsed file summary and remove/reset action
- Validation for Staff.csv and the current 20-column Course.csv format
- Required-column and empty-sheet checks
- Staff/course name reconciliation with visible warnings
- SEM Track derivation from cluster rules
- Years-in-service calculation from Hire Date
- Searchable and sortable staff records table
- Configurable SEM credit and milestone rules in one scoring object
- Per-course score decisions and explanations
- Developer, UX Architect, and CAPE SEM Track course tracking
- SEM-T and SEM-P progress with TGP 20-month forecasting
- Common-course nomination recommendations and 20-credit exception
- Confirmed, forecast, and approval-candidate credit separation
- Local CSV export for recommendations and course breakdown
- Action-first dashboard with urgent, nomination, admin-action, and watchlist counts
- SEM credits read directly from the `Credits` column in Course.csv
- Consolidated zero-credit course approval pipeline, ranked by staff reach, milestone impact, and potential credits, with CSV export
- Course-based Nomination Planner showing exactly who is ready for each admin-nominated course
- Academy-ready ranked course-action CSV containing only Rank, Staff Name (populated from Outlook), and Staff Joined Date
- Separate SEM common-course queues for “ready now” and “prepare next”, with CSV list export
- Ranked course-action queues: overdue, TGP and at-risk staff are surfaced first
- Compulsory self-enrolment notification queues with Outlook names and ready-to-send messages in CSV export
- Immediate bulk-email draft with Bcc-ready Outlook recipient names, subject and shared body copy buttons
- Default top-40 focus list with concise next actions and optional full explanations
- Employee-group eligibility: ESP tracked; AESP and PCP marked not required
- Current-format eligibility: staff above 7 years in service are excluded from SEM recommendations
- Programme window: staff hired before 2022 and courses taken before 2022 are excluded from current SEM assessment
- Separate general training-budget forecast covering all employee groups and courses
- Configurable April–March financial year, historical run rate and low/base/high scenarios
- Programme Centre selector with generic `PROGRAMME-CENTRE-SUB-ENTITY` roll-up; repeated Programme Centre prefixes are hidden from displayed cluster names
- Cluster-within-centre and financial-year spend views, uncosted-plan flags and CSV forecast export
- Workflow, CSV guidance, and empty records states
- Separate HTML, CSS, and JavaScript files

All processing and export generation occur locally in the browser.

## Preview locally

Open `index.html` in SharePoint or a compatible web server. No build step is required.

The page loads the minified `assets/css/styles.min.css` and consolidated
`assets/js/app.bundle.min.js` files for faster SharePoint startup. The readable
CSS and JavaScript files remain the editable source files. Regenerate the two
minified files after changing those sources.

## Project structure

```text
nomination-review-tool/
├── index.html
├── README.md
└── assets/
    ├── css/styles.css
    ├── js/
    │   ├── app.js
    │   ├── csv-utils.js
    │   ├── recommendation-engine.js
    │   └── training-budget-engine.js
```

All asset references are relative so the folder can be moved as a unit into SharePoint. The application has no vendor directory, external libraries, or network requests.
