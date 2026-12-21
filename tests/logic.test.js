// Unit tests for the itinerary generator and budget math (no server needed).
const test = require('node:test');
const assert = require('node:assert');
const { futureDate } = require('./helpers');
const { getDestination, allDestinations } = require('../lib/destinations');
const { buildPlan } = require('../lib/plan');
const { lodgingPerNight, MISC_RATE } = require('../lib/budget');
const { estimateTransport, distanceMiles } = require('../lib/transport');

const baseInput = {
  departureCity: 'Newark',
  destination: 'paris',
  startDate: futureDate(40),
  days: 6,
  budget: 6000,
  travelers: 2,
  accommodation: 'hotel',
  style: 'standard',
  interests: ['culture', 'food'],
};
const NEWARK = { label: 'Newark, New Jersey, United States', lat: 40.7357, lon: -74.1724 };
const plan = (overrides = {}, origin = NEWARK) => {
  const input = { ...baseInput, ...overrides };
  return buildPlan(input, getDestination(input.destination), origin);
};

test('dataset has 16 destinations with complete data', () => {
  assert.strictEqual(allDestinations.length, 16);
  for (const d of allDestinations) {
    assert.ok(d.activities.length >= 10, `${d.id} needs activities`);
    for (const level of ['budget', 'standard', 'luxury']) {
      assert.ok(d.dining.some((m) => m.level === level), `${d.id} needs ${level} dining`);
    }
  }
});

test('budget categories add up exactly to the total', () => {
  const { budget } = plan();
  const sum = Object.values(budget.categories).reduce((a, b) => a + b, 0);
  assert.strictEqual(sum, budget.total);
  assert.strictEqual(budget.remaining, baseInput.budget - budget.total);
});

test('daily costs add up to the category totals', () => {
  const p = plan();
  const sum = (k) => p.itinerary.reduce((t, d) => t + d.costs[k], 0);
  assert.strictEqual(sum('lodging'), p.budget.categories.accommodation);
  assert.strictEqual(sum('food'), p.budget.categories.food);
  assert.strictEqual(sum('activities'), p.budget.categories.activities);
  assert.strictEqual(sum('localTransport'), p.budget.categories.localTransport);
  const onGround = sum('lodging') + sum('food') + sum('activities') + sum('localTransport');
  assert.strictEqual(p.budget.categories.misc, Math.round(onGround * MISC_RATE));
});

test('derived statistics are correct', () => {
  const { budget } = plan();
  assert.strictEqual(budget.averageDaily, Math.round((budget.total / 6) * 100) / 100);
  assert.strictEqual(budget.perTraveler, Math.round((budget.total / 2) * 100) / 100);
  assert.strictEqual(budget.percentUsed, Math.round((budget.total / 6000) * 10000) / 100);
});

test('lodging: nights = days - 1, rooms = ceil(travelers / 2)', () => {
  const p = plan({ travelers: 3 });
  const night = lodgingPerNight(getDestination('paris'), 'hotel', 'standard', 3);
  assert.strictEqual(night.units, 2);
  assert.strictEqual(p.budget.categories.accommodation, night.total * 5);
  assert.strictEqual(p.itinerary[5].costs.lodging, 0);
});

test('itinerary has one entry per day with morning, afternoon and evening', () => {
  const p = plan({ days: 7 });
  assert.strictEqual(p.itinerary.length, 7);
  p.itinerary.forEach((d, i) => {
    assert.strictEqual(d.day, i + 1);
    assert.ok(d.morning && d.afternoon && d.evening);
  });
  assert.strictEqual(p.itinerary[0].morning.type, 'travel'); // arrival
  assert.strictEqual(p.itinerary[6].afternoon.type, 'travel'); // departure
});

test('same input gives the same plan; different interests give a different plan', () => {
  const titles = (p) => p.itinerary.map((d) => [d.morning.title, d.afternoon.title, d.evening.title].join('/')).join('|');
  assert.strictEqual(titles(plan()), titles(plan()));
  assert.notStrictEqual(titles(plan()), titles(plan({ interests: ['nightlife', 'shopping', 'adventure'] })));
});

test('activities are not repeated within a trip', () => {
  const p = plan({ days: 10 });
  const names = p.itinerary.flatMap((d) => [d.morning, d.afternoon, d.evening]).filter((s) => s.type === 'activity').map((s) => s.title);
  assert.strictEqual(new Set(names).size, names.length);
});

test('luxury costs more than standard, standard more than budget', () => {
  const totals = ['budget', 'standard', 'luxury'].map((style) => plan({ style }).budget.total);
  assert.ok(totals[0] < totals[1] && totals[1] < totals[2], JSON.stringify(totals));
});

test('insufficient budget produces a warning and suggestions', () => {
  const p = plan({ budget: 500 });
  assert.ok(p.budget.overBudget);
  assert.ok(p.budget.remaining < 0);
  assert.ok(p.warnings.some((w) => w.level === 'error'));
  assert.ok(p.suggestions.length >= 2);
  assert.ok(p.suggestions.every((s) => s.savings >= 0));
});

test('unknown departure city falls back to a typical fare with a notice', () => {
  const p = plan({}, null);
  assert.strictEqual(p.budget.transportation.basis, 'fallback');
  assert.ok(p.warnings.some((w) => /could not be located/.test(w.message)));
});

test('transport estimate depends on distance', () => {
  const dest = getDestination('new-york');
  const near = estimateTransport({ lat: 40.73, lon: -74.17 }, dest, 'standard'); // Newark
  const mid = estimateTransport({ lat: 39.95, lon: -75.16 }, dest, 'standard'); // Philadelphia
  const far = estimateTransport({ lat: 34.05, lon: -118.24 }, dest, 'standard'); // Los Angeles
  assert.strictEqual(near.mode, 'local');
  assert.strictEqual(mid.mode, 'ground');
  assert.strictEqual(far.mode, 'flight');
  assert.ok(far.perTraveler > mid.perTraveler);
});

test('haversine distance is reasonable (New York → London ≈ 3,460 mi)', () => {
  const d = distanceMiles(40.7128, -74.006, 51.5072, -0.1276);
  assert.ok(Math.abs(d - 3460) < 30, String(d));
});
