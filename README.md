# Playwright API and UI Testing

[![Playwright CI](https://github.com/iamritaferraz/playwright-api-ui-testing/actions/workflows/playwright.yml/badge.svg)](https://github.com/iamritaferraz/playwright-api-ui-testing/actions/workflows/playwright.yml)

## Project overview

This portfolio project demonstrates automated API and UI testing with
Playwright, from isolated test design to CI results and HTML reports.

- **QA focus:** Check expected behavior, response statuses, JSON data, and user
  interactions, then use the results as evidence.
- **Tools:** Playwright runs the API and browser UI tests. GitHub Actions runs
  the suite automatically on pushes and pull requests.
- **Coverage:** API scenarios exercise Restful Booker; UI flows exercise TodoMVC
  across Chromium, Firefox, WebKit, and mobile Chromium.
- **Results:** Each run produces HTML, JUnit, and JSON results, failure
  diagnostics, and downloadable evidence. Main-branch and scheduled runs update
  the QA trend dashboard.

## What is tested

| Target | Test type | What the test verifies |
| --- | --- | --- |
| [Restful Booker API](https://restful-booker.herokuapp.com/apidoc/index.html) | API | Checks health, list/search by names and dates, create/read, invalid payloads, authentication, authorized and rejected writes, updates, deletion and repeated operations, JSON Schema contracts, and cleanup. |
| [TodoMVC](https://demo.playwright.dev/todomvc/#/) | UI | Adds and rejects tasks, completes/reactivates tasks, edits/cancels edits, filters, clears completed tasks, deletes tasks, persists state, supports keyboard use, checks accessible controls and WCAG contrast, and compares visual states. |

## Test inventory

The suite currently has **29 API scenarios** and **22 UI scenarios**. The UI
scenarios run in four projects, for **117 configured test executions**. Read
the comments and test titles in the linked spec files for each individual case;
`npx playwright test --list` shows each case expanded by project.

See the [QA test plan](docs/test-plan.md) for scope, risk, environments,
ownership, failure triage, execution criteria, data isolation, reporting,
known limitations, and industry references.

| Suite area | Scenarios and expected checks | Spec |
| --- | --- | --- |
| API availability and discovery | `GET /ping`; list booking IDs; retrieve known and unknown bookings. | [API spec](tests/api/booking.spec.ts) |
| API booking data and search | Create/read bookings; filter by guest name and stay dates; verify the check-in cutoff. | [API spec](tests/api/booking.spec.ts) |
| API authentication and writes | Valid, missing, and invalid credentials/tokens; authorized and rejected `PUT`, `PATCH`, and `DELETE`; verify state after mutations. | [API spec](tests/api/booking.spec.ts) |
| API validation and lifecycle | Missing fields, malformed or impossible dates, wrong types/nulls, unknown IDs, repeated delete, and update-after-delete. Tests that expose demo API mismatches are marked expected failures. | [API spec](tests/api/booking.spec.ts) |
| API contracts and cleanup | JSON Schemas for booking, booking-ID list, and auth responses; valid/invalid mock fixtures; cleanup of API-created bookings. | [API spec](tests/api/booking.spec.ts) |
| UI availability and task entry | Demo response; add tasks; reject empty/whitespace input; allow duplicate titles. | [UI spec](tests/ui/todomvc.spec.ts) |
| UI task lifecycle | Complete/reactivate, edit/save/cancel, remove blank edits, delete, reload persistence, and remaining-task count. | [UI spec](tests/ui/todomvc.spec.ts) |
| UI filters and keyboard | All/Active/Completed filters, clear completed without removing active tasks, keyboard completion/clear, and accessible control names. | [UI spec](tests/ui/todomvc.spec.ts) |
| UI accessibility and visuals | axe-core WCAG 2.1 A/AA scan through task states; empty and mixed-task screenshot baselines. | [UI spec](tests/ui/todomvc.spec.ts) |

### Known expected failures

These are checks against third-party demos, not defects this repository can
fix. They assert the desired behavior and retain evidence when the public
service differs:

| Report | Observed mismatch |
| --- | --- |
| [API-01](bug-reports/API-01-missing-required-fields.md) | Missing required booking fields return HTTP 500 instead of 400. |
| [API-02](bug-reports/API-02-invalid-dates-accepted.md) | Malformed date strings are accepted. |
| [API-03](bug-reports/API-03-checkout-before-checkin.md) | Checkout before check-in is accepted. |
| [API-04](bug-reports/API-04-invalid-field-types.md) | Invalid field types/null values are accepted or mishandled. |
| [API-05](bug-reports/API-05-unknown-booking-put.md) | PUT for an unknown booking returns HTTP 405 instead of 404. |
| [API-06](bug-reports/API-06-repeat-delete.md) | Repeated deletion returns HTTP 405 instead of 404. |
| [API-07](bug-reports/API-07-update-deleted-booking.md) | Updating a deleted booking returns HTTP 405 instead of 404. |
| [UI-01](bug-reports/UI-01-todomvc-color-contrast.md) | axe-core reports WCAG color-contrast violations in TodoMVC. |

## Run locally

Requires Node.js 22.12 or later.

```sh
npm ci
npx playwright install --with-deps chromium firefox webkit
npm test
```

Tests use one CI retry, 30-second test timeouts, traces and videos retained on
failure, and screenshots captured on failure. Locally, retries are disabled.
Every run writes HTML, JUnit, and JSON results to `playwright-report/` and
`test-results/`.

After a test run, open the HTML report locally with `npm run report`.

To run only one target or browser:

```sh
npx playwright test tests/api/booking.spec.ts --project=chromium-api
npx playwright test tests/ui/todomvc.spec.ts --project=chromium
npx playwright test tests/ui/todomvc.spec.ts --project=firefox
npx playwright test tests/ui/todomvc.spec.ts --project=webkit
npx playwright test tests/ui/todomvc.spec.ts --project=mobile-chromium
```

## Test organization and isolation

- API tests live in `tests/api/booking.spec.ts`. API-created bookings are
  tracked and removed in test cleanup so scenarios do not leave shared state.
  Mock contract fixtures verify that the JSON Schema accepts valid responses
  and rejects malformed ones without calling the live API.
- UI tests live in `tests/ui/todomvc.spec.ts`. Each test starts with a fresh
  Playwright browser context and direct TodoMVC navigation.
- Chromium runs the API suite once. TodoMVC runs in Chromium, Firefox, WebKit,
  and a mobile Chromium viewport.
- Booking, booking-ID list, and authentication responses are checked against
  JSON Schemas. The UI suite runs axe-core WCAG 2.1 A/AA checks across
  interactive task states and screenshot comparisons for empty and mixed-task
  states.
- Live third-party demo services remain the source of truth for integration
  checks. External availability or behavior may therefore affect a run.

## CI evidence and trend dashboard

- Pull requests and pushes run the full suite. A weekly schedule and manual
  `workflow_dispatch` run also check the public demo services.
- CI uploads the HTML report, JUnit/JSON results, traces, screenshots, and
  videos as a 90-day artifact.
- Main-branch, scheduled, and manual runs dispatched on `main` publish a
  pass-rate chart and up to 100 run summaries to GitHub Pages. Set **Settings
  → Pages → Build and deployment → Source** to **GitHub Actions** so the
  workflow can publish the trend dashboard at
  `https://iamritaferraz.github.io/playwright-api-ui-testing/`.
  This also avoids the legacy branch-based Jekyll deployment workflow.
- Pull requests do not publish Pages or require deployment permissions.
- After running tests locally, `npm run qa:trend` builds `site/index.html` from
  the latest JSON result and available history.

## Evidence

- **Latest CI result:** [View Playwright workflow runs](https://github.com/iamritaferraz/playwright-api-ui-testing/actions/workflows/playwright.yml). Open the newest run to see its test result.
- **HTML and test evidence:** Download the `playwright-results-<run_number>` artifact from the workflow run's **Artifacts** section. Reports and failure evidence are retained for 90 days. Local reports can be opened with `npm run report`.
- **Trend dashboard:** [Playwright QA trends](https://iamritaferraz.github.io/playwright-api-ui-testing/).
- **Known issues:** [API-01](bug-reports/API-01-missing-required-fields.md), [API-02](bug-reports/API-02-invalid-dates-accepted.md), [API-03](bug-reports/API-03-checkout-before-checkin.md), [API-04](bug-reports/API-04-invalid-field-types.md), [API-05](bug-reports/API-05-unknown-booking-put.md), [API-06](bug-reports/API-06-repeat-delete.md), [API-07](bug-reports/API-07-update-deleted-booking.md), and [UI-01](bug-reports/UI-01-todomvc-color-contrast.md). Expected-failure checks preserve evidence without hiding demo-service mismatches.

## Testing decisions

- **Reservations:** I prioritized CRUD and search because incorrect or missing
  booking data can affect operations and cost money.
- **API reliability:** Health and authentication checks cover behaviors clients
  depend on to use the API safely.
- **Validation:** Invalid API payloads and authorization failures exercise
  negative paths. Known mismatches in the third-party demos are documented in
  `bug-reports/` and represented by expected-failure checks.
- **User behavior:** TodoMVC flows cover creating, completing, filtering, and
  deleting tasks. Playwright locators and auto-waiting assertions verify the UI
  without fixed delays.
- **Test isolation:** Each API scenario creates unique booking data when needed,
  and each UI test gets an isolated browser context. Tests don't depend on
  execution order or share application state.

## Roadmap

- Perform a manual screen-reader assessment of task creation, status changes,
  filters, editing, and deletion with VoiceOver/Safari and NVDA/Firefox or
  Chrome. The automated axe scan identifies a known contrast issue in the
  public demo.