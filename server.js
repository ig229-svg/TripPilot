/**
 * TripPilot – Smart Travel Planner
 * Express server entry point.
 *
 * Locally:  `npm start` → serves /public and the /api routes on http://localhost:3000
 * Vercel:   Vercel imports this file and uses the exported `app` as a serverless
 *           function. Files in /public are served directly by Vercel's CDN.
 */
const path = require('path');
const express = require('express');
const { version } = require('./package.json');
const { INTERESTS, ACCOMMODATIONS, STYLES, REGIONS, LIMITS } = require('./lib/constants');
const { getDestination, searchDestinations, toPublic } = require('./lib/destinations');
const { validatePlanInput, validateDestinationQuery, validateWeatherQuery } = require('./lib/validation');
const { geocodeCity } = require('./lib/transport');
const { buildPlan } = require('./lib/plan');
const weather = require('./lib/weather');

const app = express();
const PORT = process.env.PORT || 3000;
const BODY_LIMIT = '10kb';

// Hide the "X-Powered-By: Express" header (small security hardening).
app.disable('x-powered-by');

// Content Security Policy: scripts only from this site; fonts from Google Fonts; photos from
// Unsplash; fetch() only to this server. Blocks injected scripts even if one slipped through.
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: https://images.unsplash.com",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

// Security headers for API responses and pages.
app.use((req, res, next) => {
  res.set({
    'Content-Security-Policy': CSP,
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  });
  next();
});

// Parse JSON bodies. The small limit means oversized bodies are rejected with 413.
app.use(express.json({ limit: BODY_LIMIT }));

// Serve the front end (HTML, CSS, JS) from the public folder.
app.use(express.static(path.join(__dirname, 'public')));

/** Sends a consistent JSON error: { error, message, details? } */
function sendError(res, status, error, message, details) {
  const body = { error, message };
  if (details) body.details = details;
  return res.status(status).json(body);
}

// ---- API routes -----------------------------------------------------------

// GET /api/health – simple status check used to verify the server is running.
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    app: 'TripPilot',
    version,
    time: new Date().toISOString(),
  });
});

// GET /api/options – allowed values for the planner form (single source of truth).
app.get('/api/options', (req, res) => {
  res.json({ interests: INTERESTS, accommodations: ACCOMMODATIONS, styles: STYLES, regions: REGIONS, limits: LIMITS });
});

// GET /api/destinations?q=&region=&interest=&style=&maxDaily=&sort=
app.get('/api/destinations', (req, res) => {
  const result = validateDestinationQuery(req.query);
  if (!result.valid) {
    return sendError(res, 400, 'Invalid query', 'One or more search filters are invalid.', result.errors);
  }
  const destinations = searchDestinations(result.value);
  res.json({ count: destinations.length, filters: result.value, destinations });
});

// GET /api/destinations/:id – one destination.
app.get('/api/destinations/:id', (req, res) => {
  const dest = getDestination(req.params.id);
  if (!dest) return sendError(res, 404, 'Not found', 'That destination is not supported.');
  res.json(toPublic(dest));
});

// POST /api/plan – validates the trip request and returns itinerary + budget.
app.post('/api/plan', async (req, res, next) => {
  try {
    if (!req.is('application/json')) {
      return sendError(res, 415, 'Unsupported media type', 'Send the trip as JSON with the header Content-Type: application/json.');
    }
    const result = validatePlanInput(req.body);
    if (!result.valid) {
      return sendError(res, 400, 'Validation failed', result.errors.map((e) => e.message).join(' '), result.errors);
    }
    const input = result.value;
    const dest = getDestination(input.destination);
    const origin = await geocodeCity(input.departureCity); // null if not found → fallback estimate
    res.json(buildPlan(input, dest, origin));
  } catch (err) {
    next(err);
  }
});

// GET /api/weather?destination=rome[&start=YYYY-MM-DD&days=5]
// Fetches the daily forecast from Open-Meteo on the server. If the service fails, responds 503
// with a JSON error; the itinerary (POST /api/plan) never depends on this route.
app.get('/api/weather', async (req, res) => {
  const result = validateWeatherQuery(req.query);
  if (!result.valid) {
    return sendError(res, 400, 'Invalid query', result.errors.map((e) => e.message).join(' '), result.errors);
  }
  const { destination, start, days } = result.value;
  const dest = getDestination(destination);
  try {
    const forecast = await weather.getForecast(dest);
    const body = {
      destination: { id: dest.id, name: dest.name, country: dest.country },
      source: 'Open-Meteo',
      units: { temperature: '°F', precipitation: '%' },
      timezone: forecast.timezone,
      forecast: forecast.days,
    };
    if (start) body.trip = weather.tripCoverage(forecast.days, start, days || 1);
    res.set('Cache-Control', 'public, max-age=900');
    res.json(body);
  } catch (err) {
    if (!(err instanceof weather.WeatherError)) console.error(err);
    sendError(res, 503, 'Weather unavailable', `Weather data is temporarily unavailable. ${err instanceof weather.WeatherError ? err.message : ''} Your itinerary is not affected.`.trim());
  }
});

// Unknown API routes → JSON 404 (instead of an HTML page).
app.use('/api', (req, res) => {
  sendError(res, 404, 'Not found', `No API route for ${req.method} ${req.path === '/' ? req.baseUrl : req.baseUrl + req.path}`);
});

// Central error handler: turns body-parser errors into readable JSON.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') {
    return sendError(res, 413, 'Payload too large', `Request body must be ${BODY_LIMIT.replace('kb', ' KB')} or smaller.`);
  }
  if (err.type === 'entity.parse.failed') {
    return sendError(res, 400, 'Malformed JSON', 'The request body is not valid JSON.');
  }
  console.error(err);
  sendError(res, 500, 'Server error', 'Something went wrong on the server.');
});

// Only start listening when run directly (node server.js). On Vercel the
// exported app is used instead, and tests start it on a random port.
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`TripPilot running at http://localhost:${PORT}`);
  });
}

module.exports = app;
