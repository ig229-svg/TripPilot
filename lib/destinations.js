/**
 * Loads the curated destination dataset and prepares the public view of each destination
 * (what /api/destinations returns). Also implements search and filtering.
 */
const data = require('../data/destinations.json');
const { STYLE_RULES } = require('./budget');

const byId = new Map(data.map((d) => [d.id, d]));

function getDestination(id) {
  return byId.get(id) || null;
}

function average(numbers) {
  return numbers.length ? numbers.reduce((a, b) => a + b, 0) / numbers.length : 0;
}

/**
 * Estimated cost per person per day for one travel style:
 * half a hotel room (2 people share) + breakfast + lunch + dinner + local transport + 2 activities.
 */
function estimateDailyCost(dest, style) {
  const rule = STYLE_RULES[style];
  const meals = dest.dining.filter((m) => m.level === rule.mealLevel).map((m) => m.cost);
  const activityAvg = average(dest.activities.map((a) => a.cost)) * rule.activityMultiplier;
  const perPerson =
    dest.costs.lodging[style] / 2 +
    dest.costs.breakfast * rule.breakfastMultiplier +
    average(meals) * 2 +
    dest.costs.localTransport * rule.localTransportMultiplier +
    activityAvg * 2;
  return Math.round(perPerson);
}

/** Public, browser-friendly view of a destination. */
function toPublic(dest) {
  const interests = new Set();
  dest.activities.forEach((a) => a.interests.forEach((i) => interests.add(i)));
  return {
    id: dest.id,
    name: dest.name,
    country: dest.country,
    region: dest.region,
    image: dest.image,
    description: dest.description,
    attractions: dest.activities.slice(0, 6).map((a) => a.name),
    interests: [...interests],
    dailyCost: {
      budget: estimateDailyCost(dest, 'budget'),
      standard: estimateDailyCost(dest, 'standard'),
      luxury: estimateDailyCost(dest, 'luxury'),
    },
    neighborhoods: dest.neighborhoods,
  };
}

const publicList = data.map(toPublic);

/**
 * Filters destinations. All parameters are optional and already validated.
 * @param {{q?:string, region?:string, interest?:string, style?:string, maxDaily?:number, sort?:string}} f
 */
function searchDestinations(f = {}) {
  const style = f.style || 'standard';
  const q = (f.q || '').toLowerCase();
  let list = publicList.filter((d) => {
    if (q && !`${d.name} ${d.country} ${d.region}`.toLowerCase().includes(q)) return false;
    if (f.region && d.region !== f.region) return false;
    if (f.interest && !d.interests.includes(f.interest)) return false;
    if (f.maxDaily !== undefined && d.dailyCost[style] > f.maxDaily) return false;
    return true;
  });
  if (f.sort === 'cost') list = [...list].sort((a, b) => a.dailyCost[style] - b.dailyCost[style]);
  else if (f.sort === 'name') list = [...list].sort((a, b) => a.name.localeCompare(b.name));
  return list;
}

module.exports = { getDestination, searchDestinations, estimateDailyCost, toPublic, allDestinations: data };
