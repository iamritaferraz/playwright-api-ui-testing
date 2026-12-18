# API-01: Missing required booking fields return HTTP 500

## Description

The booking endpoint does not return a client validation error when required
booking data is missing. Instead, it returns a server error, which makes an
invalid client request look like a service failure.

## Steps to reproduce

1. Send a `POST` request to `https://restful-booker.herokuapp.com/booking`.
2. Set `Content-Type: application/json`.
3. Use this request body:

   ```json
   {
     "firstname": "Incomplete"
   }
   ```

## Actual result

The API responds with **HTTP 500 Internal Server Error**.

## Expected result

The API should respond with **HTTP 400 Bad Request** and a validation message
identifying the missing fields. It should not create a booking.

## Evidence

- Reproduced against the public demo API.
- Automated expected-failure check: [POST /booking rejects a booking missing required fields](../tests/api/booking.spec.ts).
- The CI HTML report records the response status.
