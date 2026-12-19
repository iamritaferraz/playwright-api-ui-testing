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
- **CI environment:** GitHub Actions uses `ubuntu-latest` and Node.js 22. Local
  operating systems may differ.
- **Browsers:** The API suite runs once in Chromium. UI scenarios run in
  Chromium, Firefox, WebKit, and mobile Chromium using Playwright's emulated
  iPhone 13 profile; this is not a physical-device test. Browser binaries are
  installed for the Playwright version in the lockfile rather than pinned
  independently.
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

## Test basis and traceability

- API expectations are based on the public [Restful Booker API
  documentation](https://restful-booker.herokuapp.com/apidoc/index.html) and
  standard HTTP behavior.
- UI expectations are based on TodoMVC's visible task-management behavior and
  the interactions documented in the UI spec.
- The [README test inventory](../README.md#test-inventory) maps coverage areas
  to their specs; test titles and comments identify individual scenarios.
  Public demo targets do not provide controlled project requirements, so this
  repository does not maintain a formal requirement-to-test traceability
  matrix.

## Ownership and change control

The repository maintainer owns this plan, the automated checks, and updates to
known-issue reports. Changes to test scope or expected behavior should update
the plan, README inventory, relevant spec, and any affected bug report in the
same change. This portfolio has no independent test-approval role or formal
release sign-off gate.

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

| Risk | Response |
| --- | --- |
| A public demo is unavailable or changes behavior. | Check the CI report and reproduce before filing a product mismatch; report service availability separately from a confirmed behavior defect. |
| A documented expected failure is fixed or changes again. | `test.fail` flags an unexpected pass; verify the new behavior, then update the spec and bug report together. |
| Browser or font differences cause visual noise. | Keep snapshots tied to the configured browser projects and use the existing masks/tolerance; review diffs before changing baselines or thresholds. |
| Automated accessibility checks miss assistive-technology issues. | Complete the manual screen-reader assessment below and record the software versions, interactions, findings, and evidence. |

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

## Failure triage and reporting

For an unexpected CI failure, review the HTML report and attached trace,
screenshot, and video before classifying it as a product defect. Re-run the
smallest relevant test locally when practical to distinguish a reproducible
behavior mismatch from a transient external-service or environment failure.
For a confirmed mismatch, add or update a report in [`bug-reports/`](../bug-reports/)
with reproduction steps, expected and actual results, impact, and evidence,
and link the relevant test. Mark a test as an expected failure only for a
reproducible, documented mismatch; remove that marker and update the report
when the behavior is corrected.

CI produces HTML, JUnit, and JSON results, while the dashboard summarizes
run-level pass/fail/skip/flaky counts and pass rate. Use the detailed reports
and artifacts for individual failures; the dashboard is a compact history, not
a substitute for triage or a complete quality metric.

## References

These references inform the practices in this plan; they are guidance, not a
claim of certification or formal conformance:

- [ISTQB Certified Tester Foundation Level (CTFL) v4.0](https://www.istqb.org/certifications/certified-tester-foundation-level-ctfl-v4-0/)
  and its [v4.0.1 syllabus](https://istqb.org/?sdm_process_download=1&download_id=3345):
  test planning, risk management, monitoring/control/completion,
  configuration management, and defect management.
- [Playwright Test reporters](https://playwright.dev/docs/test-reporters):
  configuring multiple reporters and producing CI-oriented test results.
- [W3C Web Content Accessibility Guidelines (WCAG) 2.1](https://www.w3.org/TR/WCAG21/):
  the accessibility success criteria targeted by the automated scans.
- [W3C WCAG Evaluation Methodology (WCAG-EM) 2.0](https://www.w3.org/TR/wcag-em-2/):
  guidance for scoping, sampling, evaluating, and reporting accessibility
  findings. The planned screen-reader checks are a focused manual assessment,
  not a full WCAG-EM conformance evaluation.
