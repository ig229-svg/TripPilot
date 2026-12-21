/**
 * budget-view.js – the "Budget overview" panel: summary cards, a budget progress bar and a
 * donut chart drawn with plain SVG (no chart library). All numbers come from the server.
 */
import { el, icon, money, svgEl } from './app.js';

export const CATEGORY_META = {
  transportation: { label: 'Transportation to destination', icon: 'plane', color: 'var(--cat-transportation)' },
  accommodation: { label: 'Accommodation', icon: 'bed', color: 'var(--cat-accommodation)' },
  food: { label: 'Food', icon: 'utensils', color: 'var(--cat-food)' },
  activities: { label: 'Activities', icon: 'ticket', color: 'var(--cat-activities)' },
  localTransport: { label: 'Local transportation', icon: 'bus', color: 'var(--cat-localTransport)' },
  misc: { label: 'Miscellaneous', icon: 'receipt', color: 'var(--cat-misc)' },
};

function categoryNote(key, plan) {
  const t = plan.trip;
  const b = plan.budget;
  switch (key) {
    case 'transportation': {
      const tr = b.transportation;
      const mode = { flight: 'Round-trip airfare', ground: 'Round trip by car, bus or train', local: 'Short local trip' }[tr.mode];
      return `${mode} · ${money(tr.perTraveler)} × ${t.travelers}${tr.distanceMiles ? ` · ~${tr.distanceMiles.toLocaleString('en-US')} mi` : ''}`;
    }
    case 'accommodation':
      return t.nights > 0
        ? `${t.nights} night${t.nights === 1 ? '' : 's'} × ${t.lodging.units} ${t.lodging.unitName}${t.lodging.units === 1 ? '' : 's'} × ${money(t.lodging.ratePerUnit)}`
        : 'Day trip, no overnight stay';
    case 'food': return 'Breakfast, lunch and dinner suggestions';
    case 'activities': return 'Entry fees and tours in the itinerary';
    case 'localTransport': return 'Transit, taxis and transfers';
    case 'misc': return 'Tips, phone data, souvenirs, fees (5%)';
    default: return '';
  }
}

/** Donut chart: each category is a circle segment using stroke-dasharray. */
function donutChart(categories, total) {
  const r = 90;
  const circumference = 2 * Math.PI * r;
  const svg = svgEl('svg', { viewBox: '0 0 240 240', role: 'img', 'aria-label': 'Donut chart of estimated expenses by category' });
  svg.append(svgEl('circle', { cx: 120, cy: 120, r, stroke: '#eef2f7' }));

  let offset = 0;
  for (const [key, amount] of Object.entries(categories)) {
    if (amount <= 0) continue;
    const length = (amount / total) * circumference;
    const seg = svgEl('circle', {
      class: 'seg', cx: 120, cy: 120, r,
      style: `stroke:${CATEGORY_META[key].color}`,
      'stroke-dasharray': `0 ${circumference}`,
      'stroke-dashoffset': -offset,
    });
    const title = svgEl('title');
    title.textContent = `${CATEGORY_META[key].label}: ${money(amount)} (${((amount / total) * 100).toFixed(1)}%)`;
    seg.append(title);
    svg.append(seg);
    // Animate the segment growing in.
    requestAnimationFrame(() => requestAnimationFrame(() => seg.setAttribute('stroke-dasharray', `${Math.max(length - 1.5, 0)} ${circumference}`)));
    offset += length;
  }

  return el('div', { className: 'donut' },
    svg,
    el('div', { className: 'donut-center' }, el('span', {}, 'Estimated total'), el('strong', {}, money(total)), el('span', {}, 'all travelers')));
}

function summaryCard(label, iconName, value, sub, extraClass = '') {
  return el('div', { className: `summary-card ${extraClass}` },
    el('span', { className: 'label' }, icon(iconName), label),
    el('span', { className: 'value' }, value),
    el('span', { className: 'sub' }, sub));
}

export function renderBudget(plan) {
  const b = plan.budget;
  const t = plan.trip;
  const over = b.remaining < 0;
  const pct = b.percentUsed;

  const cards = el('div', { className: 'summary-cards' },
    summaryCard('Total estimated cost', 'wallet', money(b.total), `of your ${money(b.budget, { cents: true })} budget`, 'highlight'),
    summaryCard(over ? 'Over budget by' : 'Remaining budget', over ? 'alert' : 'check', money(Math.abs(b.remaining), { cents: true }), over ? 'Adjust your plan below' : 'Left for extras', over ? 'negative' : 'positive'),
    summaryCard('Average per day', 'calendar', money(b.averageDaily, { cents: true }), `${t.days} day${t.days === 1 ? '' : 's'}, whole group`),
    summaryCard('Cost per traveler', 'users', money(b.perTraveler, { cents: true }), `${t.travelers} traveler${t.travelers === 1 ? '' : 's'}`));

  const fill = el('div', { className: `progress-fill ${over ? 'over' : pct > 90 ? 'warn' : ''}` });
  requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.width = `${Math.min(pct, 100)}%`; }));
  const progress = el('div', { className: 'budget-progress' },
    el('div', { className: 'progress-labels' },
      el('span', {}, `${pct.toFixed(1)}% of budget used`),
      el('span', {}, `${money(b.total)} / ${money(b.budget, { cents: true })}`)),
    el('div', { className: 'progress-track', role: 'progressbar', 'aria-label': 'Budget used', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.min(Math.round(pct), 100), 'aria-valuetext': `${pct.toFixed(1)} percent of budget used` }, fill));

  const legend = el('div', { className: 'legend', role: 'table', 'aria-label': 'Estimated expenses by category' },
    Object.entries(b.categories).map(([key, amount]) => el('div', { className: 'legend-row', role: 'row' },
      el('span', { className: 'swatch', style: `background:${CATEGORY_META[key].color}`, role: 'cell' }),
      el('span', { className: 'name', role: 'cell' }, CATEGORY_META[key].label, el('small', {}, categoryNote(key, plan))),
      el('span', { className: 'pct', role: 'cell' }, `${((amount / b.total) * 100).toFixed(1)}%`),
      el('span', { className: 'amt', role: 'cell' }, money(amount)))),
    el('div', { className: 'legend-row total', role: 'row' },
      el('span', { role: 'cell' }),
      el('span', { className: 'name', role: 'cell' }, 'Total estimated cost'),
      el('span', { className: 'pct', role: 'cell' }, '100%'),
      el('span', { className: 'amt', role: 'cell' }, money(b.total))));

  return el('section', { className: 'card panel', 'aria-labelledby': 'budget-title' },
    el('div', { className: 'panel-head' },
      el('h3', { id: 'budget-title' }, icon('chart'), 'Budget overview'),
      el('span', { className: 'estimate-note' }, icon('info'), 'All amounts are estimates in USD')),
    cards,
    progress,
    el('div', { className: 'budget-breakdown' }, donutChart(b.categories, b.total), legend));
}
