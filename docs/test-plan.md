# QA Test Plan

## Purpose

Define the scope, execution approach, evidence, and known limitations for this
Playwright portfolio. The test titles and comments in the spec files are the
source of truth for individual automated cases.

## Objectives and scope

The suite checks the public Restful Booker API and TodoMVC demo for expected
behavior, response contracts, core user workflows, accessibility signals, and
visual regressions.

| Target | In scope | Not covered |
| --- | --- | --- |
| Restful Booker API | Availability, booking CRUD/search, authentication, authorization, input validation, response schemas, state after mutation, and cleanup. | Load/performance, penetration testing, production service-level objectives, and behavior outside the public demo API. |
| TodoMVC UI | Availability, task entry and lifecycle, filters, keyboard controls, accessible names, automated WCAG checks, and visual snapshots. | Full WCAG conformance certification, manual assistive-technology testing, and behavior outside the public demo UI. |

## Test approach

- **API integration:** Playwright API requests exercise the live service. Mutations
  are checked against their responses and, where useful, a subsequent GET.
- **Contract checks:** JSON Schemas validate booking, booking-ID list, and
  authentication responses. Mock fixtures verify valid and malformed booking
  responses without depending on the live service.
- **Browser UI:** Playwright checks user-visible TodoMVC behavior in isolated
  browser contexts. Assertions use auto-waiting rather than fixed delays.
- **Accessibility:** axe-core checks WCAG 2.1 A/AA rules on initial and
  interactive task states. This supplements, but does not replace, manual
  screen-reader testing.
- **Visual regression:** Empty and mixed-task screenshots are compared with
  committed baselines. Text masks and a small pixel tolerance reduce
  cross-platform font-rendering noise.

Detailed coverage is summarized in the [README test inventory](../README.md#test-inventory)
and implemented in [the API spec](../tests/api/booking.spec.ts) and
[the UI spec](../tests/ui/todomvc.spec.ts).

## Environment and execution

- **Runtime:** Node.js 22.12 or later; install dependencies with `npm ci`.
- **Browsers:** The API suite runs once in Chromium. UI scenarios run in
  Chromium, Firefox, WebKit, and mobile Chromium using the iPhone 13 device
  profile.
- **CI:** GitHub Actions runs on pushes and pull requests, weekly on Monday,
  and via manual dispatch. The suite uses one retry in CI and no retries
  locally.
- **Reports:** Each run generates HTML, JUnit, and JSON results. CI retains
  reports and failure evidence for 90 days; traces and videos are retained on
  failure, and screenshots are captured on failure.
- **Trend history:** Main-branch, scheduled, and manual runs on `main` publish
  test-result history to the [QA dashboard](https://iamritaferraz.github.io/playwright-api-ui-testing/).

Run all tests with `npm test`. Select API/UI browser projects or an individual
spec using the commands in the [README](../README.md#run-locally). Run
`npx playwright test --list` to see the expanded test inventory.

## Data and isolation

- API-created bookings use unique UUID-derived names and are tracked for
  authenticated cleanup after each test. Invalid payload tests also track a
  booking if the demo unexpectedly creates one.
- UI tests use a fresh Playwright browser context and navigate directly to
  TodoMVC. Tests must not depend on execution order or persisted data from
  another test.
- Fixed booking dates are scenario data, not a guarantee that the public demo
  service is available or stable.

## Entry and exit criteria

**Entry:** dependencies are installed, required Playwright browsers are
available, and external demo services can be reached.

**Exit:** no unexpected test failures; API/UI assertions and report generation
complete; any remaining expected failures match a documented issue and include
evidence. Expected-failure checks use Playwright `test.fail`: they retain a
passing CI result while the external behavior is wrong, and flag an
unexpected pass if the service behavior changes.

## Known issues and risks

The suite depends on public third-party demos whose availability and behavior
can change independently of this repository. Known mismatches are documented
in [`bug-reports/`](../bug-reports/):

- API-01 through API-07 cover validation and missing-resource behavior that
  differs from the expected API contract.
- UI-01 records the TodoMVC contrast violations detected by axe-core.

The manual screen-reader assessment is still outstanding. It should cover
creation, completion/reactivation, filtering, editing, and deletion with at
least VoiceOver/Safari on macOS and NVDA with Firefox or Chrome on Windows.
Record assistive-technology and browser versions, focus order, spoken names and
states, task-count announcements, findings, and evidence. These public demos
are external dependencies; this repository cannot directly remediate their
application defects.

## Maintenance

Update this plan and the README coverage inventory when test scope, environments,
or known issues change. Keep case-specific expected and actual behavior in the
test titles/comments and linked bug reports rather than duplicating every
assertion here.
