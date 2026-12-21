/**
 * planner.js – the trip planner form and the results view.
 *
 * Request flow when the user clicks "Generate itinerary":
 *   1. readForm() collects the values (numbers are sent as numbers).
 *   2. Basic browser checks run (required fields, ranges) for a friendly experience.
 *   3. api('/api/plan', { method: 'POST', body }) sends JSON to the Express server.
 *   4. The SERVER validates everything again and calculates the itinerary and budget.
 *   5. renderPlan() draws the response; showErrors() displays any 400/413 error details.
 */
import { api, ApiError, el, icon, money, formatDate, todayISO, addDaysISO, toast, INTEREST_ICONS, INTEREST_LABELS } from './app.js';
import { renderBudget } from './budget-view.js';
import { renderStats } from './stats-view.js';
import { downloadCsv } from './export.js';
import { loadWeather } from './weather-view.js';
import { saveTrip, updateTrip, getTrip, StorageError } from './storage.js';

const form = document.getElementById('planner-form');
const destSelect = document.getElementById('destination');
const preview = document.getElementById('dest-preview');
const chips = document.getElementById('interest-chips');
const errorsBox = document.getElementById('form-errors');
const submitBtn = document.getElementById('submit-btn');
const resultsEl = document.getElementById('results');
const loadingEl = document.getElementById('results-loading');
const daysField = document.getElementById('days-field');
const endField = document.getElementById('end-field');

let destinations = [];
let durationMode = 'days';
let currentPlan = null;
let editingTripId = null; // id of the saved trip being viewed/edited, if any

/* ---------- Form setup ---------- */

function buildInterestChips() {
  chips.replaceChildren(...Object.keys(INTEREST_LABELS).map((key) =>
    el('label', { className: 'choice chip' },
      el('input', { type: 'checkbox', name: 'interests', value: key }),
      el('span', { className: 'choice-body' }, icon(INTEREST_ICONS[key]), INTEREST_LABELS[key]))));
}

