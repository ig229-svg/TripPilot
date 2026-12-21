/**
 * home.js – loads destinations for the quick-start form and the featured grid.
 */
import { api, el, observeReveal } from './app.js';
import { destinationCard, skeletonCard } from './cards.js';

const FEATURED = ['paris', 'tokyo', 'cusco', 'cancun', 'new-york', 'rome'];

const grid = document.getElementById('featured-grid');
const select = document.getElementById('quick-destination');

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
