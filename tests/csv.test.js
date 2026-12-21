// CSV export tests: the browser module public/js/export.js is a pure ES module, so Node can import it.
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { futureDate } = require('./helpers');
const { getDestination } = require('../lib/destinations');
const { buildPlan } = require('../lib/plan');

let csv;
test.before(async () => {
  csv = await import(pathToFileURL(path.join(__dirname, '..', 'public', 'js', 'export.js')).href);
});

const input = {
  departureCity: 'Newark', destination: 'cancun', startDate: futureDate(20), days: 4, budget: 2500,
  travelers: 3, accommodation: 'apartment', style: 'standard', interests: ['beaches', 'culture'],
};
const plan = buildPlan(input, getDestination('cancun'), { label: 'Newark, New Jersey, United States', lat: 40.7357, lon: -74.1724 });

/** Minimal RFC 4180 parser so the test reads the CSV the way a spreadsheet would. */
function parseCsv(text) {
  const rows = []; let rowCells = []; let cell = ''; let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false; else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { rowCells.push(cell); cell = ''; }
    else if (c === '\r') continue;
    else if (c === '\n') { rowCells.push(cell); rows.push(rowCells); rowCells = []; cell = ''; }
    else cell += c;
  }
  return rows;
}

function section(rows, title) {
  const start = rows.findIndex((r) => r[0] === title);
  const end = rows.findIndex((r, i) => i > start && r.length === 1 && r[0] === '');
  return rows.slice(start + 2, end); // skip the title and header rows
}

test('csvCell escapes commas, quotes, newlines and formula characters', () => {
  assert.strictEqual(csv.csvCell('Rome, Italy'), '"Rome, Italy"');
  assert.strictEqual(csv.csvCell('say "hi"'), '"say ""hi"""');
  assert.strictEqual(csv.csvCell('a\nb'), '"a\nb"');
  assert.strictEqual(csv.csvCell('=HYPERLINK("x")'), `"'=HYPERLINK(""x"")"`);
  assert.strictEqual(csv.csvCell('@SUM(A1)'), "'@SUM(A1)");
  assert.strictEqual(csv.csvCell(1234.5), '1234.5');
});

test('itinerary section has one row per time slot and matches the plan', () => {
  const rows = parseCsv(csv.buildCsv(plan, 'Family beach week'));
  const itin = section(rows, 'ITINERARY');
  assert.strictEqual(itin.length, plan.itinerary.length * 3);
  assert.strictEqual(itin[3][4], plan.itinerary[1].morning.title);
  assert.strictEqual(Number(itin[4][6]), plan.itinerary[1].afternoon.cost);
  assert.ok(rows.some((r) => r[0] === 'Trip name' && r[1] === 'Family beach week'));
});

test('daily cost and budget sections add up to the plan totals', () => {
  const rows = parseCsv(csv.buildCsv(plan));
  const daily = section(rows, 'DAILY COSTS (USD)');
  const totalRow = daily[daily.length - 1];
  assert.strictEqual(totalRow[0], 'Total');
  assert.strictEqual(Number(totalRow[4]), plan.budget.categories.food);
  assert.strictEqual(Number(totalRow[3]), plan.budget.categories.accommodation);

  const budget = section(rows, 'BUDGET BREAKDOWN');
  const categoryRows = budget.slice(0, 6);
  const sum = categoryRows.reduce((s, r) => s + Number(r[1]), 0);
  assert.strictEqual(sum, plan.budget.total);
  assert.strictEqual(Number(budget[6][1]), plan.budget.total);
});

test('dining group costs add up to the food category', () => {
  const rows = parseCsv(csv.buildCsv(plan));
  const dining = section(rows, 'DINING SUGGESTIONS');
  const groupFood = dining.reduce((s, r) => s + Number(r[5]), 0);
  assert.strictEqual(groupFood, plan.budget.categories.food);
});

test('file name uses destination and start date', () => {
  assert.strictEqual(csv.csvFileName(plan), `trippilot-cancun-${input.startDate}.csv`);
});
