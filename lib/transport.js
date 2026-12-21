/**
 * Transportation-to-destination estimate.
 *
 * The departure city is located with the free Open-Meteo Geocoding API, then the great-circle
 * distance to the destination is used to estimate a round-trip fare. If the city cannot be found
 * (or the API is down), a typical U.S. departure fare from the dataset is used instead, and the
 * response says so. These are ESTIMATES, never real ticket prices.
 */

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';

/** Great-circle distance in miles (haversine formula). */
function distanceMiles(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 3958.8; // Earth radius in miles
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/**
 * Looks up a city name. Returns { name, label, lat, lon } or null when not found / on error.
 * Only the part before the first comma is searched ("Newark, NJ" → "Newark").
 */
async function geocodeCity(city, { fetchImpl = fetch, timeoutMs = 3000 } = {}) {
  if (process.env.TRIPPILOT_OFFLINE === '1') return null; // used by automated tests
  const name = city.split(',')[0].trim();
  const url = `${GEOCODING_URL}?name=${encodeURIComponent(name)}&count=1&language=en&format=json`;
  try {
    const res = await fetchImpl(url, { signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) return null;
    const json = await res.json();
    const r = json.results && json.results[0];
    if (!r || typeof r.latitude !== 'number') return null;
    const label = [r.name, r.admin1, r.country].filter(Boolean).join(', ');
    return { name: r.name, label, lat: r.latitude, lon: r.longitude };
  } catch {
    return null;
  }
}

// Round-trip fare multipliers by travel style (luxury ≈ premium cabin).
const FLIGHT_MULTIPLIER = { budget: 0.85, standard: 1, luxury: 2.5 };

/**
 * Estimates round-trip transportation per traveler.
 * @param {object|null} origin  result of geocodeCity
 * @param {object} dest        destination record
 * @param {string} style       budget | standard | luxury
 */
function estimateTransport(origin, dest, style) {
  const mult = FLIGHT_MULTIPLIER[style];
  if (!origin) {
    return {
      mode: 'flight',
      basis: 'fallback',
      distanceMiles: null,
      perTraveler: Math.round(dest.costs.flightFallback * mult),
      note: 'Departure city could not be located, so a typical round-trip fare from a major U.S. city was used.',
    };
  }
  const miles = Math.round(distanceMiles(origin.lat, origin.lon, dest.lat, dest.lon));
  if (miles < 50) {
    return { mode: 'local', basis: 'distance', distanceMiles: miles, perTraveler: 15, note: 'You are already close to your destination; a small local travel cost is included.' };
  }
  if (miles < 300) {
    return { mode: 'ground', basis: 'distance', distanceMiles: miles, perTraveler: Math.round(30 + 0.25 * miles), note: `Round trip by car, bus or train (about ${miles} miles each way).` };
  }
  return {
    mode: 'flight',
    basis: 'distance',
    distanceMiles: miles,
    perTraveler: Math.round((150 + 0.13 * miles) * mult),
    note: `Estimated round-trip airfare for about ${miles.toLocaleString('en-US')} miles each way${style === 'luxury' ? ' (premium cabin)' : ''}.`,
  };
}

module.exports = { distanceMiles, geocodeCity, estimateTransport, FLIGHT_MULTIPLIER };
