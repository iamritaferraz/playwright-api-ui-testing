# API-05: Updating an unknown booking returns HTTP 405

## Description

The booking API responds with HTTP 405 when an authenticated `PUT` targets a
booking ID that does not exist.

## Actual result

`PUT /booking/0` returns HTTP 405.

## Expected result

The API should return HTTP 404 because the requested booking does not exist.

## Evidence

- Automated expected-failure check:
  `PUT /booking/:id returns 404 for an unknown booking`
- The CI JUnit/HTML reports capture the observed status.