function setDurationMode(mode) {
  durationMode = mode;
  document.querySelectorAll('.duration-toggle button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
  daysField.hidden = mode !== 'days';
  endField.hidden = mode !== 'end';
  form.days.required = mode === 'days';
  form.endDate.required = mode === 'end';
  if (mode === 'end' && !form.endDate.value && form.startDate.value && form.days.value) {
    form.endDate.value = addDaysISO(form.startDate.value, Number(form.days.value) - 1);
  }
}

function updatePreview() {
  const d = destinations.find((x) => x.id === destSelect.value);
  preview.hidden = !d;
  if (!d) return;
  const style = form.querySelector('input[name="style"]:checked')?.value || 'standard';
  preview.replaceChildren(
    el('img', { src: d.image.replace('w=1200', 'w=200'), alt: '' }),
    el('div', {},
      el('strong', {}, `${d.name}, ${d.country}`),
      el('span', {}, `Popular: ${d.attractions.slice(0, 3).join(' · ')}`),
      el('br'),
      el('span', {}, `Estimated ${money(d.dailyCost[style])} per person per day (${style})`)));
}

function setRadio(name, value) {
  const input = form.querySelector(`input[name="${name}"][value="${CSS.escape(value)}"]`);
  if (input) input.checked = true;
}

/** Fills the form from defaults, then from URL parameters (e.g. ?destination=rome&days=4). */
function applyDefaults() {
  const params = new URLSearchParams(location.search);
  form.departureCity.value = params.get('from') || '';
  form.startDate.min = todayISO();
  form.startDate.value = params.get('start') || addDaysISO(todayISO(), 30);
  form.days.value = params.get('days') || 5;
  form.travelers.value = params.get('travelers') || 2;
  form.budget.value = params.get('budget') || 3000;
  setRadio('accommodation', params.get('accommodation') || 'hotel');
  setRadio('style', params.get('style') || 'standard');
  const interests = (params.get('interests') || 'sightseeing,food').split(',');
  form.querySelectorAll('input[name="interests"]').forEach((i) => { i.checked = interests.includes(i.value); });
  if (params.get('destination')) destSelect.value = params.get('destination');
}

/** Puts an existing request back into the form (used by suggestions and saved trips). */
export function fillForm(req) {
  form.departureCity.value = req.departureCity ?? '';
  destSelect.value = req.destination ?? '';
  form.startDate.value = req.startDate ?? '';
  if (req.endDate && req.days === undefined) {
    form.endDate.value = req.endDate;
    setDurationMode('end');
  } else {
    form.days.value = req.days ?? '';
    setDurationMode('days');
  }
  form.travelers.value = req.travelers ?? '';
  form.budget.value = req.budget ?? '';
  if (req.accommodation) setRadio('accommodation', req.accommodation);
  if (req.style) setRadio('style', req.style);
  form.querySelectorAll('input[name="interests"]').forEach((i) => { i.checked = (req.interests || []).includes(i.value); });
  updatePreview();
}

/* ---------- Reading and checking the form ---------- */

/** Converts an input's value to a number, or null when empty (the server decides if that is OK). */
const numberOrNull = (input) => (input.value.trim() === '' ? null : Number(input.value));

function readForm() {
  const body = {
    departureCity: form.departureCity.value,
    destination: destSelect.value,
    startDate: form.startDate.value,
    travelers: numberOrNull(form.travelers),
    budget: numberOrNull(form.budget),
    accommodation: form.querySelector('input[name="accommodation"]:checked')?.value ?? '',
    style: form.querySelector('input[name="style"]:checked')?.value ?? '',
    interests: [...form.querySelectorAll('input[name="interests"]:checked')].map((i) => i.value),
  };
  if (durationMode === 'days') body.days = numberOrNull(form.days);
  else body.endDate = form.endDate.value;
  return body;
}

function clearErrors() {
  errorsBox.hidden = true;
  errorsBox.replaceChildren();
  form.querySelectorAll('[aria-invalid="true"]').forEach((n) => n.removeAttribute('aria-invalid'));
  form.querySelectorAll('.field-error').forEach((n) => { n.textContent = ''; });
}

function setFieldError(field, message) {
  const target = document.getElementById(`${field}-error`);
  if (target) target.textContent = message;
  const input = form.elements[field];
  if (input && input.setAttribute) input.setAttribute('aria-invalid', 'true');
}

/** Shows an error summary at the top of the form plus messages under each field. */
function showErrors(title, details) {
  errorsBox.replaceChildren(
    el('div', { className: 'alert alert-error', role: 'alert' },
      icon('alert'),
      el('div', {},
        el('p', {}, el('strong', {}, title)),
        details.length ? el('ul', {}, details.map((d) => el('li', {}, d.message))) : null)));
  errorsBox.hidden = false;
  details.forEach((d) => setFieldError(d.field, d.message));
  // Jump (not smooth-scroll) so the message is visible immediately, then move keyboard focus to it.
  errorsBox.scrollIntoView({ behavior: 'instant', block: 'center' });
  errorsBox.focus({ preventScroll: true });
}

/** Friendly browser-side checks. The server repeats all of these (and more). */
function clientCheck(body) {
  const problems = [];
  for (const input of form.querySelectorAll('input:not([type=radio]):not([type=checkbox]), select')) {
    if (input.closest('[hidden]')) continue;
    if (!input.checkValidity()) {
      const label = form.querySelector(`label[for="${input.id}"]`)?.textContent.trim() || input.name;
      problems.push({ field: input.name, message: `${label}: ${input.validationMessage}` });
    }
  }
  if (!body.accommodation) problems.push({ field: 'accommodation', message: 'Choose an accommodation type.' });
  if (!body.style) problems.push({ field: 'style', message: 'Choose a travel style.' });
  if (body.interests.length === 0) problems.push({ field: 'interests', message: 'Select at least one interest.' });
  return problems;
}

/* ---------- Submitting ---------- */

function setLoading(isLoading) {
  submitBtn.disabled = isLoading;
  submitBtn.replaceChildren(
    isLoading ? el('span', { className: 'spinner', 'aria-hidden': 'true' }) : icon('sparkles'),
    el('span', {}, isLoading ? 'Generating…' : 'Generate itinerary'));
  loadingEl.hidden = !isLoading;
  if (isLoading) resultsEl.hidden = true;
}

export async function generate() {
  clearErrors();
  const body = readForm();
  const problems = clientCheck(body);
  if (problems.length) {
    showErrors('Please fix the following:', problems);
    return;
  }

  setLoading(true);
  try {
    const plan = await api('/api/plan', { method: 'POST', body });
    currentPlan = { request: body, plan };
    renderPlan(plan);
    document.dispatchEvent(new CustomEvent('plan:generated', { detail: currentPlan }));
  } catch (err) {
    setLoading(false); // hide the skeleton first so the error summary is visible
    resultsEl.hidden = true;
    if (err instanceof ApiError && err.status === 400) {
      showErrors('The server could not create this plan:', err.details.length ? err.details : [{ field: 'body', message: err.message }]);
    } else {
      showErrors(err instanceof ApiError && err.status ? `Error ${err.status}` : 'Connection problem', [{ field: 'body', message: err.message }]);
    }
    toast('Your trip could not be generated.', 'error');
  } finally {
    setLoading(false);
  }
}

/* ---------- Rendering the plan ---------- */

const SLOT_META = { morning: ['Morning', 'sunrise'], afternoon: ['Afternoon', 'sun'], evening: ['Evening', 'moon'] };

function slotRow(key, slot) {
  const [label, iconName] = SLOT_META[key];
  let costText;
  if (slot.type === 'travel') costText = el('span', { className: 'slot-cost' }, el('small', {}, 'See transportation'));
  else if (slot.cost === 0) costText = el('span', { className: 'slot-cost' }, 'Free');
  else costText = el('span', { className: 'slot-cost' }, money(slot.cost), el('small', {}, slot.costNote));

  return el('div', { className: `slot ${slot.type}` },
    el('div', { className: 'slot-time' }, icon(iconName), label),
    el('div', {},
      el('div', { className: 'slot-title' }, slot.title),
      el('p', { className: 'slot-desc' }, slot.description),
      slot.why ? el('p', { className: 'slot-why' }, icon('sparkles'), slot.why) : null),
    costText);
}

function dayCard(day) {
  const [y, m, d] = day.date.split('-').map(Number);
  const dateObj = new Date(Date.UTC(y, m - 1, d));
  const weekday = dateObj.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
  const month = dateObj.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });

  return el('article', { className: 'card day-card reveal visible', dataset: { date: day.date } },
    el('div', { className: 'day-side' },
      el('span', { className: 'day-num' }, `Day ${day.day}`),
      el('span', { className: 'day-date' }, String(d)),
      el('span', { className: 'day-month' }, `${weekday}, ${month}`),
      el('span', { className: 'day-weather', hidden: true }),
      el('div', { className: 'day-cost' }, 'Est. day cost', el('strong', {}, money(day.costs.total)))),
    el('div', { className: 'day-main' },
      el('h4', {}, day.title),
      el('div', { className: 'slots' }, ['morning', 'afternoon', 'evening'].map((k) => slotRow(k, day[k]))),
      day.attractions.length ? el('p', { className: 'day-attractions' }, icon('pin'), el('b', {}, 'Suggested attractions: '), day.attractions.join(' · ')) : null,
      el('div', { className: 'dining-row', 'aria-label': 'Suggested dining' },
        day.dining.map((meal) => el('span', { className: 'dining-item', title: meal.description || '' },
          icon('utensils'), el('b', {}, `${meal.meal}:`), ` ${meal.name} · ${money(meal.costPerPerson)} pp`))),
      el('div', { className: 'day-costs' },
        el('span', {}, 'Lodging ', el('b', {}, money(day.costs.lodging))),
        el('span', {}, 'Food ', el('b', {}, money(day.costs.food))),
        el('span', {}, 'Activities ', el('b', {}, money(day.costs.activities))),
        el('span', {}, 'Local transport ', el('b', {}, money(day.costs.localTransport))))));
}

