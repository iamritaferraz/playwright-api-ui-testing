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
- **Results:** Each run produces test results and a downloadable HTML report
  that makes failures easier to investigate.

## What is tested

| Target | Test type | What the test verifies |
| --- | --- | --- |
| [Restful Booker API](https://restful-booker.herokuapp.com/apidoc/index.html) | API | Checks health, list/search by names and dates, create/read, invalid payloads, authentication, authorized and rejected writes, updates, deletion, response contracts, and cleanup. |
| [TodoMVC](https://demo.playwright.dev/todomvc/#/) | UI | Adds and rejects tasks, completes/reactivates tasks, edits/cancels edits, filters, clears completed tasks, deletes tasks, persists state, supports keyboard use, checks accessible controls, and compares a visual baseline. |

## Run locally

Requires Node.js 22 or later.

```sh
npm ci
npx playwright install --with-deps chromium firefox webkit
npm test
```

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
- UI tests live in `tests/ui/todomvc.spec.ts`. Each test starts with a fresh
  Playwright browser context and direct TodoMVC navigation.
- Chromium runs the API suite once. TodoMVC runs in Chromium, Firefox, WebKit,
  and a mobile Chromium viewport.
- Live third-party demo services remain the source of truth for integration
  checks. External availability or behavior may therefore affect a run.

## Evidence

- **Latest CI result:** [View Playwright workflow runs](https://github.com/iamritaferraz/playwright-api-ui-testing/actions/workflows/playwright.yml). Open the newest run to see its test result.
- **HTML report:** Download the `playwright-report-<run_number>` artifact from that run's **Artifacts** section. Reports are retained for 30 days. The report for these local test runs can also be opened with `npm run report`.
- **Bug reports:** [API-01 — Missing required fields return HTTP 500](bug-reports/API-01-missing-required-fields.md), [API-02 — Invalid dates are accepted](bug-reports/API-02-invalid-dates-accepted.md), [API-03 — Checkout before check-in is accepted](bug-reports/API-03-checkout-before-checkin.md), and [API-04 — Invalid field types are mishandled](bug-reports/API-04-invalid-field-types.md). These have expected-failure checks in the [API test file](tests/api/booking.spec.ts); the CI HTML report records the observed results.

## Testing decisions

- **Reservations:** I prioritized CRUD and search because incorrect or missing
  booking data can affect operations and cost money.
- **API reliability:** Health and authentication checks cover behaviors clients
  depend on to use the API safely.
- **Validation:** Invalid API payloads and authorization failures exercise
  negative paths. Known mismatches in the third-party demo API are documented in
  `bug-reports/` and represented by expected-failure checks.
- **User behavior:** TodoMVC flows cover creating, completing, filtering, and
  deleting tasks. Playwright locators and auto-waiting assertions verify the UI
  without fixed delays.
- **Test isolation:** Each API scenario creates unique booking data when needed,
  and each UI test gets an isolated browser context. Tests don't depend on
  execution order or share application state.

## Roadmap

- Add Playwright failure diagnostics: retain traces on failure, capture
  screenshots and videos, and define timeout/retry settings for useful CI
  triage.
- Add scheduled and manual CI runs so external service changes are detected
  even without source pushes or pull requests.
- Publish JUnit and/or JSON reports for dashboards and issue-management tools.
- Add long-term test-result trend storage and historical pass/fail metrics.
- Add a retry policy that distinguishes transient demo-service failures from
  reproducible application defects.
- Add HTTP response-schema validation for every API operation.
- Add service-availability checks and mock-backed contract tests to reduce
  dependence on live external state.
- Add visual baselines for Firefox and WebKit/mobile states where rendering is
  intentionally browser-specific.