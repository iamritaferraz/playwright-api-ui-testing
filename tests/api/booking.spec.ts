import { randomUUID } from 'node:crypto';
import Ajv, { type ValidateFunction } from 'ajv';
import { expect, test, type APIRequestContext } from '@playwright/test';

type Booking = {
  firstname: string;
  lastname: string;
  totalprice: number;
  depositpaid: boolean;
  bookingdates: {
    checkin: string;
    checkout: string;
  };
  additionalneeds: string;
};

type BookingResponse = {
  bookingid: number;
  booking: Booking;
};

type BookingId = { bookingid: number };
type AuthTokenResponse = { token: string };
type AuthErrorResponse = { reason: string };

const bookingSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['firstname', 'lastname', 'totalprice', 'depositpaid', 'bookingdates', 'additionalneeds'],
  properties: {
    firstname: { type: 'string' },
    lastname: { type: 'string' },
    totalprice: { type: 'number' },
    depositpaid: { type: 'boolean' },
    bookingdates: {
      type: 'object',
      additionalProperties: false,
      required: ['checkin', 'checkout'],
      properties: {
        checkin: { type: 'string' },
        checkout: { type: 'string' },
      },
    },
    additionalneeds: { type: 'string' },
  },
} as const;

const bookingResponseSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['bookingid', 'booking'],
  properties: {
    bookingid: { type: 'integer' },
    booking: bookingSchema,
  },
} as const;

const bookingIdsSchema = {
  type: 'array',
  items: {
    type: 'object',
    additionalProperties: false,
    required: ['bookingid'],
    properties: { bookingid: { type: 'integer' } },
  },
} as const;

const authTokenSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['token'],
  properties: { token: { type: 'string', minLength: 1 } },
} as const;

const authErrorSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['reason'],
  properties: { reason: { type: 'string', minLength: 1 } },
} as const;

const validateBooking = new Ajv({ allErrors: true }).compile<Booking>(bookingSchema);
const validateBookingResponse = new Ajv({ allErrors: true }).compile<BookingResponse>(bookingResponseSchema);
const validateBookingIds = new Ajv({ allErrors: true }).compile<BookingId[]>(bookingIdsSchema);
const validateAuthToken = new Ajv({ allErrors: true }).compile<AuthTokenResponse>(authTokenSchema);
const validateAuthError = new Ajv({ allErrors: true }).compile<AuthErrorResponse>(authErrorSchema);

function assertSchema<T>(validator: ValidateFunction<T>, value: unknown): asserts value is T {
  expect(validator(value), JSON.stringify(validator.errors)).toBe(true);
}

function makeBooking(): Booking {
  const suffix = randomUUID().replaceAll('-', '').slice(0, 12);

  return {
    firstname: 'Playwright',
    lastname: `Booking${suffix}`,
    totalprice: 350,
    depositpaid: true,
    bookingdates: {
      checkin: '2027-01-06',
      checkout: '2027-01-10',
    },
    additionalneeds: 'Breakfast',
  };
}

const createdBookingIds = new Set<number>();

async function postBooking(request: APIRequestContext, booking: unknown) {
  const response = await request.post('/booking', { data: booking });
  if (response.status() === 200) {
    const body: unknown = await response.json();
    if (
      typeof body === 'object' &&
      body !== null &&
      'bookingid' in body &&
      typeof body.bookingid === 'number'
    ) {
      createdBookingIds.add(body.bookingid);
    }
  }

  return response;
}

async function createBooking(request: APIRequestContext, booking = makeBooking()) {
  const response = await postBooking(request, booking);
  expect(response.status()).toBe(200);

  const body: unknown = await response.json();
  assertSchema(validateBookingResponse, body);
  const result = body;
  expect(result.bookingid).toEqual(expect.any(Number));
  expect(result.booking).toEqual(booking);

  return { id: result.bookingid, booking };
}

test.afterEach(async ({ request }) => {
  if (createdBookingIds.size === 0) return;

  const ids = [...createdBookingIds];
  createdBookingIds.clear();
  const token = await getAuthToken(request);
  for (const id of ids) {
    const response = await request.delete(`/booking/${id}`, {
      headers: { Cookie: `token=${token}` },
    });
    expect([201, 404, 405]).toContain(response.status());

    const getResponse = await request.get(`/booking/${id}`);
    expect(getResponse.status()).toBe(404);
  }
});

async function getAuthToken(request: APIRequestContext) {
  const response = await request.post('/auth', {
    data: { username: 'admin', password: 'password123' },
  });
  expect(response.status()).toBe(200);

  const body: unknown = await response.json();
  assertSchema(validateAuthToken, body);
  const result = body;
  expect(result.token).toEqual(expect.any(String));

  return result.token;
}

