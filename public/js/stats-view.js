/**
 * stats-view.js – "Trip statistics" panel (Advanced Feature 2).
 *
 * The totals (total, remaining, % used, average per day, per traveler) come from the server.
 * This module derives a few extra figures from the server's per-day and per-category numbers
 * (most/least expensive day, per-traveler amounts) and draws an interactive SVG bar chart.
 */
import { el, icon, money, svgEl, formatDate } from './app.js';
import { CATEGORY_META } from './budget-view.js';

// Daily (on-the-ground) categories: key in day.costs → key in CATEGORY_META.
const DAILY = [
  ['lodging', 'accommodation'],
  ['food', 'food'],
  ['activities', 'activities'],
  ['localTransport', 'localTransport'],
];

function statTile(iconName, label, value, sub) {
  return el('div', { className: 'summary-card' },
    el('span', { className: 'label' }, icon(iconName), label),
    el('span', { className: 'value', style: 'font-size:1.3rem' }, value),
    el('span', { className: 'sub' }, sub));
}

/** Stacked bar chart of estimated spending per day. */
function dailyChart(plan) {
  const days = plan.itinerary;
  const active = new Set(DAILY.map(([k]) => k));
  let selected = null; // index of the day shown in the tooltip
  const wrap = el('div', { className: 'bar-chart' });
  const tooltip = el('div', { className: 'chart-tooltip', role: 'status', 'aria-live': 'polite' }, 'Hover over or focus a bar to see that day’s breakdown.');

  const toggles = el('div', { className: 'chips', role: 'group', 'aria-label': 'Show categories in the chart' },
    DAILY.map(([key, meta]) => {
      const input = el('input', { type: 'checkbox', checked: true, value: key });
      input.addEventListener('change', () => {
        if (input.checked) active.add(key); else active.delete(key);
        draw();
      });
      return el('label', { className: 'choice chip' }, input,
        el('span', { className: 'choice-body' }, el('span', { className: 'swatch-dot', style: `background:${CATEGORY_META[meta].color}` }), CATEGORY_META[meta].label));
    }));

  function describe(day) {
    const parts = DAILY.filter(([k]) => active.has(k)).map(([k, meta]) => `${CATEGORY_META[meta].label} ${money(day.costs[k])}`);
    const shown = DAILY.filter(([k]) => active.has(k)).reduce((s, [k]) => s + day.costs[k], 0);
    return `Day ${day.day} (${formatDate(day.date, { weekday: 'short', month: 'short', day: 'numeric' })}): ${money(shown)} — ${parts.join(', ') || 'no categories selected'}`;
  }

  function draw() {
    // Narrower drawing on phones so labels stay readable after scaling.
    const W = window.innerWidth < 640 ? 400 : 720, H = 280, padL = 56, padB = 34, padT = 16, padR = 12;
    const totals = days.map((d) => DAILY.filter(([k]) => active.has(k)).reduce((s, [k]) => s + d.costs[k], 0));
    const max = Math.max(...totals, 1);
    const niceMax = Math.ceil(max / 100) * 100 || 100;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const slot = plotW / days.length;
    const barW = Math.min(46, slot * 0.62);

    const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Bar chart of estimated spending per day' });
    // Grid lines and y-axis labels.
    for (let i = 0; i <= 4; i++) {
      const value = (niceMax / 4) * i;
      const y = padT + plotH - (value / niceMax) * plotH;
      svg.append(svgEl('line', { x1: padL, x2: W - padR, y1: y, y2: y, class: 'grid-line' }));
      const label = svgEl('text', { x: padL - 8, y: y + 4, 'text-anchor': 'end', class: 'axis-label' });
      label.textContent = money(value);
      svg.append(label);
    }
    // Average line.
    const avg = totals.reduce((a, b) => a + b, 0) / totals.length;
    const avgY = padT + plotH - (avg / niceMax) * plotH;
    svg.append(svgEl('line', { x1: padL, x2: W - padR, y1: avgY, y2: avgY, class: 'avg-line' }));
    const avgLabel = svgEl('text', { x: W - padR, y: avgY - 6, 'text-anchor': 'end', class: 'avg-label' });
    avgLabel.textContent = `Average ${money(avg)}`;
    svg.append(avgLabel);

    days.forEach((day, i) => {
      const x = padL + slot * i + (slot - barW) / 2;
      let y = padT + plotH;
      const group = svgEl('g', { class: 'bar', tabindex: 0, role: 'img', 'aria-label': describe(day) });
      for (const [k, meta] of DAILY) {
        if (!active.has(k) || day.costs[k] <= 0) continue;
        const h = (day.costs[k] / niceMax) * plotH;
        y -= h;
        group.append(svgEl('rect', { x, y, width: barW, height: Math.max(h, 0.5), rx: 3, style: `fill:${CATEGORY_META[meta].color}` }));
      }
      // Invisible full-height hit area makes small bars easy to hover.
      group.append(svgEl('rect', { x: padL + slot * i, y: padT, width: slot, height: plotH, class: 'hit' }));
      if (selected === i) group.classList.add('active');
      const show = () => {
        selected = i;
        tooltip.textContent = describe(day);
        svg.querySelectorAll('.bar.active').forEach((b) => b.classList.remove('active'));
        group.classList.add('active');
      };
      group.addEventListener('mouseenter', show);
      group.addEventListener('focus', show);
      group.addEventListener('click', show);
      svg.append(group);

      if (days.length <= 16 || i % 2 === 0) {
        const t = svgEl('text', { x: x + barW / 2, y: H - 12, 'text-anchor': 'middle', class: 'axis-label' });
        t.textContent = `D${day.day}`;
        svg.append(t);
      }
    });
    wrap.replaceChildren(svg);
    if (selected !== null) tooltip.textContent = describe(days[selected]);
  }

  draw();
  return el('div', { className: 'chart-block' },
    el('div', { className: 'chart-head' }, el('h4', {}, 'Estimated spending per day'), toggles),
    wrap,
    tooltip,
    el('p', { className: 'estimate-note' }, icon('info'), 'Daily costs exclude the round trip to the destination and the 5% miscellaneous allowance.'));
}

