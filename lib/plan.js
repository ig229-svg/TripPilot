/**
 * Combines the itinerary, transportation estimate and budget into the full trip plan
 * returned by POST /api/plan, including budget warnings and money-saving suggestions.
 */
const { INTERESTS, ACCOMMODATIONS, STYLES } = require('./constants');
const { generateItinerary, addDays } = require('./itinerary');
const { summarizeBudget } = require('./budget');
const { estimateTransport } = require('./transport');

const DISCLAIMER = 'All prices are estimates for planning purposes only. They are not real-time flight, hotel or ticket prices.';

/** Calculates the itinerary and budget for one set of inputs (no warnings or suggestions). */
function calculate(input, dest, origin) {
  const itinerary = generateItinerary(dest, input);
  const transport = estimateTransport(origin, dest, input.style);
  const budget = summarizeBudget(itinerary.days, transport, input.travelers, input.budget);
  return { itinerary, transport, budget };
}

const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;

/** Ideas that would lower the cost when the trip is over budget. */
function buildSuggestions(input, dest, origin, currentTotal) {
  const ideas = [];
  const tryOption = (label, changes) => {
    const alt = calculate({ ...input, ...changes }, dest, origin);
    const savings = currentTotal - alt.budget.total;
    if (savings > 0) ideas.push({ label, changes, total: alt.budget.total, savings, fitsBudget: alt.budget.total <= input.budget });
  };

  if (input.style !== 'budget') tryOption('Switch to the Budget travel style', { style: 'budget' });
  if (input.accommodation !== 'hostel') tryOption('Stay in a hostel', { accommodation: 'hostel' });
  if (input.accommodation !== 'apartment' && input.travelers >= 3) tryOption('Share a vacation apartment', { accommodation: 'apartment' });
  if (input.style !== 'budget' && input.accommodation !== 'hostel') tryOption('Budget style and a hostel together', { style: 'budget', accommodation: 'hostel' });

  // Longest trip (in days) that fits the current budget with the current choices.
  for (let d = input.days - 1; d >= 1; d--) {
    const alt = calculate({ ...input, days: d }, dest, origin);
    if (alt.budget.total <= input.budget) {
      ideas.push({ label: `Shorten the trip to ${d} day${d === 1 ? '' : 's'}`, changes: { days: d }, total: alt.budget.total, savings: currentTotal - alt.budget.total, fitsBudget: true });
      break;
    }
  }

  ideas.sort((a, b) => b.savings - a.savings);
  ideas.push({ label: `Increase your budget to at least ${money(currentTotal)}`, changes: { budget: currentTotal }, total: currentTotal, savings: 0, fitsBudget: true });
  return ideas;
}

/**
 * Builds the complete plan.
 * @param {object} input   validated input (see lib/validation.js)
 * @param {object} dest    destination record
 * @param {object|null} origin  geocoded departure city or null
 */
function buildPlan(input, dest, origin) {
  const { itinerary, transport, budget } = calculate(input, dest, origin);
  const warnings = [];
  let suggestions = [];

  if (budget.overBudget) {
    warnings.push({
      level: 'error',
      message: `This trip is estimated at ${money(budget.total)}, which is ${money(-budget.remaining)} over your ${money(input.budget)} budget.`,
    });
    suggestions = buildSuggestions(input, dest, origin, budget.total);
    if (budget.categories.transportation >= input.budget) {
      warnings.push({
        level: 'warning',
        message: `Getting to ${dest.name} alone is estimated at ${money(budget.categories.transportation)} for ${input.travelers} traveler${input.travelers === 1 ? '' : 's'}. Consider a destination closer to ${input.departureCity}.`,
      });
    }
  } else if (budget.remaining < input.budget * 0.1) {
    warnings.push({ level: 'warning', message: `Your budget is tight: only ${money(budget.remaining)} (${(100 - budget.percentUsed).toFixed(1)}%) would remain for unexpected costs.` });
  } else if (budget.percentUsed < 50 && input.style !== 'luxury') {
    warnings.push({ level: 'info', message: `You would use only ${budget.percentUsed.toFixed(1)}% of your budget. You could afford a more comfortable travel style or a longer trip.` });
  }

  if (transport.basis === 'fallback') warnings.push({ level: 'info', message: transport.note });

  const activityDaysWithFreeTime = itinerary.days.filter((d) => [d.morning, d.afternoon, d.evening].some((s) => s.type === 'free')).length;
  if (input.days > 5 && activityDaysWithFreeTime > input.days / 2) {
    warnings.push({ level: 'info', message: `TripPilot schedules up to ${itinerary.uniqueActivities} curated activities in ${dest.name}; the remaining time is left flexible for your own discoveries.` });
  }

  return {
    trip: {
      departureCity: input.departureCity,
      departureResolved: origin ? origin.label : null,
      destination: { id: dest.id, name: dest.name, country: dest.country, image: dest.image },
      startDate: input.startDate,
      endDate: addDays(input.startDate, input.days - 1),
      days: input.days,
      nights: input.days - 1,
      travelers: input.travelers,
      budget: input.budget,
      accommodation: input.accommodation,
      accommodationLabel: ACCOMMODATIONS[input.accommodation],
      lodging: itinerary.lodging,
      style: input.style,
      styleLabel: STYLES[input.style],
      interests: input.interests,
      interestLabels: input.interests.map((i) => INTERESTS[i]),
    },
    itinerary: itinerary.days,
    budget: { ...budget, transportation: transport },
    warnings,
    suggestions,
    disclaimer: DISCLAIMER,
    generatedAt: new Date().toISOString(),
  };
}

module.exports = { buildPlan, calculate, DISCLAIMER };