// Verifies the JSON Schema accepts a valid mock response and rejects malformed fields.
test('booking response schema validates mock contract fixtures', async () => {
  const validMockResponse: BookingResponse = {
    bookingid: 42,
    booking: {
      firstname: 'Mock',
      lastname: 'Guest',
      totalprice: 150,
      depositpaid: true,
      bookingdates: { checkin: '2027-01-06', checkout: '2027-01-10' },
      additionalneeds: 'Breakfast',
    },
  };
  const invalidMockResponse: unknown = {
    ...validMockResponse,
    booking: { ...validMockResponse.booking, totalprice: 'one hundred fifty' },
  };

  expect(validateBookingResponse(validMockResponse)).toBe(true);
  expect(validateBookingResponse(invalidMockResponse)).toBe(false);
});

// Confirms the health endpoint returns the API's expected success response.
test('GET /ping reports that the API is healthy', async ({ request }) => {
  const response = await request.get('/ping');

  expect(response.status()).toBe(201);
  expect(await response.text()).toBe('Created');
});

// Confirms a newly created booking appears in the booking ID listing.
test('GET /booking returns a JSON list of booking IDs', async ({ request }) => {
  const created = await createBooking(request);
  const response = await request.get('/booking');

  expect(response.status()).toBe(200);
  const body: unknown = await response.json();
  assertSchema(validateBookingIds, body);
  const bookings = body;
  expect(bookings).toContainEqual({ bookingid: created.id });
});

// Confirms booking creation returns the assigned ID and submitted booking data.
test('POST /booking creates a booking and returns its ID and data', async ({ request }) => {
  await createBooking(request);
});

// Checks that incomplete booking payloads are rejected with a client error.
test('POST /booking rejects a booking missing required fields', async ({ request }) => {
  test.fail(true, 'The demo API currently responds with HTTP 500 for this invalid payload.');

  const response = await postBooking(request, { firstname: 'Incomplete' });

  expect(response.status()).toBe(400);
});

// Checks that malformed check-in and checkout values are rejected.
test('POST /booking rejects malformed booking dates', async ({ request }) => {
  test.fail(true, 'The demo API currently accepts malformed dates with HTTP 200.');

  const malformedBooking: Booking = {
    ...makeBooking(),
    bookingdates: {
      checkin: 'not-a-date',
      checkout: 'also-not-a-date',
    },
  };
  const response = await postBooking(request, malformedBooking);
  let createdId: number | undefined;

  try {
    if (response.status() === 200) {
      const result: { bookingid?: number } = await response.json();
      createdId = result.bookingid;
    }

    expect(response.status()).toBe(400);
  } finally {
    if (createdId !== undefined) {
      const token = await getAuthToken(request);
      const deleteResponse = await request.delete(`/booking/${createdId}`, {
        headers: { Cookie: `token=${token}` },
      });
      expect(deleteResponse.status()).toBe(201);
      createdBookingIds.delete(createdId);

      const getResponse = await request.get(`/booking/${createdId}`);
      expect(getResponse.status()).toBe(404);
    }
  }
});

// Confirms invalid credentials produce the documented authentication response.
test('POST /auth reports invalid credentials in its JSON response', async ({ request }) => {
  const response = await request.post('/auth', {
    data: { username: 'admin', password: 'wrong-password' },
  });

  expect(response.status()).toBe(200);
  const body: unknown = await response.json();
  assertSchema(validateAuthError, body);
  expect(body).toEqual({ reason: 'Bad credentials' });
});

// Confirms an existing booking can be retrieved by ID with its complete data.
test('GET /booking/:id returns the created booking as JSON', async ({ request }) => {
  const created = await createBooking(request);

  const response = await request.get(`/booking/${created.id}`);

  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual(created.booking);
});

// Confirms the booking listing can filter by both guest name fields.
test('GET /booking filters results by first and last name', async ({ request }) => {
  const created = await createBooking(request);

  const response = await request.get('/booking', {
    params: {
      firstname: created.booking.firstname,
      lastname: created.booking.lastname,
    },
  });

  expect(response.status()).toBe(200);
  const results: Array<{ bookingid: number }> = await response.json();
  expect(results).toContainEqual({ bookingid: created.id });
});

// Confirms the booking listing can filter by check-in and checkout dates.
test('GET /booking filters results by stay dates', async ({ request }) => {
  const created = await createBooking(request);

  const response = await request.get('/booking', {
    params: {
      checkin: '2027-01-05',
      checkout: created.booking.bookingdates.checkout,
    },
  });

  expect(response.status()).toBe(200);
  const results: Array<{ bookingid: number }> = await response.json();
  expect(results).toContainEqual({ bookingid: created.id });
});

