# API-07: Updating a deleted booking returns HTTP 405

## Description

The booking API responds with HTTP 405 when an authenticated partial update
targets a booking that has already been deleted.

## Actual result

`PATCH /booking/:id` returns HTTP 405 after the booking has been deleted.

## Expected result

The API should return HTTP 404 because the requested booking no longer exists.

## Evidence

- Automated expected-failure check:
  `PATCH /booking/:id returns 404 after the booking has been deleted`
- The CI JUnit/HTML reports capture the observed status.
