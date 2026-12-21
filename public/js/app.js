import { initSavedBadge } from './storage.js';

/**
 * app.js – shared helpers used by every page (loaded as an ES module).
 *
 * SECURITY NOTE: all text that comes from the user or the server is inserted with
 * textContent (via el()), never innerHTML, so it can never run as HTML/JavaScript.
 */

/* ---------- API ---------- */

/** Error thrown by api() with the server's status, message and per-field details. */
export class ApiError extends Error {
  constructor(status, message, details = []) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

/**
 * Calls the Express API and returns the parsed JSON.
 * Throws ApiError with a readable message for HTTP errors or network failures.
 */
export async function api(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'Could not reach the TripPilot server. Check your internet connection and try again.');
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    // Non-JSON response (should not happen for /api routes).
  }
  if (!res.ok) {
    const message = (data && data.message) || `The server responded with status ${res.status}.`;
    throw new ApiError(res.status, message, (data && data.details) || []);
  }
  return data;
}

/* ---------- Safe DOM building ---------- */

/**
 * Creates an element. Children may be strings (inserted as text), nodes, arrays or null.
 * el('a', { href: '/x', className: 'btn' }, 'Click')
 */
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key === 'className') node.className = value;
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key === 'style') node.style.cssText = value;
    else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2).toLowerCase(), value);
    else if (value === true) node.setAttribute(key, '');
    else node.setAttribute(key, String(value));
  }
  appendChildren(node, children);
  return node;
}

function appendChildren(node, children) {
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Returns an <svg> that references an icon in /img/icons.svg. */
export function icon(name, className = '') {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', `icon ${className}`.trim());
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(SVG_NS, 'use');
  use.setAttribute('href', `/img/icons.svg#${name}`);
  svg.append(use);
  return svg;
}

/** Creates an SVG element with attributes (used for charts). */
export function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

/* ---------- Formatting ---------- */

const usd0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const usd2 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** $1,234 (or $1,234.50 when cents matter). */
export function money(n, { cents = false } = {}) {
  if (cents && Math.round(n * 100) % 100 !== 0) return usd2.format(n);
  return usd0.format(Math.round(n));
}

/** Formats an ISO date "2027-03-10" without timezone shifts. */
export function formatDate(iso, options = { month: 'short', day: 'numeric', year: 'numeric' }) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' });
}

/** Today's date as YYYY-MM-DD in the user's local time. */
export function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function addDaysISO(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + n));
  return date.toISOString().slice(0, 10);
}

export const INTEREST_ICONS = {
  sightseeing: 'camera',
  food: 'utensils',
  adventure: 'mountain',
  culture: 'landmark',
  shopping: 'bag',
  nature: 'tree',
  beaches: 'umbrella',
  nightlife: 'moon',
  relaxation: 'leaf',
  family: 'heart',
};

export const INTEREST_LABELS = {
  sightseeing: 'Sightseeing',
  food: 'Food and dining',
  adventure: 'Adventure',
  culture: 'History and culture',
  shopping: 'Shopping',
  nature: 'Nature',
  beaches: 'Beaches',
  nightlife: 'Nightlife',
  relaxation: 'Relaxation',
  family: 'Family-friendly',
};

/* ---------- Toast notifications ---------- */

export function toast(message, type = 'success') {
  let region = document.querySelector('.toast-region');
  if (!region) {
    region = el('div', { className: 'toast-region', role: 'status', 'aria-live': 'polite' });
    document.body.append(region);
  }
  const node = el('div', { className: `toast toast-${type}` }, icon(type === 'error' ? 'alert' : 'check'), el('span', {}, message));
  region.append(node);
  setTimeout(() => {
    node.classList.add('leaving');
    node.addEventListener('animationend', () => node.remove(), { once: true });
  }, 3800);
}

/* ---------- Page chrome ---------- */

function initHeader() {
  const header = document.querySelector('.site-header');
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.getElementById('site-nav');
  if (header) {
    const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }
  if (toggle && nav) {
    const setOpen = (open) => {
      nav.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.querySelector('use').setAttribute('href', `/img/icons.svg#${open ? 'x' : 'menu'}`);
    };
    toggle.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
  }
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
}

/** Fades elements with .reveal in as they scroll into view. */
export function observeReveal(root = document) {
  const items = root.querySelectorAll('.reveal:not(.visible)');
  if (!('IntersectionObserver' in window)) {
    items.forEach((n) => n.classList.add('visible'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  items.forEach((n) => io.observe(n));
}

initHeader();
observeReveal();
initSavedBadge();