// Confirms date filtering excludes a booking on the exclusive check-in cutoff.
test('GET /booking excludes a booking on the check-in cutoff date', async ({ request }) => {
  const created = await createBooking(request);

  const response = await request.get('/booking', {
    params: { checkin: created.booking.bookingdates.checkin },
  });

  expect(response.status()).toBe(200);
  const results: Array<{ bookingid: number }> = await response.json();
  expect(results).not.toContainEqual({ bookingid: created.id });
});

// Confirms retrieving a nonexistent booking returns HTTP 404.
test('GET /booking/:id returns 404 for an unknown booking', async ({ request }) => {
  const response = await request.get('/booking/0');

  expect(response.status()).toBe(404);
  expect(await response.text()).toBe('Not Found');
});

// Confirms an authenticated PUT replaces booking data and persists the change.
test('PUT /booking/:id replaces a booking when authenticated', async ({ request }) => {
  const created = await createBooking(request);
  const token = await getAuthToken(request);
  const updatedBooking = { ...created.booking, firstname: 'Updated' };

  const response = await request.put(`/booking/${created.id}`, {
    headers: { Cookie: `token=${token}` },
    data: updatedBooking,
  });

  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual(updatedBooking);

  const getResponse = await request.get(`/booking/${created.id}`);
  expect(getResponse.status()).toBe(200);
  expect(await getResponse.json()).toEqual(updatedBooking);
});

// Confirms an unauthenticated PUT is rejected without changing the booking.
test('PUT /booking/:id rejects an update without authentication', async ({ request }) => {
  const created = await createBooking(request);
  const attemptedUpdate = { ...created.booking, firstname: 'Unauthorized' };

  const response = await request.put(`/booking/${created.id}`, {
    data: attemptedUpdate,
  });

  expect(response.status()).toBe(403);

  const getResponse = await request.get(`/booking/${created.id}`);
  expect(getResponse.status()).toBe(200);
  expect(await getResponse.json()).toEqual(created.booking);
});

// Confirms an unauthenticated PATCH is rejected without changing the booking.
test('PATCH /booking/:id rejects a partial update without authentication', async ({ request }) => {
  const created = await createBooking(request);

  const response = await request.patch(`/booking/${created.id}`, {
    data: { firstname: 'Unauthorized' },
  });

  expect(response.status()).toBe(403);

  const getResponse = await request.get(`/booking/${created.id}`);
  expect(getResponse.status()).toBe(200);
  expect(await getResponse.json()).toEqual(created.booking);
});

// Confirms an authenticated PATCH updates one field and preserves the rest.
test('PATCH /booking/:id changes only the supplied booking field', async ({ request }) => {
  const created = await createBooking(request);
  const token = await getAuthToken(request);
  const updatedFirstname = 'PartiallyUpdated';

  const response = await request.patch(`/booking/${created.id}`, {
    headers: { Cookie: `token=${token}` },
    data: { firstname: updatedFirstname },
  });

  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({
    ...created.booking,
    firstname: updatedFirstname,
  });

  const getResponse = await request.get(`/booking/${created.id}`);
  expect(getResponse.status()).toBe(200);
  expect(await getResponse.json()).toEqual({
    ...created.booking,
    firstname: updatedFirstname,
  });
});

// Confirms an unauthenticated DELETE is rejected and leaves the booking intact.
test('DELETE /booking/:id rejects deletion without authentication', async ({ request }) => {
  const created = await createBooking(request);

  const response = await request.delete(`/booking/${created.id}`);

  expect(response.status()).toBe(403);

  const getResponse = await request.get(`/booking/${created.id}`);
  expect(getResponse.status()).toBe(200);
  expect(await getResponse.json()).toEqual(created.booking);
});

// Confirms an authenticated DELETE removes the booking from subsequent reads.
test('DELETE /booking/:id removes an authenticated booking', async ({ request }) => {
  const created = await createBooking(request);
  const token = await getAuthToken(request);

  const deleteResponse = await request.delete(`/booking/${created.id}`, {
    headers: { Cookie: `token=${token}` },
  });

  expect(deleteResponse.status()).toBe(201);
  expect(await deleteResponse.text()).toBe('Created');
  createdBookingIds.delete(created.id);

  const getResponse = await request.get(`/booking/${created.id}`);
  expect(getResponse.status()).toBe(404);
});

// Checks that a booking with checkout earlier than check-in is rejected.
test('POST /booking rejects a checkout before check-in', async ({ request }) => {
  test.fail(true, 'The demo API currently accepts impossible check-in and checkout ranges.');

  const invalidBooking: Booking = {
    ...makeBooking(),
    bookingdates: {
      checkin: '2027-01-10',
      checkout: '2027-01-06',
    },
  };

  const response = await postBooking(request, invalidBooking);
  expect(response.status()).toBe(400);
});

