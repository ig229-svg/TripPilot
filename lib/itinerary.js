/**
 * Day-by-day itinerary generator.
 *
 * How it personalizes the plan:
 *  1. Every activity in the destination's dataset is scored: +10 for each interest it matches,
 *     style adjustments (budget prefers cheaper activities, luxury prefers premium ones),
 *     plus a small "random" tie-breaker.
 *  2. The random tie-breaker comes from a SEEDED generator built from the trip inputs, so the same
 *     inputs always give the same plan (repeatable for testing), while different inputs give
 *     different plans.
 *  3. Activities are placed in morning / afternoon / evening slots that match their best time.
 *     Arrival and departure days are lighter and include travel time.
 */
const { INTERESTS, ACCOMMODATIONS } = require('./constants');
const { STYLE_RULES, lodgingPerNight } = require('./budget');

/** Small deterministic pseudo-random generator (mulberry32) seeded from a string. */
function seededRandom(seedText) {
  let h = 1779033703;
  for (let i = 0; i < seedText.length; i++) {
    h = Math.imul(h ^ seedText.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function addDays(isoDate, n) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function scoreActivities(dest, input, random) {
  return dest.activities
    .map((activity) => {
      const matched = activity.interests.filter((i) => input.interests.includes(i));
      let score = matched.length * 10 + random() * 4;
      if (input.style === 'budget' && activity.cost > 60) score -= 6;
      if (input.style === 'budget' && activity.cost === 0) score += 2;
      if (input.style === 'luxury' && activity.cost >= 40) score += 2;
      return { ...activity, matched, score };
    })
    .sort((a, b) => b.score - a.score);
}

/**
 * Picks the best unused activity for a slot.
 * Morning and afternoon activities can swap; evening activities stay in the evening.
 */
function pickActivity(queue, used, slot, options = {}) {
  const fits = (a) => {
    if (used.has(a.name)) return false;
    if (options.maxCost !== undefined && a.cost > options.maxCost) return false;
    return true;
  };
  const exact = queue.find((a) => fits(a) && a.time === slot);
  if (exact) return exact;
  if (slot !== 'evening') return queue.find((a) => fits(a) && a.time !== 'evening' && a.matched.length > 0) || null;
  return null;
}

function activitySlot(activity, input, travelers) {
  const rule = STYLE_RULES[input.style];
  const cost = Math.round(activity.cost * rule.activityMultiplier) * travelers;
  const why = activity.matched.length
    ? `Matches your interests: ${activity.matched.map((i) => INTERESTS[i]).join(', ')}.`
    : 'A local favorite that rounds out the day.';
  return {
    type: 'activity',
    title: activity.name,
    description: activity.description,
    why,
    cost,
    costNote: activity.cost === 0 ? 'Free' : `About $${Math.round(activity.cost * rule.activityMultiplier)} per person`,
  };
}

function freeSlot(title, description) {
  return { type: 'free', title, description, why: null, cost: 0, costNote: 'Free' };
}

function travelSlot(title, description) {
  return { type: 'travel', title, description, why: null, cost: 0, costNote: 'Included in transportation' };
}

/**
 * Generates the itinerary.
 * @param {object} dest   destination record from the dataset
 * @param {object} input  validated trip input (days, startDate, travelers, style, accommodation, interests, departureCity)
 * @returns {{days: Array, uniqueActivities: number}}
 */
function generateItinerary(dest, input) {
  const random = seededRandom(
    [dest.id, input.startDate, input.days, input.style, input.accommodation, input.travelers, [...input.interests].sort().join('|')].join('#')
  );
  const queue = scoreActivities(dest, input, random);
  const used = new Set();
  const rule = STYLE_RULES[input.style];
  const travelers = input.travelers;
  const lodging = lodgingPerNight(dest, input.accommodation, input.style, travelers);

  const lunchOptions = dest.dining.filter((m) => m.level === rule.lunchLevel);
  const dinnerOptions = dest.dining.filter((m) => m.level === rule.mealLevel);
  const mealOffset = Math.floor(random() * 10);

  // Neighborhoods are used for free-time slots when the activity list runs out.
  const neighborhoods = [...dest.neighborhoods];
  let hoodIndex = Math.floor(random() * neighborhoods.length);
  const nextHood = () => neighborhoods[hoodIndex++ % neighborhoods.length];
  const stayArea = nextHood();

  const days = [];
  for (let i = 0; i < input.days; i++) {
    const dayNumber = i + 1;
    const isArrival = i === 0;
    const isDeparture = i === input.days - 1 && input.days > 1;
    const isSingleDay = input.days === 1;
    const take = (slot, opts) => {
      const a = pickActivity(queue, used, slot, opts);
      if (a) used.add(a.name);
      return a;
    };

    let morning;
    let afternoon;
    let evening;

    if (isArrival) {
      morning = travelSlot(
        `Travel from ${input.departureCity} to ${dest.name}`,
        `Arrive in ${dest.name} and check in to your ${ACCOMMODATIONS[input.accommodation].toLowerCase()} in ${stayArea}. Allow time for the airport transfer and settling in.`
      );
      const light = take('afternoon', { maxCost: 40 });
      afternoon = light ? activitySlot(light, input, travelers)
        : freeSlot(`Get to know ${stayArea}`, `Take an easy walk around ${stayArea} to get your bearings after the journey.`);
      if (isSingleDay) {
        evening = travelSlot(`Return to ${input.departureCity}`, 'Head back home after a full day trip.');
      } else {
        const ev = take('evening');
        evening = ev ? activitySlot(ev, input, travelers)
          : freeSlot(`Welcome evening in ${stayArea}`, 'Relaxed first evening near your accommodation.');
      }
    } else if (isDeparture) {
      const m = take('morning');
      morning = m ? activitySlot(m, input, travelers)
        : freeSlot('Last-minute souvenirs', `A final stroll and souvenir shopping in ${nextHood()}.`);
      afternoon = travelSlot('Check out and depart', `Check out of your accommodation and head to the airport or station. Allow 2–3 hours before international flights.`);
      evening = travelSlot(`Arrive home in ${input.departureCity}`, 'Travel day: time to rest and enjoy your memories.');
    } else {
      const m = take('morning');
      const a = take('afternoon');
      const e = take('evening');
      morning = m ? activitySlot(m, input, travelers)
        : freeSlot(`Morning in ${nextHood()}`, 'Flexible free time: sleep in, find a café or revisit a favorite spot.');
      afternoon = a ? activitySlot(a, input, travelers)
        : freeSlot(`Explore ${nextHood()}`, 'Wander a different neighborhood at your own pace.');
      evening = e ? activitySlot(e, input, travelers)
        : freeSlot(`Evening stroll in ${nextHood()}`, 'Enjoy the atmosphere and an unhurried dinner.');
    }

    // Meals: arrival day has no breakfast at the destination; departure day has no dinner there.
    const lunch = lunchOptions[(mealOffset + i) % lunchOptions.length];
    const dinner = dinnerOptions[(mealOffset + i) % dinnerOptions.length];
    const breakfastPerPerson = Math.round(dest.costs.breakfast * rule.breakfastMultiplier);
    const meals = [];
    if (!isArrival) meals.push({ meal: 'Breakfast', name: 'Breakfast near your accommodation', costPerPerson: breakfastPerPerson });
    meals.push({ meal: 'Lunch', name: lunch.name, description: lunch.description, costPerPerson: lunch.cost });
    if (!isDeparture) meals.push({ meal: 'Dinner', name: dinner.name, description: dinner.description, costPerPerson: dinner.cost });

    const slots = [morning, afternoon, evening];
    const costs = {
      // One night of lodging for every day except the last one.
      lodging: i < input.days - 1 ? lodging.total : 0,
      food: meals.reduce((sum, m) => sum + m.costPerPerson, 0) * travelers,
      activities: slots.reduce((sum, s) => sum + s.cost, 0),
      localTransport: Math.round(dest.costs.localTransport * rule.localTransportMultiplier) * travelers,
    };
    costs.total = costs.lodging + costs.food + costs.activities + costs.localTransport;

    const attractions = slots.filter((s) => s.type === 'activity').map((s) => s.title);
    let title;
    if (isSingleDay) title = `Day trip to ${dest.name}`;
    else if (isArrival) title = `Arrival in ${dest.name}`;
    else if (isDeparture) title = 'Final morning & departure';
    else title = attractions[0] || `Free day in ${dest.name}`;

    days.push({
      day: dayNumber,
      date: addDays(input.startDate, i),
      title,
      morning,
      afternoon,
      evening,
      attractions,
      dining: meals,
      costs,
    });
  }

  return { days, uniqueActivities: used.size, lodging };
}

module.exports = { generateItinerary, seededRandom, addDays };
