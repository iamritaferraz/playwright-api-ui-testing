# Copilot instructions

## Repository purpose

This is a small Playwright TypeScript portfolio project for automated API and UI testing. It has no application source or local web server: API tests run against Restful Booker and UI tests run against the public TodoMVC demo.

## Commands

- Requires Node.js 22 or later.
- Install dependencies: `npm ci`
- Install the browser used by local and CI runs: `npx playwright install --with-deps chromium`
- Run the full suite: `npm test`
- Run one spec file:
  - `npx playwright test tests/api/booking.spec.ts`
  - `npx playwright test tests/ui/todomvc.spec.ts`
- Run one test by title:
  - `npm test -- -g "POST /booking creates a booking and returns its ID and data"`
- Run in headed mode: `npx playwright test --headed`
- Open the latest HTML report: `npm run report`

There is no separate build or lint script. `npm test` invokes `playwright test`.

## Architecture and configuration

- `playwright.config.ts` sets `testDir: './tests'`, writes list and HTML reports, and sets the Restful Booker base URL in `use.baseURL`.
- Tests are organized by target:
  - `tests/api/booking.spec.ts` uses Playwright's `request` fixture and relative paths such as `/booking` and `/auth`.
  - `tests/ui/todomvc.spec.ts` navigates directly to the public TodoMVC URL and uses Playwright locators and assertions.
- `@playwright/test` is the only runtime dependency category; imports and fixtures come directly from that package.
- `.github/workflows/playwright.yml` runs on pushes and pull requests with Node.js 22 and Chromium, then uploads `playwright-report/` as a 30-day artifact.

## Test conventions

- API-created bookings must use `makeBooking()` or a deliberate override of that generated shape. It gives each booking a unique random UUID-based name, helping list/search and deletion assertions avoid shared state.
- API authentication uses `GET /auth` through `getAuthToken(request)` and passes the token as `Cookie: token=<token>`.
- For API mutations, verify both the mutation response and the follow-up state with a subsequent `GET` where practical.
- API tests that create known resources should remove created bookings when the test needs cleanup. The malformed-date test demonstrates cleanup after an unexpected successful create.
- UI tests use `test.beforeEach` for initial navigation and local helper functions such as `addTodo(page, title)` for repeated behavior. Prefer user-facing Playwright locators (`getByPlaceholder`, `getByRole`, `getByText`) and stable TodoMVC CSS locators only for elements or structure with no better role/query.
- Let Playwright assertions use auto-waiting; do not add fixed delays.
- Preserve browser isolation: Playwright creates a fresh browser context for each UI test, and UI tests should not depend on execution order or persisted application state.
- Do not remove or rewrite the two expected-failure checks:
  - Missing booking fields are marked with `test.fail` because the demo API returns 500 instead of 400.
  - Malformed booking dates are marked with `test.fail` because the demo API accepts and creates them instead of returning 400.
- Keep bug report evidence in `bug-reports/` consistent with the corresponding expected-failure test.

## Generated and external-state files

- `node_modules/`, `playwright-report/`, and `test-results/` are ignored and should not be edited or committed.
- CI and local runs depend on third-party demo services, so failures may reflect external availability or behavior rather than repository code.