function warningsBlock(plan) {
  if (!plan.warnings.length) return null;
  const kind = { error: 'alert-error', warning: 'alert-warning', info: 'alert-info' };
  const iconFor = { error: 'alert', warning: 'alert', info: 'info' };
  return el('div', { className: 'alert-stack' },
    plan.warnings.map((w) => el('div', { className: `alert ${kind[w.level]}`, role: w.level === 'error' ? 'alert' : 'status' },
      icon(iconFor[w.level]), el('p', {}, w.message))));
}

function suggestionsBlock(plan) {
  if (!plan.suggestions.length) return null;
  return el('div', { className: 'card panel' },
    el('div', { className: 'panel-head' },
      el('h3', {}, icon('sparkles'), 'Ways to fit your budget'),
      el('span', { className: 'estimate-note' }, 'Recalculated by the server for each option')),
    el('div', { className: 'suggestions' },
      plan.suggestions.map((s) => el('div', { className: 'suggestion' },
        el('strong', {}, s.label),
        el('span', {}, s.savings > 0 ? `Saves about ${money(s.savings)} · new total ${money(s.total)}` : `Covers the estimated ${money(s.total)}`),
        el('span', {}, s.fitsBudget ? '✓ Fits within the budget' : 'Still over budget on its own'),
        el('button', { className: 'btn btn-outline btn-sm', type: 'button', onclick: () => applySuggestion(s.changes) }, 'Apply & regenerate')))));
}

