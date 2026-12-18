import { expect, test } from '@playwright/test';

test('creates a booking and retrieves the same booking by ID', async ({ request }) => {
  const booking = {
    firstname: 'Ada',
    lastname: 'Lovelace',
    totalprice: 350,
    depositpaid: true,
    bookingdates: {
      checkin: '2027-01-05',
      checkout: '2027-01-10',
    },
    additionalneeds: 'Breakfast',
  };

  const createResponse = await request.post('/booking', { data: booking });
  expect(createResponse.status()).toBe(200);

  const created = await createResponse.json();
  expect(created.bookingid).toEqual(expect.any(Number));
  expect(created.booking).toEqual(booking);

  const getResponse = await request.get(`/booking/${created.bookingid}`);
  expect(getResponse.status()).toBe(200);
  expect(await getResponse.json()).toEqual(booking);
});
