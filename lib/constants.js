/**
 * Shared constants: allowed values (enums), their display labels and input limits.
 * Keeping them in one place means validation, itinerary logic and the API all agree.
 */

const INTERESTS = {
  sightseeing: 'Sightseeing',
  food: 'Food and dining',
  adventure: 'Adventure',
  culture: 'History and culture',
  shopping: 'Shopping',
  nature: 'Nature',
  beaches: 'Beaches',
  nightlife: 'Nightlife',
  relaxation: 'Relaxation',
  family: 'Family-friendly activities',
};

const ACCOMMODATIONS = {
  hotel: 'Hotel',
  hostel: 'Hostel',
  apartment: 'Vacation apartment',
  resort: 'Resort',
};

const STYLES = {
  budget: 'Budget',
  standard: 'Standard',
  luxury: 'Luxury',
};

const REGIONS = ['United States', 'Latin America', 'Europe', 'Asia', 'Middle East'];

const LIMITS = {
  cityMaxLength: 60,
  budgetMin: 1,
  budgetMax: 1000000,
  travelersMin: 1,
  travelersMax: 20,
  daysMin: 1,
  daysMax: 30,
  maxDaysAhead: 730, // trips can start at most ~2 years ahead
  searchMaxLength: 50,
  maxDailyMax: 10000,
};

module.exports = { INTERESTS, ACCOMMODATIONS, STYLES, REGIONS, LIMITS };