function applySuggestion(changes) {
  if (changes.style) setRadio('style', changes.style);
  if (changes.accommodation) setRadio('accommodation', changes.accommodation);
  if (changes.budget) form.budget.value = Math.ceil(changes.budget);
  if (changes.days) {
    setDurationMode('days');
    form.days.value = changes.days;
  }
  generate();
}


/* ---------- Saving (LocalStorage) ---------- */

function saveActions() {
  const box = el('span', { id: 'save-actions', style: 'display:contents' });
  const render = () => {
    const saved = editingTripId ? getTrip(editingTripId) : null;
    if (!saved) {
      box.replaceChildren(el('button', { className: 'btn btn-light btn-sm', type: 'button', onclick: onSave }, icon('bookmark'), 'Save trip'));
    } else if (saved.plan.generatedAt === currentPlan.plan.generatedAt) {
      box.replaceChildren(el('a', { className: 'btn btn-light btn-sm', href: '/saved.html' }, icon('check'), 'Saved · view all'));
    } else {
      box.replaceChildren(
        el('button', { className: 'btn btn-light btn-sm', type: 'button', onclick: onUpdate }, icon('bookmark'), 'Update saved trip'),
        el('button', { className: 'btn btn-glass btn-sm', type: 'button', onclick: onSave }, 'Save as new'));
    }
  };
  function onSave() {
    try {
      const trip = saveTrip(currentPlan.request, currentPlan.plan);
      editingTripId = trip.id;
      toast(`Saved "${trip.name}" in this browser.`);
      render();
    } catch (err) {
      toast(err instanceof StorageError ? err.message : 'The trip could not be saved.', 'error');
    }
  }
  function onUpdate() {
    try {
      const trip = updateTrip(editingTripId, currentPlan.request, currentPlan.plan);
      toast(`Updated "${trip.name}".`);
      render();
    } catch (err) {
      toast(err instanceof StorageError ? err.message : 'The trip could not be updated.', 'error');
    }
  }
  render();
  return box;
}

