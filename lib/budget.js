/**
 * Expense calculations. All amounts are whole U.S. dollars so that every total shown to the
 * user is exactly the sum of its parts (no hidden rounding differences).
 */

// How each travel style changes costs.
const STYLE_RULES = {
  budget: { mealLevel: 'budget', lunchLevel: 'budget', breakfastMultiplier: 0.6, localTransportMultiplier: 0.6, activityMultiplier: 1 },
  standard: { mealLevel: 'standard', lunchLevel: 'budget', breakfastMultiplier: 1, localTransportMultiplier: 1, activityMultiplier: 1 },
  luxury: { mealLevel: 'luxury', lunchLevel: 'standard', breakfastMultiplier: 2, localTransportMultiplier: 3, activityMultiplier: 1.5 },
};

// How accommodation type changes lodging cost.
// unitSize = travelers per room/unit; rateMultiplier applies to the destination's hotel room rate.
const ACCOMMODATION_RULES = {
  hotel: { unitSize: 2, rateMultiplier: 1, unitName: 'room' },
  resort: { unitSize: 2, rateMultiplier: 1.35, unitName: 'room' },
  apartment: { unitSize: 4, rateMultiplier: 1.6, unitName: 'apartment' },
  hostel: { unitSize: 1, rateMultiplier: 0.35, unitName: 'bed' },
};

const MISC_RATE = 0.05; // tips, phone data, souvenirs, fees: 5% of on-the-ground costs

/** Lodging cost for one night for the whole group. */
function lodgingPerNight(dest, accommodation, style, travelers) {
  const rule = ACCOMMODATION_RULES[accommodation];
  const units = Math.ceil(travelers / rule.unitSize);
  const rate = Math.round(dest.costs.lodging[style] * rule.rateMultiplier);
  return { units, unitName: rule.unitName, ratePerUnit: rate, total: units * rate };
}

const round2 = (n) => Math.round(n * 100) / 100;

/**
 * Builds the budget summary from the itinerary days (each day already has whole-dollar costs).
 * @param {Array} days       itinerary days with .costs {lodging, food, activities, localTransport}
 * @param {object} transport result of estimateTransport (perTraveler)
 * @param {number} travelers
 * @param {number} budget    user's total budget
 */
function summarizeBudget(days, transport, travelers, budget) {
  const sum = (key) => days.reduce((total, d) => total + d.costs[key], 0);

  const accommodation = sum('lodging');
  const food = sum('food');
  const activities = sum('activities');
  const localTransport = sum('localTransport');
  const onGround = accommodation + food + activities + localTransport;
  const misc = Math.round(onGround * MISC_RATE);
  const transportation = transport.perTraveler * travelers;

  const total = transportation + accommodation + food + activities + localTransport + misc;
  const remaining = round2(budget - total);

  return {
    categories: { transportation, accommodation, food, activities, localTransport, misc },
    total,
    budget,
    remaining,
    percentUsed: round2((total / budget) * 100),
    averageDaily: round2(total / days.length),
    perTraveler: round2(total / travelers),
    overBudget: total > budget,
  };
}

module.exports = { STYLE_RULES, ACCOMMODATION_RULES, MISC_RATE, lodgingPerNight, summarizeBudget, round2 };
