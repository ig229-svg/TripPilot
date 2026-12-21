/**
 * storage.js – saved trips in the browser's LocalStorage (Advanced Feature 1).
 *
 * Data lives ONLY in this browser on this device. It survives refreshes and closing the
 * browser, but it is not synced to other devices and is removed if the user clears site data.
 *
 * Stored format (key "trippilot.savedTrips.v1"): a JSON array of
 *   { id, name, savedAt, updatedAt, request, plan }
 * where `request` is the JSON sent to POST /api/plan and `plan` is the server's response.
 */

const KEY = 'trippilot.savedTrips.v1';
export const MAX_TRIPS = 50;
export const NAME_MAX = 80;

/** Thrown when LocalStorage is unavailable or full. */
export class StorageError extends Error {}

function isValidTrip(t) {
  return t && typeof t === 'object' && typeof t.id === 'string' && typeof t.name === 'string' &&
    t.request && typeof t.request === 'object' && t.plan && t.plan.trip && Array.isArray(t.plan.itinerary) && t.plan.budget;
}

/** Reads all saved trips (newest first). Corrupted data is ignored instead of crashing the page. */
export function listTrips() {
  let raw;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return [];
  }
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isValidTrip) : [];
  } catch {
    return [];
  }
}

function writeTrips(trips) {
  try {
    localStorage.setItem(KEY, JSON.stringify(trips));
  } catch (err) {
    const full = err && (err.name === 'QuotaExceededError' || err.code === 22);
    throw new StorageError(full
      ? 'Browser storage is full. Delete some saved trips and try again.'
      : 'Saving is not available in this browser (storage may be disabled or in private mode).');
  }
  window.dispatchEvent(new CustomEvent('trips:changed'));
}

export function getTrip(id) {
  return listTrips().find((t) => t.id === id) || null;
}

function newId() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return `trip-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Cleans a user-typed trip name. Returns null if it is empty. */
export function cleanName(name) {
  const clean = String(name ?? '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
  return clean || null;
}

export function defaultName(plan) {
  const t = plan.trip;
  const [y, m] = t.startDate.split('-').map(Number);
  const month = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
  return `${t.days}-day trip to ${t.destination.name} · ${month}`;
}

/** Saves a new trip and returns it. */
export function saveTrip(request, plan, name) {
  const trips = listTrips();
  if (trips.length >= MAX_TRIPS) throw new StorageError(`You can save up to ${MAX_TRIPS} trips. Delete one to save another.`);
  const now = new Date().toISOString();
  const trip = { id: newId(), name: cleanName(name) || defaultName(plan), savedAt: now, updatedAt: now, request, plan };
  writeTrips([trip, ...trips]);
  return trip;
}

/** Replaces the request and plan of an existing trip (after editing and regenerating). */
export function updateTrip(id, request, plan) {
  const trips = listTrips();
  const trip = trips.find((t) => t.id === id);
  if (!trip) throw new StorageError('That saved trip no longer exists.');
  Object.assign(trip, { request, plan, updatedAt: new Date().toISOString() });
  writeTrips(trips);
  return trip;
}

export function renameTrip(id, name) {
  const clean = cleanName(name);
  if (!clean) throw new StorageError('The trip name cannot be empty.');
  const trips = listTrips();
  const trip = trips.find((t) => t.id === id);
  if (!trip) throw new StorageError('That saved trip no longer exists.');
  trip.name = clean;
  trip.updatedAt = new Date().toISOString();
  writeTrips(trips);
  return trip;
}

export function deleteTrip(id) {
  writeTrips(listTrips().filter((t) => t.id !== id));
}

export function countTrips() {
  return listTrips().length;
}

/** Keeps the "Saved" badge in the navigation up to date (also across browser tabs). */
export function initSavedBadge() {
  const update = () => {
    const n = countTrips();
    document.querySelectorAll('[data-saved-count]').forEach((badge) => {
      badge.textContent = String(n);
      badge.hidden = n === 0;
    });
  };
  update();
  window.addEventListener('trips:changed', update);
  window.addEventListener('storage', (e) => { if (e.key === KEY) update(); });
}
