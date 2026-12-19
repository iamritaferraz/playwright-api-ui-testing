# API-03: Checkout before check-in is accepted

## Description

The booking endpoint accepts a checkout date earlier than the check-in date.

## Actual result

The API may create a booking with an impossible stay range.

## Expected result

The API should reject the payload with HTTP 400 and identify the invalid date
range.

## Evidence

- Automated expected-failure check:
  `POST /booking rejects a checkout before check-in`
- The check is recorded in the API test file and CI HTML report.
