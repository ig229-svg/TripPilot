/**
 * saved.js – the Saved Trips page: list, view, rename, edit and delete trips from LocalStorage.
 */
import { el, icon, money, formatDate, toast } from './app.js';
import { listTrips, renameTrip, deleteTrip, StorageError, NAME_MAX } from './storage.js';
import { downloadCsv } from './export.js';

const toolbar = document.getElementById('saved-toolbar');
const grid = document.getElementById('saved-grid');

let sortBy = 'newest';

const SORTS = {
  newest: (a, b) => b.savedAt.localeCompare(a.savedAt),
  oldest: (a, b) => a.savedAt.localeCompare(b.savedAt),
  date: (a, b) => a.plan.trip.startDate.localeCompare(b.plan.trip.startDate),
  name: (a, b) => a.name.localeCompare(b.name),
  cost: (a, b) => a.plan.budget.total - b.plan.budget.total,
};

function renderToolbar(trips) {
  const totalCost = trips.reduce((sum, t) => sum + t.plan.budget.total, 0);
  const totalDays = trips.reduce((sum, t) => sum + t.plan.trip.days, 0);
  const select = el('select', { className: 'input', id: 'saved-sort', style: 'min-width:200px' },
    [['newest', 'Newest saved first'], ['oldest', 'Oldest saved first'], ['date', 'Trip start date'], ['name', 'Name (A–Z)'], ['cost', 'Lowest estimated cost']]
      .map(([v, label]) => el('option', { value: v, selected: v === sortBy }, label)));
  select.addEventListener('change', () => { sortBy = select.value; render(); });

  toolbar.replaceChildren(el('div', { className: 'filters-bottom' },
    el('div', { className: 'form-section-head' },
      el('div', { className: 'icon-circle' }, icon('bookmark')),
      el('div', {},
        el('h2', { style: 'font-size:1.15rem;margin:0' }, `${trips.length} saved trip${trips.length === 1 ? '' : 's'}`),
        el('p', {}, trips.length ? `${totalDays} travel days planned · ${money(totalCost)} estimated in total` : 'Nothing saved yet'))),
    trips.length > 1 ? el('div', { className: 'field' }, el('label', { for: 'saved-sort' }, 'Sort by'), select) : null));
}

function emptyState() {
  return el('div', { className: 'empty-state', style: 'grid-column:1/-1' },
    el('div', { className: 'icon-circle' }, icon('bookmark')),
    el('h3', {}, 'No saved trips yet'),
    el('p', {}, 'Generate an itinerary in the planner and click "Save trip". It will appear here, even after you close the browser.'),
    el('a', { className: 'btn btn-primary', href: '/planner.html' }, icon('plane'), 'Plan a trip'));
}

function tripCard(trip) {
  const t = trip.plan.trip;
  const b = trip.plan.budget;
  const over = b.remaining < 0;
  const nameEl = el('h3', { className: 'saved-name' }, trip.name);
  const body = el('div', { className: 'saved-body' });

  const startRename = () => {
    const input = el('input', { className: 'input', type: 'text', value: trip.name, maxlength: NAME_MAX, 'aria-label': 'New trip name', required: true });
    const formEl = el('form', { className: 'rename-form' },
      input,
      el('button', { className: 'btn btn-primary btn-sm', type: 'submit' }, 'Save'),
      el('button', { className: 'btn btn-outline btn-sm', type: 'button', onclick: () => render() }, 'Cancel'));
    formEl.addEventListener('submit', (e) => {
      e.preventDefault();
      try {
        renameTrip(trip.id, input.value);
        toast('Trip renamed.');
        render();
      } catch (err) {
        toast(err instanceof StorageError ? err.message : 'Could not rename the trip.', 'error');
        input.focus();
      }
    });
    nameEl.replaceWith(formEl);
    input.focus();
    input.select();
  };

  const onDelete = () => {
    if (!window.confirm(`Delete "${trip.name}"? This cannot be undone.`)) return;
    try {
      deleteTrip(trip.id);
      toast('Trip deleted.');
      render();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  body.append(
    nameEl,
    el('div', { className: 'saved-meta' },
      el('span', {}, icon('calendar'), `${formatDate(t.startDate, { month: 'short', day: 'numeric' })} – ${formatDate(t.endDate)}`),
      el('span', {}, icon('users'), `${t.travelers} traveler${t.travelers === 1 ? '' : 's'} · ${t.days} days`),
      el('span', {}, icon('wallet'), `${money(b.total)} est. of ${money(t.budget)}`),
      el('span', {}, icon('compass'), `${t.styleLabel} · ${t.accommodationLabel}`)),
    el('div', {},
      el('span', { className: `badge ${over ? '' : 'badge-teal'}`, style: over ? 'background:var(--red-50);color:var(--red-600)' : '' },
        icon(over ? 'alert' : 'check'), over ? `Over budget by ${money(-b.remaining)}` : `${money(b.remaining)} under budget`),
      el('span', { className: 'text-muted', style: 'font-size:.8rem;margin-left:8px' }, `Saved ${new Date(trip.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`)),
    el('div', { className: 'saved-actions' },
      el('a', { className: 'btn btn-primary btn-sm', href: `/planner.html?trip=${encodeURIComponent(trip.id)}` }, icon('arrow-right'), 'View'),
      el('a', { className: 'btn btn-outline btn-sm', href: `/planner.html?trip=${encodeURIComponent(trip.id)}&edit=1` }, icon('refresh'), 'Edit & regenerate'),
      el('button', { className: 'btn btn-outline btn-sm', type: 'button', onclick: startRename }, icon('pencil'), 'Rename'),
      el('button', { className: 'btn btn-outline btn-sm', type: 'button', onclick: () => { downloadCsv(trip.plan, trip.name); toast('CSV downloaded.'); } }, icon('download'), 'CSV'),
      el('button', { className: 'btn btn-danger btn-sm', type: 'button', onclick: onDelete, 'aria-label': `Delete ${trip.name}` }, icon('trash'), 'Delete')));

  return el('article', { className: 'card saved-card fade-up' },
    el('div', { className: 'saved-media' },
      el('img', { src: t.destination.image.replace('w=1200', 'w=700'), alt: `${t.destination.name}, ${t.destination.country}`, loading: 'lazy' }),
      el('span', { className: 'saved-dest' }, icon('pin'), `${t.destination.name}, ${t.destination.country}`)),
    body);
}

export function render() {
  const trips = listTrips().sort(SORTS[sortBy]);
  renderToolbar(trips);
  grid.replaceChildren(...(trips.length ? trips.map(tripCard) : [emptyState()]));
}

render();
// Re-render if trips change in another tab.
window.addEventListener('storage', (e) => { if (e.key === 'trippilot.savedTrips.v1') render(); });