// Checks that malformed field types and null values are rejected.
test('POST /booking rejects wrong field types and null values', async ({ request }) => {
  test.fail(true, 'The demo API currently may accept or mishandle malformed field types.');

  const invalidBooking = {
    ...makeBooking(),
    totalprice: 'not-a-price',
    depositpaid: null,
  };

  const response = await postBooking(request, invalidBooking);
  expect(response.status()).toBe(400);
});

// Confirms missing credentials receive the same rejection response as invalid ones.
test('POST /auth rejects missing credentials', async ({ request }) => {
  const response = await request.post('/auth', { data: {} });

  expect(response.status()).toBe(200);
  const body: unknown = await response.json();
  assertSchema(validateAuthError, body);
  expect(body).toEqual({ reason: 'Bad credentials' });
});

// Confirms a PUT with an invalid authentication token is rejected.
test('PUT /booking/:id rejects an invalid token', async ({ request }) => {
  const created = await createBooking(request);

  const response = await request.put(`/booking/${created.id}`, {
    headers: { Cookie: 'token=invalid-token' },
    data: { ...created.booking, firstname: 'InvalidToken' },
  });

  expect(response.status()).toBe(403);
});

// Confirms a PATCH with an invalid authentication token is rejected.
test('PATCH /booking/:id rejects an invalid token', async ({ request }) => {
  const created = await createBooking(request);

  const response = await request.patch(`/booking/${created.id}`, {
    headers: { Cookie: 'token=invalid-token' },
    data: { firstname: 'InvalidToken' },
  });

  expect(response.status()).toBe(403);
});

// Confirms a DELETE with an invalid authentication token is rejected.
test('DELETE /booking/:id rejects an invalid token', async ({ request }) => {
  const created = await createBooking(request);

  const response = await request.delete(`/booking/${created.id}`, {
    headers: { Cookie: 'token=invalid-token' },
  });

  expect(response.status()).toBe(403);
});

// Checks that replacing a nonexistent booking returns HTTP 404.
test('PUT /booking/:id returns 404 for an unknown booking', async ({ request }) => {
  test.fail(true, 'The demo API currently returns HTTP 405 instead of 404 for an unknown PUT booking.');

  const token = await getAuthToken(request);

  const response = await request.put('/booking/0', {
    headers: { Cookie: `token=${token}` },
    data: makeBooking(),
  });

  expect(response.status()).toBe(404);
  expect(await response.text()).toBe('Not Found');
});

// Confirms a multi-field PATCH preserves fields omitted from the request.
test('PATCH /booking/:id changes several fields without replacing omitted fields', async ({ request }) => {
  const created = await createBooking(request);
  const token = await getAuthToken(request);

  const response = await request.patch(`/booking/${created.id}`, {
    headers: { Cookie: `token=${token}` },
    data: { firstname: 'First', totalprice: 750 },
  });

  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({
    ...created.booking,
    firstname: 'First',
    totalprice: 750,
  });
});

// Confirms booking reads return JSON with the expected content type and data.
test('POST /booking and GET /booking/:id return JSON response contracts', async ({ request }) => {
  const created = await createBooking(request);
  const getResponse = await request.get(`/booking/${created.id}`);

  expect(getResponse.status()).toBe(200);
  expect(getResponse.headers()['content-type']).toContain('application/json');
  const responseBody: unknown = await getResponse.json();
  assertSchema(validateBooking, responseBody);
  expect(responseBody).toEqual(created.booking);
});

// Confirms a deleted booking cannot be deleted a second time.
test('DELETE /booking/:id returns 404 when deleting the same booking twice', async ({ request }) => {
  test.fail(true, 'The demo API currently responds with HTTP 405 for a second deletion.');

  const created = await createBooking(request);
  const token = await getAuthToken(request);
  const headers = { Cookie: `token=${token}` };

  const firstDelete = await request.delete(`/booking/${created.id}`, { headers });
  expect(firstDelete.status()).toBe(201);
  createdBookingIds.delete(created.id);

  const secondDelete = await request.delete(`/booking/${created.id}`, { headers });
  expect(secondDelete.status()).toBe(404);
});

// Confirms a deleted booking cannot be updated afterward.
test('PATCH /booking/:id returns 404 after the booking has been deleted', async ({ request }) => {
  test.fail(true, 'The demo API currently responds with HTTP 405 when updating a deleted booking.');

  const created = await createBooking(request);
  const token = await getAuthToken(request);
  const headers = { Cookie: `token=${token}` };

  const deleteResponse = await request.delete(`/booking/${created.id}`, { headers });
  expect(deleteResponse.status()).toBe(201);
  createdBookingIds.delete(created.id);

  const updateResponse = await request.patch(`/booking/${created.id}`, {
    headers,
    data: { firstname: 'UpdatedAfterDelete' },
  });
  expect(updateResponse.status()).toBe(404);
});
