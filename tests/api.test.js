// API tests: valid requests and server-side rejection of invalid input.
const test = require('node:test');
const assert = require('node:assert');
const { startServer, futureDate, validTrip, postPlan } = require('./helpers');

let srv;
test.before(async () => { srv = await startServer(); });
test.after(() => srv.close());

/** Asserts a 400 response that mentions the given field. */
async function expectRejected(body, field) {
  const { status, body: json } = await postPlan(srv.base, body);
  assert.strictEqual(status, 400, `expected 400 for ${field}, got ${status}`);
  assert.strictEqual(json.error, 'Validation failed');
  assert.ok(json.details.some((d) => d.field === field), `expected an error for ${field}: ${JSON.stringify(json.details)}`);
}

test('valid trip returns itinerary and budget', async () => {
  const { status, body } = await postPlan(srv.base, validTrip());
  assert.strictEqual(status, 200);
  assert.strictEqual(body.itinerary.length, 5);
  assert.strictEqual(body.trip.destination.name, 'Rome');
  assert.ok(body.budget.total > 0);
  assert.match(body.disclaimer, /estimates/);
});

test('return date can replace days', async () => {
  const { status, body } = await postPlan(srv.base, validTrip({ days: undefined, startDate: futureDate(10), endDate: futureDate(13) }));
  assert.strictEqual(status, 200);
  assert.strictEqual(body.trip.days, 4);
});

test('empty body {} is rejected with every required field', async () => {
  const { status, body } = await postPlan(srv.base, {});
  assert.strictEqual(status, 400);
  const fields = body.details.map((d) => d.field);
  for (const f of ['departureCity', 'destination', 'startDate', 'days', 'budget', 'travelers', 'accommodation', 'style', 'interests']) {
    assert.ok(fields.includes(f), `missing error for ${f}`);
  }
});

test('empty strings are rejected', () => expectRejected(validTrip({ departureCity: '   ' }), 'departureCity'));
test('missing destination is rejected', () => expectRejected(validTrip({ destination: undefined }), 'destination'));
test('unsupported destination is rejected', () => expectRejected(validTrip({ destination: 'atlantis' }), 'destination'));
test('negative budget is rejected', () => expectRejected(validTrip({ budget: -100 }), 'budget'));
test('zero budget is rejected', () => expectRejected(validTrip({ budget: 0 }), 'budget'));
test('budget as string is rejected (invalid type)', () => expectRejected(validTrip({ budget: '5000' }), 'budget'));
test('budget above the limit is rejected', () => expectRejected(validTrip({ budget: 5e9 }), 'budget'));
test('travelers as a string is rejected', () => expectRejected(validTrip({ travelers: '2' }), 'travelers'));
test('zero travelers is rejected', () => expectRejected(validTrip({ travelers: 0 }), 'travelers'));
test('negative travelers is rejected', () => expectRejected(validTrip({ travelers: -2 }), 'travelers'));
test('fractional travelers is rejected', () => expectRejected(validTrip({ travelers: 2.5 }), 'travelers'));
test('too many travelers is rejected', () => expectRejected(validTrip({ travelers: 99 }), 'travelers'));
test('zero-day trip is rejected', () => expectRejected(validTrip({ days: 0 }), 'days'));
test('trip over 30 days is rejected', () => expectRejected(validTrip({ days: 31 }), 'days'));
test('start date over 730 days ahead is rejected', () => expectRejected(validTrip({ startDate: futureDate(731) }), 'startDate'));
test('past start date is rejected', () => expectRejected(validTrip({ startDate: '2020-01-01' }), 'startDate'));
test('impossible date is rejected', () => expectRejected(validTrip({ startDate: '2027-02-30' }), 'startDate'));
test('badly formatted date is rejected', () => expectRejected(validTrip({ startDate: '03/10/2027' }), 'startDate'));
test('three days conflicts with a ten-day date range', () =>
  expectRejected(validTrip({ days: 3, startDate: futureDate(10), endDate: futureDate(19) }), 'endDate'));
test('return date before start date is rejected', () => expectRejected(validTrip({ days: undefined, startDate: futureDate(20), endDate: futureDate(10) }), 'endDate'));
test('numeric interest is rejected', () => expectRejected(validTrip({ interests: [5] }), 'interests'));
test('invalid interest is rejected', () => expectRejected(validTrip({ interests: ['hacking'] }), 'interests'));
test('empty interests list is rejected', () => expectRejected(validTrip({ interests: [] }), 'interests'));
test('interests as a string is rejected', () => expectRejected(validTrip({ interests: 'food' }), 'interests'));
test('invalid accommodation is rejected', () => expectRejected(validTrip({ accommodation: 'castle' }), 'accommodation'));
test('invalid travel style is rejected', () => expectRejected(validTrip({ style: 'cheap' }), 'style'));
test('overly long city name is rejected', () => expectRejected(validTrip({ departureCity: 'A'.repeat(61) }), 'departureCity'));
test('HTML/script in city name is rejected', () => expectRejected(validTrip({ departureCity: '<script>alert(1)</script>' }), 'departureCity'));
test('unknown extra field is rejected', () => expectRejected(validTrip({ isAdmin: true }), 'body'));

test('malformed JSON returns 400', async () => {
  const { status, body } = await postPlan(srv.base, '{"budget": 100,');
  assert.strictEqual(status, 400);
  assert.strictEqual(body.error, 'Malformed JSON');
});

test('JSON array body returns 400', async () => {
  const { status } = await postPlan(srv.base, '[1,2,3]');
  assert.strictEqual(status, 400);
});

test('oversized request body returns 413', async () => {
  const { status, body } = await postPlan(srv.base, validTrip({ departureCity: 'x'.repeat(20000) }));
  assert.strictEqual(status, 413);
  assert.strictEqual(body.error, 'Payload too large');
});

test('non-JSON content type returns 415', async () => {
  const { status } = await postPlan(srv.base, 'hello', { 'Content-Type': 'text/plain' });
  assert.strictEqual(status, 415);
});

test('GET /api/destinations returns all 16 destinations', async () => {
  const res = await fetch(`${srv.base}/api/destinations`);
  const body = await res.json();
  assert.strictEqual(res.status, 200);
  assert.strictEqual(body.count, 16);
});

test('destination search and filters work', async () => {
  let body = await (await fetch(`${srv.base}/api/destinations?q=peru`)).json();
  assert.deepStrictEqual(body.destinations.map((d) => d.id).sort(), ['cusco', 'lima']);
  body = await (await fetch(`${srv.base}/api/destinations?region=Europe`)).json();
  assert.strictEqual(body.count, 4);
  body = await (await fetch(`${srv.base}/api/destinations?interest=beaches&style=budget&maxDaily=140&sort=cost`)).json();
  assert.ok(body.destinations.every((d) => d.interests.includes('beaches') && d.dailyCost.budget <= 140));
  const costs = body.destinations.map((d) => d.dailyCost.budget);
  assert.deepStrictEqual(costs, [...costs].sort((a, b) => a - b));
});

test('invalid destination filters return 400', async () => {
  const res = await fetch(`${srv.base}/api/destinations?region=Mars&maxDaily=abc`);
  const body = await res.json();
  assert.strictEqual(res.status, 400);
  assert.deepStrictEqual(body.details.map((d) => d.field).sort(), ['maxDaily', 'region']);
});

test('GET /api/destinations/:id returns 404 for unknown id', async () => {
  const res = await fetch(`${srv.base}/api/destinations/atlantis`);
  assert.strictEqual(res.status, 404);
});
