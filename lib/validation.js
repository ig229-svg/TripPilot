/**
 * Server-side input validation. The server NEVER trusts the browser: every field is checked
 * here even though the HTML form also validates. Each validator returns
 *   { valid: true, value }                       – cleaned, safe values
 *   { valid: false, errors: [{ field, message }] } – every problem found
 */
const { INTERESTS, ACCOMMODATIONS, STYLES, REGIONS, LIMITS } = require('./constants');
const { getDestination } = require('./destinations');

const PLAN_FIELDS = ['departureCity', 'destination', 'startDate', 'endDate', 'days', 'budget', 'travelers', 'accommodation', 'style', 'interests'];

// Letters (any language), spaces, periods, commas, apostrophes and hyphens – no < > or symbols.
const CITY_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M} .,'’-]*$/u;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isMissing = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');

/** Parses "YYYY-MM-DD" into a UTC Date, or returns null if it is not a real calendar date. */
function parseDate(text) {
  if (typeof text !== 'string' || !DATE_PATTERN.test(text)) return null;
  const d = new Date(`${text}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== text) return null; // rejects 2026-02-30
  return d;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function todayUTC(now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function validatePlanInput(body, now = new Date()) {
  const errors = [];
  const add = (field, message) => errors.push({ field, message });

  if (!isPlainObject(body)) {
    return { valid: false, errors: [{ field: 'body', message: 'Request body must be a JSON object.' }] };
  }

  const unknown = Object.keys(body).filter((k) => !PLAN_FIELDS.includes(k));
  if (unknown.length) add('body', `Unknown field(s): ${unknown.slice(0, 5).join(', ')}.`);

  const value = {};

  // departureCity
  const city = body.departureCity;
  if (isMissing(city)) add('departureCity', 'Departure city is required.');
  else if (typeof city !== 'string') add('departureCity', 'Departure city must be text.');
  else {
    const trimmed = city.trim().replace(/\s+/g, ' ');
    if (trimmed.length < 2) add('departureCity', 'Departure city must be at least 2 characters.');
    else if (trimmed.length > LIMITS.cityMaxLength) add('departureCity', `Departure city must be at most ${LIMITS.cityMaxLength} characters.`);
    else if (!CITY_PATTERN.test(trimmed)) add('departureCity', 'Departure city may only contain letters, spaces, periods, commas, apostrophes and hyphens.');
    else value.departureCity = trimmed;
  }

  // destination
  const dest = body.destination;
  if (isMissing(dest)) add('destination', 'Destination is required.');
  else if (typeof dest !== 'string') add('destination', 'Destination must be a destination ID string.');
  else if (dest.length > 40 || !getDestination(dest)) add('destination', 'Destination is not supported. Choose one from /api/destinations.');
  else value.destination = dest;

  // startDate
  const today = todayUTC(now);
  let start = null;
  if (isMissing(body.startDate)) add('startDate', 'Start date is required.');
  else if (!(start = parseDate(body.startDate))) add('startDate', 'Start date must be a real date in YYYY-MM-DD format.');
  else if (start < new Date(today.getTime() - DAY_MS)) add('startDate', 'Start date cannot be in the past.');
  else if (start > new Date(today.getTime() + LIMITS.maxDaysAhead * DAY_MS)) add('startDate', 'Start date must be within the next 2 years.');
  else value.startDate = body.startDate;

  // days and/or endDate (at least one is required; if both, they must agree)
  let days = null;
  const hasDays = !isMissing(body.days);
  const hasEnd = !isMissing(body.endDate);
  if (!hasDays && !hasEnd) add('days', 'Provide the trip length in days or a return date.');
  if (hasDays) {
    if (typeof body.days !== 'number' || !Number.isInteger(body.days)) add('days', 'Trip duration must be a whole number of days.');
    else if (body.days < LIMITS.daysMin || body.days > LIMITS.daysMax) add('days', `Trip duration must be between ${LIMITS.daysMin} and ${LIMITS.daysMax} days.`);
    else days = body.days;
  }
  if (hasEnd) {
    const end = parseDate(body.endDate);
    if (!end) add('endDate', 'Return date must be a real date in YYYY-MM-DD format.');
    else if (start) {
      const span = Math.round((end - start) / DAY_MS) + 1;
      if (span < 1) add('endDate', 'Return date cannot be before the start date.');
      else if (span > LIMITS.daysMax) add('endDate', `Trips can be at most ${LIMITS.daysMax} days long.`);
      else if (days !== null && days !== span) add('endDate', 'Return date does not match the trip duration.');
      else days = span;
    }
  }
  if (days !== null) value.days = days;

  // budget
  const budget = body.budget;
  if (isMissing(budget)) add('budget', 'Budget is required.');
  else if (typeof budget !== 'number' || !Number.isFinite(budget)) add('budget', 'Budget must be a number.');
  else if (budget <= 0) add('budget', 'Budget must be greater than zero.');
  else if (budget > LIMITS.budgetMax) add('budget', `Budget must be at most $${LIMITS.budgetMax.toLocaleString('en-US')}.`);
  else value.budget = Math.round(budget * 100) / 100;

  // travelers
  const travelers = body.travelers;
  if (isMissing(travelers)) add('travelers', 'Number of travelers is required.');
  else if (typeof travelers !== 'number' || !Number.isInteger(travelers)) add('travelers', 'Number of travelers must be a whole number.');
  else if (travelers < LIMITS.travelersMin || travelers > LIMITS.travelersMax) add('travelers', `Number of travelers must be between ${LIMITS.travelersMin} and ${LIMITS.travelersMax}.`);
  else value.travelers = travelers;

  // accommodation and style (enums)
  if (isMissing(body.accommodation)) add('accommodation', 'Accommodation type is required.');
  else if (!Object.hasOwn(ACCOMMODATIONS, body.accommodation)) add('accommodation', `Accommodation must be one of: ${Object.keys(ACCOMMODATIONS).join(', ')}.`);
  else value.accommodation = body.accommodation;

  if (isMissing(body.style)) add('style', 'Travel style is required.');
  else if (!Object.hasOwn(STYLES, body.style)) add('style', `Travel style must be one of: ${Object.keys(STYLES).join(', ')}.`);
  else value.style = body.style;

  // interests
  const interests = body.interests;
  if (isMissing(interests)) add('interests', 'Select at least one interest.');
  else if (!Array.isArray(interests)) add('interests', 'Interests must be a list.');
  else if (interests.length === 0) add('interests', 'Select at least one interest.');
  else if (interests.length > Object.keys(INTERESTS).length) add('interests', 'Too many interests.');
  else {
    const invalid = interests.filter((i) => typeof i !== 'string' || !Object.hasOwn(INTERESTS, i));
    if (invalid.length) add('interests', `Invalid interest(s). Allowed: ${Object.keys(INTERESTS).join(', ')}.`);
    else value.interests = [...new Set(interests)];
  }

  if (errors.length) return { valid: false, errors };
  return { valid: true, value };
}

const DEST_QUERY_FIELDS = ['q', 'region', 'interest', 'style', 'maxDaily', 'sort'];

/** Validates the query string of GET /api/destinations. */
function validateDestinationQuery(query) {
  const errors = [];
  const add = (field, message) => errors.push({ field, message });
  const value = {};

  const unknown = Object.keys(query).filter((k) => !DEST_QUERY_FIELDS.includes(k));
  if (unknown.length) add('query', `Unknown parameter(s): ${unknown.slice(0, 5).join(', ')}.`);

  // Repeated parameters (?q=a&q=b) arrive as arrays; reject them before reading values.
  const repeated = DEST_QUERY_FIELDS.filter((k) => query[k] !== undefined && typeof query[k] !== 'string');
  repeated.forEach((k) => add(k, `${k} must appear only once.`));
  if (repeated.length) return { valid: false, errors };

  if (query.q !== undefined && query.q.trim() !== '') {
    const q = query.q.trim();
    if (q.length > LIMITS.searchMaxLength) add('q', `Search text must be at most ${LIMITS.searchMaxLength} characters.`);
    else if (!/^[\p{L}\p{M}\p{N} .,'’-]+$/u.test(q)) add('q', 'Search text contains invalid characters.');
    else value.q = q;
  }
  if (query.region) {
    if (!REGIONS.includes(query.region)) add('region', `Region must be one of: ${REGIONS.join(', ')}.`);
    else value.region = query.region;
  }
  if (query.interest) {
    if (!Object.hasOwn(INTERESTS, query.interest)) add('interest', 'Unknown interest.');
    else value.interest = query.interest;
  }
  if (query.style) {
    if (!Object.hasOwn(STYLES, query.style)) add('style', 'Unknown travel style.');
    else value.style = query.style;
  }
  if (query.maxDaily) {
    if (!/^\d{1,6}(\.\d{1,2})?$/.test(query.maxDaily)) add('maxDaily', 'maxDaily must be a positive number.');
    else {
      const n = Number(query.maxDaily);
      if (n < 1 || n > LIMITS.maxDailyMax) add('maxDaily', `maxDaily must be between 1 and ${LIMITS.maxDailyMax}.`);
      else value.maxDaily = n;
    }
  }
  if (query.sort) {
    if (!['name', 'cost'].includes(query.sort)) add('sort', 'sort must be "name" or "cost".');
    else value.sort = query.sort;
  }

  if (errors.length) return { valid: false, errors };
  return { valid: true, value };
}

const WEATHER_FIELDS = ['destination', 'start', 'days'];

/** Validates the query string of GET /api/weather. start/days are optional (trip dates). */
function validateWeatherQuery(query) {
  const errors = [];
  const add = (field, message) => errors.push({ field, message });
  const value = {};

  const unknown = Object.keys(query).filter((k) => !WEATHER_FIELDS.includes(k));
  if (unknown.length) add('query', `Unknown parameter(s): ${unknown.slice(0, 5).join(', ')}.`);
  const repeated = WEATHER_FIELDS.filter((k) => query[k] !== undefined && typeof query[k] !== 'string');
  repeated.forEach((k) => add(k, `${k} must appear only once.`));
  if (repeated.length) return { valid: false, errors };

  if (!query.destination) add('destination', 'destination is required.');
  else if (query.destination.length > 40 || !getDestination(query.destination)) add('destination', 'Destination is not supported.');
  else value.destination = query.destination;

  if (query.start !== undefined) {
    if (!parseDate(query.start)) add('start', 'start must be a real date in YYYY-MM-DD format.');
    else value.start = query.start;
  }
  if (query.days !== undefined) {
    if (!/^\d{1,2}$/.test(query.days) || Number(query.days) < LIMITS.daysMin || Number(query.days) > LIMITS.daysMax) {
      add('days', `days must be a whole number from ${LIMITS.daysMin} to ${LIMITS.daysMax}.`);
    } else value.days = Number(query.days);
  }
  if (value.days !== undefined && value.start === undefined && !errors.some((e) => e.field === 'start')) add('start', 'start is required when days is given.');

  if (errors.length) return { valid: false, errors };
  return { valid: true, value };
}

module.exports = { validatePlanInput, validateDestinationQuery, validateWeatherQuery, parseDate, PLAN_FIELDS };
