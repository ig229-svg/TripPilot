/**
 * explore.js – destination search, filters and sorting (Advanced Feature 4).
 *
 * Filtering happens on the SERVER: every change sends a validated query to
 * GET /api/destinations?q=&region=&interest=&style=&maxDaily=&sort=
 * The current filters are also kept in the page URL so a filtered view can be bookmarked.
 */
import { api, el, icon, observeReveal, INTEREST_LABELS } from './app.js';
import { destinationCard, skeletonCard } from './cards.js';

const controls = document.getElementById('explore-controls');
const grid = document.getElementById('explore-grid');
const count = document.getElementById('results-count');

const STYLES = { budget: 'Budget', standard: 'Standard', luxury: 'Luxury' };
const REGIONS = ['United States', 'Latin America', 'Europe', 'Asia', 'Middle East'];
const SLIDER_MAX = 900; // the top slider position means "any price"

const DEFAULTS = { q: '', region: '', interest: '', style: 'standard', maxDaily: SLIDER_MAX, sort: '' };
const state = { ...DEFAULTS };

// Read initial filters from the URL (e.g. explore.html?region=Europe&interest=food).
const params = new URLSearchParams(location.search);
for (const key of Object.keys(DEFAULTS)) {
  if (params.has(key)) state[key] = key === 'maxDaily' ? Number(params.get(key)) || SLIDER_MAX : params.get(key);
}

/* ---------- Controls ---------- */

const search = el('input', { className: 'input', id: 'f-q', type: 'search', placeholder: 'Search by city, country or region', maxlength: 50, value: state.q, autocomplete: 'off' });
const region = el('select', { className: 'input', id: 'f-region' },
  el('option', { value: '' }, 'All regions'), REGIONS.map((r) => el('option', { value: r }, r)));
const interest = el('select', { className: 'input', id: 'f-interest' },
  el('option', { value: '' }, 'Any interest'), Object.entries(INTEREST_LABELS).map(([k, v]) => el('option', { value: k }, v)));
const sort = el('select', { className: 'input', id: 'f-sort' },
  el('option', { value: '' }, 'Featured'), el('option', { value: 'name' }, 'Name (A–Z)'), el('option', { value: 'cost' }, 'Lowest daily cost'));
const slider = el('input', { type: 'range', id: 'f-max', min: 50, max: SLIDER_MAX, step: 10, value: state.maxDaily, 'aria-describedby': 'f-max-out' });
const sliderOut = el('output', { id: 'f-max-out', for: 'f-max' });
const styleGroup = el('div', { className: 'duration-toggle', role: 'group', 'aria-label': 'Travel style for prices' },
  Object.entries(STYLES).map(([key, label]) => el('button', { type: 'button', 'data-style': key }, label)));
const resetBtn = el('button', { className: 'btn btn-outline btn-sm', type: 'button' }, icon('refresh'), 'Reset filters');

region.value = state.region;
interest.value = state.interest;
sort.value = state.sort;

function field(id, label, control) {
  return el('div', { className: 'field' }, el('label', { for: id }, label), control);
}

controls.replaceChildren(el('form', { className: 'card filters', role: 'search', 'aria-label': 'Search and filter destinations', onsubmit: (e) => e.preventDefault() },
  el('div', { className: 'filters-row' },
    el('div', { className: 'field' }, el('label', { for: 'f-q' }, 'Search'),
      el('div', { className: 'input-wrap' }, icon('search'), search)),
    field('f-region', 'Country / region', region),
    field('f-interest', 'Travel interest', interest),
    field('f-sort', 'Sort by', sort),
    el('div', { className: 'field' }, el('span', { className: 'field-label' }, 'Travel style'), styleGroup)),
  el('div', { className: 'filters-bottom' },
    el('div', { className: 'range-field' },
      el('div', { className: 'range-top' }, el('label', { for: 'f-max' }, 'Max. estimated cost per person / day'), sliderOut),
      slider),
    resetBtn)));

