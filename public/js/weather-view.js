/**
 * weather-view.js – destination weather panel (Advanced Feature 3: external data).
 *
 * Calls GET /api/weather on OUR server, which calls Open-Meteo. Only real forecast days are shown:
 * trip dates beyond the 16-day forecast window are reported as "not available yet".
 * If the weather request fails, a message is shown and the itinerary keeps working.
 */
import { api, el, icon, formatDate } from './app.js';

function weatherCard(day, { compact = false } = {}) {
  return el('div', { className: `weather-card${compact ? ' compact' : ''}` },
    el('span', { className: 'w-date' }, formatDate(day.date, { weekday: 'short', month: 'short', day: 'numeric' })),
    icon(day.icon, 'w-icon'),
    el('span', { className: 'w-cond' }, day.condition),
    el('span', { className: 'w-temp' }, el('b', {}, day.high === null ? '–' : `${day.high}°F`), ' / ', day.low === null ? '–' : `${day.low}°F`),
    el('span', { className: 'w-rain' }, icon('droplet'), day.precipitationChance === null ? 'n/a' : `${day.precipitationChance}% chance of rain`));
}

function panel(...children) {
  return el('section', { className: 'card panel', 'aria-labelledby': 'weather-title', id: 'weather-panel' },
    el('div', { className: 'panel-head' },
      el('h3', { id: 'weather-title' }, icon('cloud-sun'), 'Weather forecast'),
      el('span', { className: 'estimate-note' }, icon('info'), 'Live data from Open-Meteo · °F')),
    ...children);
}

/** Adds a small forecast chip to each day card whose date has a forecast. */
function decorateDayCards(days) {
  const byDate = new Map(days.map((d) => [d.date, d]));
  document.querySelectorAll('.day-card[data-date]').forEach((card) => {
    const slot = card.querySelector('.day-weather');
    const f = byDate.get(card.dataset.date);
    if (!slot || !f) return;
    slot.replaceChildren(icon(f.icon), `${f.high}° / ${f.low}°`);
    slot.title = `${f.condition}, ${f.precipitationChance}% chance of rain`;
    slot.hidden = false;
  });
}

/**
 * Loads and renders the weather panel into `container` for the given plan.
 */
export async function loadWeather(container, plan) {
  const t = plan.trip;
  container.replaceChildren(panel(
    el('div', { className: 'weather-grid', 'aria-busy': 'true' },
      Array.from({ length: Math.min(t.days, 5) }, () => el('div', { className: 'skeleton', style: 'height:150px;border-radius:14px' })))));

  const url = `/api/weather?destination=${encodeURIComponent(t.destination.id)}&start=${t.startDate}&days=${t.days}`;
  try {
    const data = await api(url);
    const trip = data.trip;
    const kind = trip.status === 'full' ? 'alert-success' : 'alert-info';
    const parts = [el('div', { className: `alert ${kind}` }, icon(trip.status === 'full' ? 'check' : 'info'), el('p', {}, trip.message))];

    if (trip.days.length) {
      parts.push(el('div', { className: 'weather-grid' }, trip.days.map((d) => weatherCard(d))));
      decorateDayCards(trip.days);
    }
    if (trip.status === 'unavailable') {
      parts.push(
        el('h4', { className: 'weather-subhead' }, `Current outlook in ${data.destination.name} (not your travel dates)`),
        el('div', { className: 'weather-grid' }, data.forecast.slice(0, 7).map((d) => weatherCard(d, { compact: true }))));
    }
    container.replaceChildren(panel(...parts));
  } catch (err) {
    container.replaceChildren(panel(
      el('div', { className: 'alert alert-warning', role: 'status' }, icon('alert'),
        el('div', {},
          el('p', {}, el('strong', {}, 'Weather is temporarily unavailable. '), 'Your itinerary and budget are not affected.'),
          el('p', { className: 'text-muted', style: 'font-size:.85rem;margin-top:4px' },
            err.status ? err.message : 'The weather request could not be completed. Check your connection and try again.'))),
      el('button', { className: 'btn btn-outline btn-sm', type: 'button', style: 'margin-top:14px', onclick: () => loadWeather(container, plan) }, icon('refresh'), 'Try again')));
  }
}
