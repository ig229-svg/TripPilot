/**
 * cards.js – destination card used on the home page and the Explore page.
 */
import { el, icon, money, INTEREST_ICONS, INTEREST_LABELS } from './app.js';

const STYLE_LABELS = { budget: 'Budget', standard: 'Standard', luxury: 'Luxury' };

/**
 * Builds a destination card.
 * @param {object} d      destination from GET /api/destinations
 * @param {string} style  which daily cost to highlight (budget | standard | luxury)
 * @param {object} opts   { details: boolean } – show the expandable details section
 */
export function destinationCard(d, style = 'standard', { details = false } = {}) {
  const planUrl = `/planner.html?destination=${encodeURIComponent(d.id)}&style=${encodeURIComponent(style)}`;
  const attractions = details ? d.attractions.slice(0, 4) : d.attractions.slice(0, 3);

  const card = el('article', { className: 'dest-card reveal' },
    el('div', { className: 'dest-media' },
      el('img', { src: d.image, alt: `${d.name}, ${d.country}`, loading: 'lazy', width: 600, height: 375 }),
      el('span', { className: 'badge badge-glass' }, icon('globe'), d.region),
      el('div', { className: 'dest-price' },
        el('span', {}, 'Est. from '), el('strong', {}, money(d.dailyCost[style])), el('span', {}, ' /day'),
        el('div', { style: 'font-size:.72rem;opacity:.85' }, `per person · ${STYLE_LABELS[style]}`))
    ),
    el('div', { className: 'dest-body' },
      el('div', {},
        el('h3', {}, d.name),
        el('div', { className: 'dest-country' }, icon('pin'), d.country)),
      el('p', { className: 'dest-desc' }, d.description),
      el('ul', { className: 'dest-attractions', 'aria-label': `Popular attractions in ${d.name}` },
        attractions.map((a) => el('li', {}, icon('check'), a))),
      el('ul', { className: 'tag-list', 'aria-label': 'Travel interests' },
        d.interests.slice(0, details ? 10 : 4).map((i) => el('li', { className: 'badge' }, icon(INTEREST_ICONS[i]), INTEREST_LABELS[i]))),
      details ? detailsSection(d) : null,
      el('div', { className: 'dest-actions' },
        el('a', { className: 'btn btn-primary btn-sm', href: planUrl }, 'Plan a trip', icon('arrow-right')))
    )
  );
  return card;
}

function detailsSection(d) {
  return el('details', { className: 'dest-details' },
    el('summary', {}, 'More details', icon('chevron-down')),
    el('div', { className: 'details-body' },
      el('div', {},
        el('strong', {}, 'All highlights: '),
        d.attractions.join(' · ')),
      el('div', {},
        el('strong', {}, 'Neighborhoods: '),
        d.neighborhoods.join(', ')),
      el('table', { className: 'cost-table' },
        el('caption', { className: 'sr-only' }, `Estimated daily cost per person in ${d.name}`),
        el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, 'Travel style'), el('th', { scope: 'col' }, 'Est. per person / day'))),
        el('tbody', {}, ['budget', 'standard', 'luxury'].map((s) =>
          el('tr', {}, el('td', {}, STYLE_LABELS[s]), el('td', {}, money(d.dailyCost[s]))))))
    ));
}

/** Grey placeholder card shown while destinations load. */
export function skeletonCard() {
  return el('div', { className: 'dest-card dest-skeleton', 'aria-hidden': 'true' },
    el('div', { className: 'skeleton skeleton-media' }),
    el('div', { className: 'dest-body' },
      el('div', { className: 'skeleton', style: 'width:55%;height:20px' }),
      el('div', { className: 'skeleton', style: 'width:35%' }),
      el('div', { className: 'skeleton', style: 'width:100%' }),
      el('div', { className: 'skeleton', style: 'width:90%' }),
      el('div', { className: 'skeleton', style: 'width:100%;height:40px;border-radius:999px;margin-top:8px' })));
}
