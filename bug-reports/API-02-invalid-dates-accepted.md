# API-02: Invalid booking dates are accepted

## Description

The booking endpoint accepts non-date strings for check-in and check-out and
returns a successful response containing malformed date values.

## Steps to reproduce

1. Send a `POST` request to `https://restful-booker.herokuapp.com/booking`.
2. Set `Content-Type: application/json`.
3. Use this request body:

   ```json
   {
     "firstname": "Test",
     "lastname": "Date",
     "totalprice": 100,
     "depositpaid": true,
     "bookingdates": {
       "checkin": "not-a-date",
       "checkout": "also-not-a-date"
     }
   }
   ```

## Actual result

The API responds with **HTTP 200 OK** and returns a booking whose date values
are malformed (observed as `0NaN-aN-aN`).

## Expected result

The API should respond with **HTTP 400 Bad Request**, identify the invalid date
fields, and not create a booking.

## Evidence

- Reproduced against the public demo API.
- Automated expected-failure check: [POST /booking rejects malformed booking dates](../tests/api/booking.spec.ts).
- The test removes the malformed booking if the API creates one; the CI HTML
  report records the response status.
