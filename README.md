# Playwright API and UI Testing

[![Playwright CI](https://github.com/iamritaferraz/playwright-api-ui-testing/actions/workflows/playwright.yml/badge.svg)](https://github.com/iamritaferraz/playwright-api-ui-testing/actions/workflows/playwright.yml)

## Project overview

This portfolio project demonstrates the **QA Analyst** profile through
automated testing of an API and a web interface.

- **QA focus:** Check expected behavior, response statuses, JSON data, and user
  interactions, then use the results as evidence.
- **Tools:** Playwright runs the API and browser UI tests. GitHub Actions runs
  the suite automatically on pushes and pull requests.
- **Coverage:** Seventeen API scenarios exercise Restful Booker; nine UI flows
  exercise TodoMVC.
- **Results:** Each run produces test results and a downloadable HTML report
  that makes failures easier to investigate.

## What is tested

| Target | Test type | What the test verifies |
| --- | --- | --- |
| [Restful Booker API](https://restful-booker.herokuapp.com/apidoc/index.html) | API (17 scenarios) | Checks health, list/search by names and dates, create/read, invalid payloads, authentication, authorized and rejected writes, updates, and deletion—including status codes and JSON responses. |
| [TodoMVC](https://demo.playwright.dev/todomvc/#/) | UI (9 flows) | Adds, rejects empty tasks, completes/reactivates, edits, filters, clears completed, deletes, and persists tasks across reloads. |

## Run locally

Requires Node.js 22 or later.

```sh
npm ci
npx playwright install chromium
npm test
```

After a test run, open the HTML report locally with `npm run report`.

## Evidence

- **Latest CI result:** [View Playwright workflow runs](https://github.com/iamritaferraz/playwright-api-ui-testing/actions/workflows/playwright.yml). Open the newest run to see its test result.
- **HTML report:** Download the `playwright-report-<run_number>` artifact from that run's **Artifacts** section. Reports are retained for 30 days. The report for these local test runs can also be opened with `npm run report`.
- **Bugs found in the external API:**
  - **API-01 — Missing required fields:** `POST /booking` with `{"firstname":"Incomplete"}` returns HTTP 500. Expected: a 4xx validation response and no booking created.
  - **API-02 — Invalid dates accepted:** `POST /booking` with invalid check-in and check-out strings returns HTTP 200 and malformed date values. Expected: a 4xx validation response and no booking created.

  Both are documented as expected-failure tests in the [API test file](tests/api/booking.spec.ts); the CI HTML report records the observed results.

## Testing decisions

- **Reservations:** I prioritized CRUD and search because incorrect or missing
  booking data can affect operations and cost money.
- **API reliability:** Health and authentication checks cover behaviors clients
  depend on to use the API safely.
- **Validation:** Invalid API payloads and authorization failures exercise
  negative paths. Two validation checks are marked as expected failures because
  the third-party demo API currently mishandles those requests.
- **User behavior:** TodoMVC flows cover creating, completing, filtering, and
  deleting tasks. Playwright locators and auto-waiting assertions verify the UI
  without fixed delays.
- **Test isolation:** Each API scenario creates unique booking data when needed,
  and each UI test gets an isolated browser context. Tests don't depend on
  execution order or share application state.