function renderPlan(plan, { scroll = true } = {}) {
  const t = plan.trip;
  const actions = el('div', { className: 'trip-actions' },
    saveActions(),
    el('button', { className: 'btn btn-glass btn-sm', type: 'button', onclick: onDownload }, icon('download'), 'Download CSV'),
    el('button', { className: 'btn btn-glass btn-sm', type: 'button', onclick: editPreferences }, icon('pencil'), 'Edit preferences'),
    el('button', { className: 'btn btn-glass btn-sm', type: 'button', onclick: newTrip }, icon('refresh'), 'New trip'));

  const banner = el('div', { className: 'trip-banner fade-up' },
    el('img', { src: t.destination.image, alt: `${t.destination.name}, ${t.destination.country}` }),
    el('div', { className: 'trip-banner-content' },
      el('div', {},
        el('span', { className: 'eyebrow', style: 'color:#5eead4' }, icon('route'), 'Your personalized itinerary'),
        el('h2', {}, `${t.days} day${t.days === 1 ? '' : 's'} in ${t.destination.name}`),
        el('div', { className: 'trip-meta' },
          el('span', { className: 'badge badge-glass' }, icon('calendar'), `${formatDate(t.startDate)} – ${formatDate(t.endDate)}`),
          el('span', { className: 'badge badge-glass' }, icon('plane'), `From ${t.departureResolved || t.departureCity}`),
          el('span', { className: 'badge badge-glass' }, icon('users'), `${t.travelers} traveler${t.travelers === 1 ? '' : 's'}`),
          el('span', { className: 'badge badge-glass' }, icon('bed'), t.accommodationLabel),
          el('span', { className: 'badge badge-glass' }, icon('compass'), t.styleLabel))),
      actions));

  const interests = el('div', { className: 'tag-list', 'aria-label': 'Interests used for this plan' },
    t.interests.map((i) => el('span', { className: 'badge badge-teal' }, icon(INTEREST_ICONS[i]), INTEREST_LABELS[i])));

  const itinerary = el('section', { className: 'card panel', 'aria-labelledby': 'itinerary-title' },
    el('div', { className: 'panel-head' },
      el('h3', { id: 'itinerary-title' }, icon('calendar'), 'Day-by-day itinerary'),
      interests),
    el('div', { className: 'days' }, plan.itinerary.map(dayCard)));

  resultsEl.replaceChildren(
    banner,
    warningsBlock(plan),
    suggestionsBlock(plan),
    renderBudget(plan),
    renderStats(plan),
    el('div', { id: 'extra-panels' }),
    itinerary,
    el('p', { className: 'disclaimer' }, icon('info'), plan.disclaimer));
  resultsEl.hidden = false;
  // Weather loads separately: a slow or failed weather request never blocks the itinerary.
  loadWeather(document.getElementById('extra-panels'), plan);
  if (scroll) {
    resultsEl.focus({ preventScroll: true });
    resultsEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

/** Shows a plan that was not generated by this form (e.g. a saved trip). */
export function showPlan(request, plan, options) {
  currentPlan = { request, plan };
  fillForm(request);
  renderPlan(plan, options);
  document.dispatchEvent(new CustomEvent('plan:generated', { detail: currentPlan }));
}

export function getCurrentPlan() {
  return currentPlan;
}

function onDownload() {
  const saved = editingTripId ? getTrip(editingTripId) : null;
  downloadCsv(currentPlan.plan, saved ? saved.name : '');
  toast('CSV downloaded.');
}

function editPreferences() {
  form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  setTimeout(() => form.departureCity.focus({ preventScroll: true }), 400);
}

function newTrip() {
  resultsEl.hidden = true;
  currentPlan = null;
  editingTripId = null;
  history.replaceState(null, '', '/planner.html');
  clearErrors();
  applyDefaults();
  updatePreview();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ---------- Start-up ---------- */

buildInterestChips();
applyDefaults();
setDurationMode('days');

document.querySelectorAll('.duration-toggle button').forEach((b) => b.addEventListener('click', () => setDurationMode(b.dataset.mode)));
destSelect.addEventListener('change', updatePreview);
form.addEventListener('change', (e) => {
  if (e.target.name === 'style') updatePreview();
  if (e.target.getAttribute('aria-invalid') === 'true') {
    e.target.removeAttribute('aria-invalid');
    const msg = document.getElementById(`${e.target.name}-error`);
    if (msg) msg.textContent = '';
  }
});
form.startDate.addEventListener('change', () => { form.endDate.min = form.startDate.value; });
form.addEventListener('submit', (e) => {
  e.preventDefault();
  generate();
});

try {
  const data = await api('/api/destinations?sort=name');
  destinations = data.destinations;
  const wanted = new URLSearchParams(location.search).get('destination') || destSelect.value;
  destSelect.replaceChildren(
    el('option', { value: '' }, 'Choose a destination'),
    ...destinations.map((d) => el('option', { value: d.id }, `${d.name}, ${d.country}`)));
  if (wanted) destSelect.value = wanted;
  updatePreview();
} catch (err) {
  destSelect.replaceChildren(el('option', { value: '' }, 'Destinations unavailable'));
  showErrors('Could not load destinations', [{ field: 'destination', message: err.message }]);
}

// Reopen a saved trip: /planner.html?trip=<id>  (add &edit=1 to jump to the form for editing)
const params = new URLSearchParams(location.search);
if (params.get('trip')) {
  const trip = getTrip(params.get('trip'));
  if (trip) {
    editingTripId = trip.id;
    const editing = params.get('edit') === '1';
    showPlan(trip.request, trip.plan, { scroll: !editing });
    resultsEl.prepend(el('div', { className: 'alert alert-info', role: 'status' }, icon('bookmark'),
      el('p', {}, `You are viewing your saved trip "${trip.name}". Change any preference above and click Generate itinerary to update it.`)));
    if (editing) {
      form.scrollIntoView({ behavior: 'instant', block: 'start' });
      form.departureCity.focus({ preventScroll: true });
    }
  } else {
    showErrors('Saved trip not found', [{ field: 'body', message: 'This saved trip is not in this browser. It may have been deleted, or it was saved on another device or browser.' }]);
  }
}

document.dispatchEvent(new CustomEvent('planner:ready'));
