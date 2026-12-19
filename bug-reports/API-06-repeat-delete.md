# API-06: Deleting a booking twice returns HTTP 405

## Description

After an authenticated delete succeeds, repeating the delete for the same
booking returns HTTP 405.

## Actual result

The second `DELETE /booking/:id` request returns HTTP 405.

## Expected result

The API should consistently return HTTP 404 for a booking that has already
been deleted.

## Evidence

- Automated expected-failure check:
  `DELETE /booking/:id returns 404 when deleting the same booking twice`
- The CI JUnit/HTML reports capture the observed status.