function perTravelerTable(plan) {
  const b = plan.budget;
  const t = plan.trip;
  const rows = Object.entries(b.categories);
  return el('div', { className: 'table-wrap' },
    el('table', { className: 'data-table' },
      el('caption', {}, 'Expenses by category'),
      el('thead', {}, el('tr', {},
        el('th', { scope: 'col' }, 'Category'),
        el('th', { scope: 'col' }, 'Total'),
        el('th', { scope: 'col' }, 'Share'),
        el('th', { scope: 'col' }, 'Per traveler'),
        el('th', { scope: 'col' }, 'Per day'))),
      el('tbody', {}, rows.map(([key, amount]) => el('tr', {},
        el('th', { scope: 'row' }, el('span', { className: 'swatch-dot', style: `background:${CATEGORY_META[key].color}` }), CATEGORY_META[key].label),
        el('td', {}, money(amount)),
        el('td', {}, `${((amount / b.total) * 100).toFixed(1)}%`),
        el('td', {}, money(amount / t.travelers, { cents: true })),
        el('td', {}, money(amount / t.days, { cents: true }))))),
      el('tfoot', {}, el('tr', {},
        el('th', { scope: 'row' }, 'Total'),
        el('td', {}, money(b.total)),
        el('td', {}, '100%'),
        el('td', {}, money(b.perTraveler, { cents: true })),
        el('td', {}, money(b.averageDaily, { cents: true }))))));
}

export function renderStats(plan) {
  const days = plan.itinerary;
  const b = plan.budget;
  const t = plan.trip;
  const sorted = [...days].sort((a, z) => z.costs.total - a.costs.total);
  const priciest = sorted[0];
  const cheapest = sorted[sorted.length - 1];
  const onGround = b.total - b.categories.transportation;
  const activities = days.flatMap((d) => [d.morning, d.afternoon, d.evening]).filter((s) => s.type === 'activity');
  const freeCount = activities.filter((s) => s.cost === 0).length;

  return el('section', { className: 'card panel', 'aria-labelledby': 'stats-title' },
    el('div', { className: 'panel-head' },
      el('h3', { id: 'stats-title' }, icon('chart'), 'Trip statistics'),
      el('span', { className: 'estimate-note' }, icon('info'), 'Based on the server’s estimates')),
    el('div', { className: 'summary-cards stats-tiles' },
      statTile('wallet', 'Budget used', `${b.percentUsed.toFixed(1)}%`, b.remaining >= 0 ? `${money(b.remaining, { cents: true })} remaining` : `${money(-b.remaining, { cents: true })} over`),
      statTile('users', 'Per traveler per day', money(b.perTraveler / t.days, { cents: true }), `${money(b.perTraveler, { cents: true })} per traveler in total`),
      statTile('alert', 'Most expensive day', `Day ${priciest.day} · ${money(priciest.costs.total)}`, priciest.title),
      statTile('check', 'Least expensive day', `Day ${cheapest.day} · ${money(cheapest.costs.total)}`, cheapest.title),
      statTile('plane', 'Getting there vs. on the ground', `${((b.categories.transportation / b.total) * 100).toFixed(0)}% / ${((onGround / b.total) * 100).toFixed(0)}%`, `${money(b.categories.transportation)} travel · ${money(onGround)} at destination`),
      statTile('ticket', 'Planned activities', String(activities.length), `${freeCount} free · ${activities.length - freeCount} paid`)),
    dailyChart(plan),
    perTravelerTable(plan));
}
