import { randomUUID } from 'node:crypto';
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

async function createBooking(request: APIRequestContext, booking = makeBooking()) {
  const response = await request.post('/booking', { data: booking });
  expect(response.status()).toBe(200);

  const result: { bookingid: number; booking: Booking } = await response.json();
  expect(result.bookingid).toEqual(expect.any(Number));
  expect(result.booking).toEqual(booking);

  return { id: result.bookingid, booking };
}

async function getAuthToken(request: APIRequestContext) {
  const response = await request.post('/auth', {
    data: { username: 'admin', password: 'password123' },
  });
  expect(response.status()).toBe(200);

  const result: { token: string } = await response.json();
  expect(result.token).toEqual(expect.any(String));

  return result.token;
}

test('GET /ping reports that the API is healthy', async ({ request }) => {
  const response = await request.get('/ping');

  expect(response.status()).toBe(201);
  expect(await response.text()).toBe('Created');
});

test('GET /booking returns a JSON list of booking IDs', async ({ request }) => {
  const created = await createBooking(request);
  const response = await request.get('/booking');

  expect(response.status()).toBe(200);
  const bookings: Array<{ bookingid: number }> = await response.json();
  expect(bookings).toContainEqual({ bookingid: created.id });
});

test('POST /booking creates a booking and returns its ID and data', async ({ request }) => {
  await createBooking(request);
});

test('POST /booking rejects a booking missing required fields', async ({ request }) => {
  test.fail(true, 'The demo API currently responds with HTTP 500 for this invalid payload.');

  const response = await request.post('/booking', {
    data: { firstname: 'Incomplete' },
  });

  expect(response.status()).toBe(400);
});

test('POST /booking rejects malformed booking dates', async ({ request }) => {
  test.fail(true, 'The demo API currently accepts malformed dates with HTTP 200.');

  const malformedBooking: Booking = {
    ...makeBooking(),
    bookingdates: {
      checkin: 'not-a-date',
      checkout: 'also-not-a-date',
    },
  };
  const response = await request.post('/booking', { data: malformedBooking });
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
      await request.delete(`/booking/${createdId}`, {
        headers: { Cookie: `token=${token}` },
      });

      const getResponse = await request.get(`/booking/${createdId}`);
      expect(getResponse.status()).toBe(404);
    }
  }
});

test('POST /auth reports invalid credentials in its JSON response', async ({ request }) => {
  const response = await request.post('/auth', {
    data: { username: 'admin', password: 'wrong-password' },
  });

  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ reason: 'Bad credentials' });
});

test('GET /booking/:id returns the created booking as JSON', async ({ request }) => {
  const created = await createBooking(request);

  const response = await request.get(`/booking/${created.id}`);

  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual(created.booking);
});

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

test('GET /booking excludes a booking on the check-in cutoff date', async ({ request }) => {
  const created = await createBooking(request);

  const response = await request.get('/booking', {
    params: { checkin: created.booking.bookingdates.checkin },
  });

  expect(response.status()).toBe(200);
  const results: Array<{ bookingid: number }> = await response.json();
  expect(results).not.toContainEqual({ bookingid: created.id });
});

test('GET /booking/:id returns 404 for an unknown booking', async ({ request }) => {
  const response = await request.get('/booking/0');

  expect(response.status()).toBe(404);
  expect(await response.text()).toBe('Not Found');
});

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

test('DELETE /booking/:id rejects deletion without authentication', async ({ request }) => {
  const created = await createBooking(request);

  const response = await request.delete(`/booking/${created.id}`);

  expect(response.status()).toBe(403);

  const getResponse = await request.get(`/booking/${created.id}`);
  expect(getResponse.status()).toBe(200);
  expect(await getResponse.json()).toEqual(created.booking);
});

test('DELETE /booking/:id removes an authenticated booking', async ({ request }) => {
  const created = await createBooking(request);
  const token = await getAuthToken(request);

  const deleteResponse = await request.delete(`/booking/${created.id}`, {
    headers: { Cookie: `token=${token}` },
  });

  expect(deleteResponse.status()).toBe(201);
  expect(await deleteResponse.text()).toBe('Created');

  const getResponse = await request.get(`/booking/${created.id}`);
  expect(getResponse.status()).toBe(404);
});
