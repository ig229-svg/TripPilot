// Weather route tests. Open-Meteo is replaced by a fake fetch, so no real network calls are made.
const test = require('node:test');
const assert = require('node:assert');
const { startServer, futureDate } = require('./helpers');
const weather = require('../lib/weather');

const realFetch = weather.deps.fetch;
let srv;
test.before(async () => { srv = await startServer(); });
test.after(() => { weather.deps.fetch = realFetch; srv.close(); });
test.beforeEach(() => weather.cache.clear());

/** Fake Open-Meteo response: 16 days starting today. */
function fakeForecast() {
  const time = Array.from({ length: 16 }, (_, i) => futureDate(i));
  return {
    timezone: 'Europe/Rome',
    daily: {
      time,
      weather_code: time.map((_, i) => [0, 2, 3, 61, 95][i % 5]),
      temperature_2m_max: time.map(() => 60.4),
      temperature_2m_min: time.map(() => 45.6),
      precipitation_probability_max: time.map(() => 30),
    },
  };
}
const ok = () => async () => ({ ok: true, status: 200, json: async () => fakeForecast() });
const get = async (q) => {
  const res = await fetch(`${srv.base}/api/weather?${q}`);
  return { status: res.status, body: await res.json() };
};

test('returns 16 forecast days in °F with conditions', async () => {
  weather.deps.fetch = ok();
  const { status, body } = await get('destination=rome');
  assert.strictEqual(status, 200);
  assert.strictEqual(body.forecast.length, 16);
  assert.strictEqual(body.forecast[0].high, 60);
  assert.strictEqual(body.forecast[0].condition, 'Clear sky');
  assert.strictEqual(body.forecast[4].condition, 'Thunderstorm');
  assert.strictEqual(body.units.temperature, '°F');
});

test('trip fully inside the forecast window', async () => {
  weather.deps.fetch = ok();
  const { body } = await get(`destination=rome&start=${futureDate(2)}&days=5`);
  assert.strictEqual(body.trip.status, 'full');
  assert.strictEqual(body.trip.coveredDays, 5);
});

test('trip partly outside the window reports partial coverage', async () => {
  weather.deps.fetch = ok();
  const { body } = await get(`destination=rome&start=${futureDate(13)}&days=6`);
  assert.strictEqual(body.trip.status, 'partial');
  assert.strictEqual(body.trip.coveredDays, 3);
});

test('trip beyond the window gets no invented forecast', async () => {
  weather.deps.fetch = ok();
  const { body } = await get(`destination=rome&start=${futureDate(60)}&days=5`);
  assert.strictEqual(body.trip.status, 'unavailable');
  assert.strictEqual(body.trip.days.length, 0);
  assert.match(body.trip.message, /not available yet/);
});

test('Open-Meteo failure returns 503 JSON, and /api/plan still works', async () => {
  weather.deps.fetch = async () => { throw new TypeError('fetch failed'); };
  const { status, body } = await get('destination=rome');
  assert.strictEqual(status, 503);
  assert.strictEqual(body.error, 'Weather unavailable');

  const plan = await fetch(`${srv.base}/api/plan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ departureCity: 'Newark', destination: 'rome', startDate: futureDate(5), days: 3, budget: 3000, travelers: 1, accommodation: 'hotel', style: 'budget', interests: ['food'] }),
  });
  assert.strictEqual(plan.status, 200);
});

test('Open-Meteo HTTP error returns 503', async () => {
  weather.deps.fetch = async () => ({ ok: false, status: 500, json: async () => ({}) });
  const { status } = await get('destination=paris');
  assert.strictEqual(status, 503);
});

test('invalid weather queries return 400', async () => {
  weather.deps.fetch = ok();
  assert.strictEqual((await get('')).status, 400);
  assert.strictEqual((await get('destination=atlantis')).status, 400);
  assert.strictEqual((await get('destination=rome&start=2027-02-30')).status, 400);
  assert.strictEqual((await get(`destination=rome&start=${futureDate(1)}&days=99`)).status, 400);
  assert.strictEqual((await get('destination=rome&hack=1')).status, 400);
});
