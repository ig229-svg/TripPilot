/**
 * explore.js – destination discovery grid with a travel-style price toggle.
 */
import { api, el, icon, observeReveal } from './app.js';
import { destinationCard, skeletonCard } from './cards.js';

const controls = document.getElementById('explore-controls');
const grid = document.getElementById('explore-grid');
const count = document.getElementById('results-count');

const STYLES = { budget: 'Budget', standard: 'Standard', luxury: 'Luxury' };
let style = 'standard';
let destinations = [];

function render() {
  count.replaceChildren(
    `${destinations.length} destination${destinations.length === 1 ? '' : 's'}`,
    el('span', {}, `Estimated cost per person per day · ${STYLES[style]} style`));
  grid.replaceChildren(...destinations.map((d) => destinationCard(d, style, { details: true })));
  observeReveal(grid);
}

function styleToggle() {
  const group = el('div', { className: 'duration-toggle', role: 'group', 'aria-label': 'Show prices for travel style' },
    Object.entries(STYLES).map(([key, label]) => el('button', {
      type: 'button',
      'aria-pressed': String(key === style),
      onclick: (e) => {
        style = key;
        group.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
        render();
      },
    }, label)));
  return group;
}

controls.replaceChildren(
  el('div', { className: 'card filters' },
    el('div', { className: 'filters-bottom' },
      el('div', { className: 'form-section-head' },
        el('div', { className: 'icon-circle' }, icon('compass')),
        el('div', {}, el('h2', { style: 'font-size:1.15rem;margin:0' }, '16 curated destinations'),
          el('p', {}, 'Every destination has the activity and cost data TripPilot needs to plan it.'))),
      el('div', { className: 'field' }, el('span', { className: 'field-label' }, 'Show prices for'), styleToggle()))));

grid.replaceChildren(...Array.from({ length: 6 }, skeletonCard));

try {
  ({ destinations } = await api('/api/destinations'));
  render();
} catch (err) {
  grid.replaceChildren(el('div', { className: 'alert alert-error', role: 'alert', style: 'grid-column:1/-1' },
    el('p', {}, `We couldn't load destinations: ${err.message}`)));
}