function syncControls() {
  styleGroup.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.style === state.style)));
  sliderOut.textContent = Number(slider.value) >= SLIDER_MAX ? 'Any price' : `$${slider.value}`;
}

/* ---------- Fetching ---------- */

let controller = null;
let debounceTimer = null;

function buildQuery() {
  const q = new URLSearchParams();
  if (state.q.trim()) q.set('q', state.q.trim());
  if (state.region) q.set('region', state.region);
  if (state.interest) q.set('interest', state.interest);
  q.set('style', state.style);
  if (state.maxDaily < SLIDER_MAX) q.set('maxDaily', String(state.maxDaily));
  if (state.sort) q.set('sort', state.sort);
  return q;
}

async function load() {
  const query = buildQuery();
  history.replaceState(null, '', query.toString() === 'style=standard' ? '/explore.html' : `/explore.html?${query}`);
  if (controller) controller.abort(); // cancel an older, slower request
  controller = new AbortController();
  const mine = controller;
  grid.setAttribute('aria-busy', 'true');
  try {
    const res = await fetch(`/api/destinations?${query}`, { signal: mine.signal });
    const data = await res.json();
    if (!res.ok) throw new Error((data.details || []).map((d) => d.message).join(' ') || data.message);
    render(data.destinations);
  } catch (err) {
    if (err.name === 'AbortError') return;
    count.replaceChildren('Search error');
    grid.replaceChildren(el('div', { className: 'alert alert-error', role: 'alert', style: 'grid-column:1/-1' },
      icon('alert'), el('p', {}, `The server rejected this search: ${err.message}`)));
  } finally {
    if (controller === mine) grid.removeAttribute('aria-busy');
  }
}

function render(list) {
  const active = [state.q.trim() && `“${state.q.trim()}”`, state.region, state.interest && INTEREST_LABELS[state.interest],
    state.maxDaily < SLIDER_MAX && `≤ $${state.maxDaily}/day`].filter(Boolean);
  count.replaceChildren(
    `${list.length} destination${list.length === 1 ? '' : 's'}${active.length ? ` · ${active.join(' · ')}` : ''}`,
    el('span', {}, `Estimated cost per person per day · ${STYLES[state.style]} style`));
  if (!list.length) {
    grid.replaceChildren(el('div', { className: 'empty-state', style: 'grid-column:1/-1' },
      el('div', { className: 'icon-circle' }, icon('search')),
      el('h3', {}, 'No destinations match'),
      el('p', {}, 'Try a different search, another region or interest, or raise the maximum daily cost.'),
      el('button', { className: 'btn btn-primary', type: 'button', onclick: reset }, icon('refresh'), 'Reset filters')));
    return;
  }
  grid.replaceChildren(...list.map((d) => destinationCard(d, state.style, { details: true })));
  observeReveal(grid);
}

function update(immediate = true) {
  syncControls();
  clearTimeout(debounceTimer);
  if (immediate) load();
  else debounceTimer = setTimeout(load, 250); // wait until the user stops typing
}

function reset() {
  Object.assign(state, DEFAULTS);
  search.value = '';
  region.value = '';
  interest.value = '';
  sort.value = '';
  slider.value = SLIDER_MAX;
  update();
}

/* ---------- Events ---------- */

search.addEventListener('input', () => { state.q = search.value; update(false); });
region.addEventListener('change', () => { state.region = region.value; update(); });
interest.addEventListener('change', () => { state.interest = interest.value; update(); });
sort.addEventListener('change', () => { state.sort = sort.value; update(); });
slider.addEventListener('input', () => { state.maxDaily = Number(slider.value); syncControls(); });
slider.addEventListener('change', () => { state.maxDaily = Number(slider.value); update(); });
styleGroup.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  state.style = b.dataset.style;
  update();
});
resetBtn.addEventListener('click', reset);

grid.replaceChildren(...Array.from({ length: 6 }, skeletonCard));
update();
