const test = require('node:test');
const assert = require('node:assert');
const { tripCoverage } = require('../lib/weather');

const today = new Date();
function dateAtOffset(offset) {
  const date = new Date(today);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

const forecastDays = Array.from({ length: 16 }, (_, i) => ({ date: dateAtOffset(i) }));

test('one day on the first forecast date has full coverage', () => {
  const trip = tripCoverage(forecastDays, forecastDays[0].date, 1);
  assert.strictEqual(trip.status, 'full');
  assert.deepStrictEqual(trip.days, [forecastDays[0]]);
});

test('a trip ending exactly on the last forecast date has full coverage', () => {
  const trip = tripCoverage(forecastDays, forecastDays[13].date, 3);
  assert.strictEqual(trip.status, 'full');
  assert.deepStrictEqual(trip.days, forecastDays.slice(13));
});

test('a three-day trip starting on the last forecast date covers only one day', () => {
  const trip = tripCoverage(forecastDays, forecastDays[15].date, 3);
  assert.strictEqual(trip.status, 'partial');
  assert.strictEqual(trip.coveredDays, 1);
  assert.deepStrictEqual(trip.days, [forecastDays[15]]);
});

test('a trip starting the day after the forecast ends has no coverage', () => {
  const trip = tripCoverage(forecastDays, dateAtOffset(16), 1);
  assert.strictEqual(trip.status, 'unavailable');
  assert.deepStrictEqual(trip.days, []);
});
