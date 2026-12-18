# Playwright API and UI Testing

[![Playwright CI](https://github.com/iamritaferraz/playwright-api-ui-testing/actions/workflows/playwright.yml/badge.svg)](https://github.com/iamritaferraz/playwright-api-ui-testing/actions/workflows/playwright.yml)

## Portfolio profile

This project demonstrates QA automation focused on API and UI testing with
Playwright.

## What is tested

| Target | Test type | What the test verifies |
| --- | --- | --- |
| [Restful Booker API](https://restful-booker.herokuapp.com/apidoc/index.html) | API (9 scenarios) | Checks health, list/search, create/read, unknown IDs, authentication, full and partial updates, and deletion—including response statuses and JSON data. |
| [TodoMVC](https://demo.playwright.dev/todomvc/#/) | UI (4 flows) | Adds, completes, filters, and deletes tasks using the interface. |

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
- **Bugs found:** No product bugs identified by the current checks. See [Issues](https://github.com/iamritaferraz/playwright-api-ui-testing/issues) for tracked findings.

The CI result and downloadable report will appear after the workflow is pushed and its first run completes.

## Testing decisions

I prioritized reservation CRUD and search because incorrect or missing booking
data can affect operations and cost money. The tests also check health and
authentication, since clients depend on those behaviors to use the API safely.
The TodoMVC flows cover creating, completing, filtering, and deleting tasks.
Playwright locators target the controls and task rows; web-first assertions
wait for the expected UI state instead of relying on fixed delays.
Each API scenario creates its own uniquely named booking when needed, and each
UI test gets an isolated browser context, so tests do not rely on execution order
or share application state.
