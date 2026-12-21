/**
 * export.js – CSV export of an itinerary and its budget (Advanced Feature 5).
 *
 * buildCsv() is a pure function (no DOM), so it is unit-tested in tests/csv.test.js.
 * The CSV contains sections (trip summary, itinerary, dining, daily costs, budget) separated by
 * blank lines and opens directly in Excel or Google Sheets. All values come from the server's plan,
 * so the file always matches what is shown on screen.
 */

const CATEGORY_LABELS = {
  transportation: 'Transportation to destination',
  accommodation: 'Accommodation',
  food: 'Food',
  activities: 'Activities',
  localTransport: 'Local transportation',
  misc: 'Miscellaneous (5%)',
};

/**
 * Escapes one CSV cell (RFC 4180): wraps in quotes when needed and doubles inner quotes.
 * Text starting with = + - @ is prefixed with ' so spreadsheet apps never run it as a formula
 * ("CSV injection"). Numbers are written as plain numbers.
 */
export function csvCell(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '';
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  if (/[",\r\n]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;
  return text;
}

const row = (...cells) => cells.map(csvCell).join(',');
const round2 = (n) => Math.round(n * 100) / 100;

/** Builds the CSV text for a plan. `name` is the saved trip name (optional). */
export function buildCsv(plan, name = '') {
  const t = plan.trip;
  const b = plan.budget;
  const lines = [];
  const add = (...cells) => lines.push(row(...cells));
  const blank = () => lines.push('');

  add('TripPilot - Trip itinerary and estimated budget');
  add('All amounts are estimates in U.S. dollars, not real-time booking prices.');
  blank();
  add('TRIP SUMMARY');
  if (name) add('Trip name', name);
  add('Destination', `${t.destination.name}, ${t.destination.country}`);
  add('Departure city', t.departureResolved || t.departureCity);
  add('Start date', t.startDate);
  add('End date', t.endDate);
  add('Days', t.days);
  add('Nights', t.nights);
  add('Travelers', t.travelers);
  add('Travel style', t.styleLabel);
  add('Accommodation', t.accommodationLabel);
  add('Interests', t.interestLabels.join('; '));
  add('Budget (USD)', t.budget);
  blank();

  add('ITINERARY');
  add('Day', 'Date', 'Time of day', 'Type', 'Plan', 'Description', 'Estimated cost for group (USD)', 'Cost note');
  for (const d of plan.itinerary) {
    for (const [key, label] of [['morning', 'Morning'], ['afternoon', 'Afternoon'], ['evening', 'Evening']]) {
      const s = d[key];
      add(d.day, d.date, label, s.type, s.title, s.description, s.cost, s.costNote);
    }
  }
  blank();

  add('DINING SUGGESTIONS');
  add('Day', 'Date', 'Meal', 'Suggestion', 'Cost per person (USD)', 'Cost for group (USD)');
  for (const d of plan.itinerary) {
    for (const m of d.dining) add(d.day, d.date, m.meal, m.name, m.costPerPerson, m.costPerPerson * t.travelers);
  }
  blank();

  add('DAILY COSTS (USD)');
  add('Day', 'Date', 'Title', 'Lodging', 'Food', 'Activities', 'Local transportation', 'Day total');
  const sum = (k) => plan.itinerary.reduce((acc, d) => acc + d.costs[k], 0);
  for (const d of plan.itinerary) {
    add(d.day, d.date, d.title, d.costs.lodging, d.costs.food, d.costs.activities, d.costs.localTransport, d.costs.total);
  }
  add('Total', '', '', sum('lodging'), sum('food'), sum('activities'), sum('localTransport'), sum('total'));
  blank();

  add('BUDGET BREAKDOWN');
  add('Category', 'Amount (USD)', 'Share of total (%)', 'Per traveler (USD)');
  for (const [key, amount] of Object.entries(b.categories)) {
    add(CATEGORY_LABELS[key] || key, amount, round2((amount / b.total) * 100), round2(amount / t.travelers));
  }
  add('Total estimated cost', b.total, 100, b.perTraveler);
  blank();
  add('Budget (USD)', b.budget);
  add('Remaining budget (USD)', b.remaining);
  add('Percent of budget used', b.percentUsed);
  add('Average cost per day (USD)', b.averageDaily);
  add('Cost per traveler (USD)', b.perTraveler);
  add('Transportation estimate', b.transportation.note);
  if (plan.warnings.length) {
    blank();
    add('NOTES AND WARNINGS');
    for (const w of plan.warnings) add(w.level, w.message);
  }
  blank();
  add('Generated', plan.generatedAt);
  add('Disclaimer', plan.disclaimer);
  return lines.join('\r\n') + '\r\n';
}

/** File name like "trippilot-rome-2027-03-10.csv". */
export function csvFileName(plan) {
  return `trippilot-${plan.trip.destination.id}-${plan.trip.startDate}.csv`;
}

/** Triggers a browser download of the CSV. A UTF-8 BOM makes Excel show accents (Cancún) correctly. */
export function downloadCsv(plan, name = '') {
  const blob = new Blob(['\uFEFF', buildCsv(plan, name)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = csvFileName(plan);
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
