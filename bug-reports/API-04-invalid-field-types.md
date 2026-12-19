# API-04: Invalid booking field types are accepted or mishandled

## Description

The booking endpoint does not consistently validate field types or `null`
values for numeric and boolean fields.

## Actual result

A string price or `null` deposit-paid value may be accepted or mishandled.

## Expected result

The API should return HTTP 400 for invalid field types or `null` values and
should not create a booking.

## Evidence

- Automated expected-failure check:
  `POST /booking rejects wrong field types and null values`
- The check is recorded in the API test file and CI HTML report.
