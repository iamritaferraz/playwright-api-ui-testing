# Playwright API and UI Testing

[![Playwright CI](https://github.com/iamritaferraz/playwright-api-ui-testing/actions/workflows/playwright.yml/badge.svg)](https://github.com/iamritaferraz/playwright-api-ui-testing/actions/workflows/playwright.yml)

## Portfolio profile

This project demonstrates QA automation focused on API and UI testing with
Playwright.

## What is tested

| Target | Test type | What the test verifies |
| --- | --- | --- |
| [Restful Booker API](https://restful-booker.herokuapp.com/apidoc/index.html) | API | Creates a booking, checks the response and ID, then retrieves the booking and verifies its data matches the request. |
| [TodoMVC](https://demo.playwright.dev/todomvc/#/) | UI | Adds a task through the interface and verifies it appears in the list. |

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

I prioritized creating and retrieving a reservation because incorrect or missing
booking data can affect operations and cost money. The UI test covers the basic
task-creation flow, giving the project a first check of user interaction as
well as API behavior.
