// Shared helpers for the automated tests.
process.env.TRIPPILOT_OFFLINE = '1'; // never call external APIs during tests

const app = require('../server');

/** Starts the app on a random free port; returns { base, close }. */
function startServer() {
  return new Promise((resolve) => {
    const server = app.listen(0, () => {
      resolve({ base: `http://127.0.0.1:${server.address().port}`, close: () => server.close() });
    });
  });
}

/** A date N days from today in YYYY-MM-DD (keeps tests valid on any day). */
function futureDate(n = 30) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** A valid trip request; override any field. */
function validTrip(overrides = {}) {
  return {
    departureCity: 'Newark',
    destination: 'rome',
    startDate: futureDate(30),
    days: 5,
    budget: 5000,
    travelers: 2,
    accommodation: 'hotel',
    style: 'standard',
    interests: ['food', 'culture'],
    ...overrides,
  };
}

async function postPlan(base, body, headers = { 'Content-Type': 'application/json' }) {
  const res = await fetch(`${base}/api/plan`, {
    method: 'POST',
    headers,
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

module.exports = { startServer, futureDate, validTrip, postPlan };
