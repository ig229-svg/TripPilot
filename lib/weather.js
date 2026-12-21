/**
 * Weather forecasts from the free Open-Meteo API (no API key), fetched by the SERVER.
 *
 * Open-Meteo provides daily forecasts for today + 15 days (16 days). TripPilot never invents
 * weather: trip dates outside that window are reported as "not available yet".
 * Results are cached in memory for 30 minutes per destination to limit calls to the API.
 */

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const FORECAST_DAYS = 16;
const CACHE_MS = 30 * 60 * 1000;

const cache = new Map();

// Replaceable in tests so no real network calls are made.
const deps = { fetch: (...args) => fetch(...args) };

class WeatherError extends Error {}

/** WMO weather interpretation codes → readable text + icon name from /img/icons.svg. */
function describeWeather(code) {
  if (code === 0) return { condition: 'Clear sky', icon: 'sun' };
  if (code === 1) return { condition: 'Mainly clear', icon: 'sun' };
  if (code === 2) return { condition: 'Partly cloudy', icon: 'cloud-sun' };
  if (code === 3) return { condition: 'Overcast', icon: 'cloud' };
  if (code === 45 || code === 48) return { condition: 'Fog', icon: 'fog' };
  if (code >= 51 && code <= 57) return { condition: 'Drizzle', icon: 'rain' };
  if (code >= 61 && code <= 67) return { condition: 'Rain', icon: 'rain' };
  if (code >= 71 && code <= 77) return { condition: 'Snow', icon: 'snow' };
  if (code >= 80 && code <= 82) return { condition: 'Rain showers', icon: 'rain' };
  if (code === 85 || code === 86) return { condition: 'Snow showers', icon: 'snow' };
  if (code >= 95) return { condition: 'Thunderstorm', icon: 'storm' };
  return { condition: 'Unknown', icon: 'cloud' };
}

/** Fetches (or returns cached) daily forecasts for a destination. Throws WeatherError on failure. */
async function getForecast(dest, { timeoutMs = 4000, now = Date.now() } = {}) {
  const cached = cache.get(dest.id);
  if (cached && now - cached.time < CACHE_MS) return cached.data;

  const params = new URLSearchParams({
    latitude: String(dest.lat),
    longitude: String(dest.lon),
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    temperature_unit: 'fahrenheit',
    timezone: 'auto',
    forecast_days: String(FORECAST_DAYS),
  });

  let json;
  try {
    const res = await deps.fetch(`${FORECAST_URL}?${params}`, { signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) throw new WeatherError(`Open-Meteo responded with status ${res.status}.`);
    json = await res.json();
  } catch (err) {
    if (err instanceof WeatherError) throw err;
    throw new WeatherError(err.name === 'TimeoutError' ? 'The weather service took too long to respond.' : 'The weather service could not be reached.');
  }

  const d = json && json.daily;
  if (!d || !Array.isArray(d.time) || !Array.isArray(d.weather_code)) throw new WeatherError('The weather service returned unexpected data.');

  const days = d.time.map((date, i) => ({
    date,
    ...describeWeather(d.weather_code[i]),
    code: d.weather_code[i],
    high: d.temperature_2m_max[i] === null ? null : Math.round(d.temperature_2m_max[i]),
    low: d.temperature_2m_min[i] === null ? null : Math.round(d.temperature_2m_min[i]),
    precipitationChance: d.precipitation_probability_max ? d.precipitation_probability_max[i] : null,
  }));

  const data = { timezone: json.timezone || null, days };
  cache.set(dest.id, { time: now, data });
  return data;
}

function addDays(iso, n) {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + n);
  return date.toISOString().slice(0, 10);
}

/**
 * Matches trip dates with available forecast days.
 * status: 'full' (every trip day covered), 'partial', or 'unavailable' (trip outside the window).
 */
function tripCoverage(forecastDays, start, length) {
  const first = forecastDays[0] && forecastDays[0].date;
  const last = forecastDays.length ? forecastDays[forecastDays.length - 1].date : null;
  const end = addDays(start, length - 1);
  const covered = forecastDays.filter((f) => f.date >= start && f.date <= end);
  let status = 'full';
  let message = `Forecast available for all ${length} trip day${length === 1 ? '' : 's'}.`;
  if (covered.length === 0) {
    status = 'unavailable';
    message = `Forecasts are only available up to ${FORECAST_DAYS} days ahead (through ${last}). Your trip starts ${start}, so its forecast is not available yet. Check back closer to your trip.`;
  } else if (covered.length < length) {
    status = 'partial';
    message = `Forecast available for ${covered.length} of ${length} trip days (through ${last}). Later days are beyond the ${FORECAST_DAYS}-day forecast window.`;
  }
  return { start, end, totalDays: length, coveredDays: covered.length, status, message, days: covered, forecastStart: first, forecastEnd: last };
}

module.exports = { getForecast, tripCoverage, describeWeather, WeatherError, deps, cache, FORECAST_DAYS };
