/**
 * home.js – loads destinations for the quick-start form and the featured grid.
 */
import { api, el, icon, money, formatDate, observeReveal } from './app.js';
import { listTrips } from './storage.js';
import { destinationCard, skeletonCard } from './cards.js';

const FEATURED = ['paris', 'tokyo', 'cusco', 'cancun', 'new-york', 'rome'];

const grid = document.getElementById('featured-grid');
const select = document.getElementById('quick-destination');

renderSavedPreview(); // LocalStorage is instant; no need to wait for the network
grid.append(...FEATURED.map(() => skeletonCard()));

try {
  const { destinations } = await api('/api/destinations?sort=name');

  select.replaceChildren(
    el('option', { value: '' }, 'Choose a destination'),
    ...destinations.map((d) => el('option', { value: d.id }, `${d.name}, ${d.country}`))
  );

  const featured = FEATURED.map((id) => destinations.find((d) => d.id === id)).filter(Boolean);
  grid.replaceChildren(...featured.map((d) => destinationCard(d)));
  observeReveal(grid);
} catch (err) {
  select.replaceChildren(el('option', { value: '' }, 'Destinations unavailable'));
  grid.replaceChildren(
    el('div', { className: 'alert alert-error', role: 'alert', style: 'grid-column:1/-1' },
      el('p', {}, `We couldn't load destinations: ${err.message}`))
  );
}

/* Saved trips quick access (most recent three). */
function renderSavedPreview() {
  const box = document.getElementById('saved-preview');
  const trips = listTrips().slice(0, 3);
  if (!trips.length) {
    box.replaceChildren(el('div', { className: 'empty-state', style: 'grid-column:1/-1;padding:36px 24px' },
      el('div', { className: 'icon-circle' }, icon('bookmark')),
      el('h3', {}, 'No saved trips yet'),
      el('p', {}, 'Generate an itinerary and click "Save trip" to keep it here for later.'),
      el('a', { className: 'btn btn-primary', href: '/planner.html' }, icon('plane'), 'Plan your first trip')));
    return;
  }
  box.replaceChildren(...trips.map((trip) => {
    const t = trip.plan.trip;
    return el('a', { className: 'card saved-card', href: `/planner.html?trip=${encodeURIComponent(trip.id)}`, style: 'text-decoration:none;color:inherit' },
      el('div', { className: 'saved-media', style: 'height:120px' },
        el('img', { src: t.destination.image.replace('w=1200', 'w=600'), alt: '', loading: 'lazy' }),
        el('span', { className: 'saved-dest' }, icon('pin'), t.destination.name)),
      el('div', { className: 'saved-body' },
        el('h3', { className: 'saved-name' }, trip.name),
        el('div', { className: 'saved-meta' },
          el('span', {}, icon('calendar'), formatDate(t.startDate)),
          el('span', {}, icon('wallet'), `${money(trip.plan.budget.total)} est.`))));
  }));
}
