# TripPilot – Smart Travel Planner

TripPilot is a travel planning web application that generates **personalized day-by-day itineraries**
and **estimated expense breakdowns** from a destination, budget, trip dates, number of travelers,
accommodation preference, travel style and interests.

**Developer:** Israel Gutierrez

- **Live application:** https://trippilot1.vercel.app/
- **GitHub repository:** https://github.com/ig229-svg/TripPilot

## Purpose and intended users

Planning a trip usually means juggling attraction lists, restaurant ideas, weather sites and a
spreadsheet for the budget. TripPilot combines these into one place. It is designed for travelers,
students, families and anyone who wants to organize a trip while staying within a budget.

## Main features

- **Trip planner:** a 5-step form for departure city, destination, start date and length (or return
  date), travelers, total budget, accommodation (hotel, hostel, apartment, resort), travel style
  (budget, standard, luxury) and 10 travel interests.
- **Server-generated itinerary:** morning, afternoon and evening plans for every day, with arrival
  and departure days, suggested attractions, dining suggestions, descriptions, the reason each
  activity was chosen and estimated daily costs. The plan changes with the destination, style,
  dates, travelers, budget and interests.
- **Budget overview:** transportation to the destination, accommodation, food, activities, local
  transportation and miscellaneous costs; total, remaining budget, average per day and cost per
  traveler; progress bar and donut chart. Every amount is labeled as an estimate.
- **Budget warnings:** if the trip is over budget, TripPilot says so and suggests changes such as a
  cheaper style, a hostel or fewer days, each recalculated by the server and applied with one click.
- **Explore destinations:** 16 curated destinations, each with an image, description, popular
  attractions, interest categories, estimated daily cost per style and a "Plan a trip" button.
- **Responsive, accessible design:** works on phones, tablets and laptops, with keyboard navigation,
  visible focus, readable contrast and reduced-motion support.

## Advanced features

| # | Feature | Where |
|---|---|---|
| 1 | **Browser storage (primary):** save trips in LocalStorage; view, rename, edit and regenerate, and delete them. Trips survive refreshes and browser restarts. | `public/js/storage.js`, `public/saved.html`, `public/js/saved.js` |
| 2 | **Statistics:** budget used, cost per traveler per day, most and least expensive day, travel vs. on-the-ground share, an interactive daily spending chart and a per-category table | `public/js/stats-view.js`, `public/js/budget-view.js` |
| 3 | **External data:** live weather from Open-Meteo, fetched by the server; forecasts only for dates the API covers (16 days) | `lib/weather.js`, `public/js/weather-view.js` |
| 4 | **Search and filter:** by name, country or region, interest, travel style, maximum daily cost, plus sorting; done by the server | `GET /api/destinations`, `public/js/explore.js` |
| 5 | **Data export:** download the itinerary and budget breakdown as a CSV file | `public/js/export.js` |
| 6 | **Automated testing:** 71 tests with `npm test`, run by GitHub Actions on every push | `tests/`, `.github/workflows/test.yml` |

## Technology stack

- **Front end:** HTML5, CSS3 and vanilla JavaScript (ES modules), in `public/`. No frameworks.
- **Back end:** Node.js + Express 4 (`server.js`).
- **Hosting:** Vercel free plan, redeployed automatically on every push to `main`.
- **Browser storage:** LocalStorage.
- **External APIs:** Open-Meteo Forecast API (weather) and Open-Meteo Geocoding API (locates the
  departure city for distance-based fare estimates). Both are free and need no API key.
- **Testing:** Node's built-in test runner (`node:test`); GitHub Actions.
- **Images:** Unsplash photos referenced by URL. **Font:** Plus Jakarta Sans (Google Fonts).

## Project structure

```text
TripPilot/
├── public/                 front end (served as static files)
│   ├── index.html          home page
│   ├── planner.html        trip planner + results
│   ├── explore.html        destination search & filters
│   ├── saved.html          saved trips
│   ├── css/styles.css
│   ├── img/                icons.svg (sprite), favicon.svg
│   └── js/
│       ├── app.js          shared helpers: api(), safe el(), formatting, toasts, nav
│       ├── planner.js      form, request flow, itinerary rendering
│       ├── budget-view.js  budget cards, progress bar, donut chart
│       ├── stats-view.js   statistics + interactive bar chart
│       ├── weather-view.js weather panel
│       ├── export.js       CSV export
│       ├── storage.js      LocalStorage saved trips
│       ├── saved.js        Saved Trips page
│       ├── explore.js      search & filters
│       ├── cards.js        destination cards
│       └── home.js         home page
├── data/destinations.json  curated dataset (16 destinations)
├── lib/
│   ├── constants.js        allowed values and limits
│   ├── validation.js       server-side input validation
│   ├── destinations.js     dataset access, daily cost estimate, search
│   ├── itinerary.js        itinerary generator
│   ├── budget.js           expense calculations
│   ├── transport.js        geocoding + transportation estimate
│   ├── plan.js             combines itinerary + budget + warnings
│   └── weather.js          Open-Meteo weather
├── tests/                  automated tests
├── .github/workflows/      GitHub Actions
├── docs/                   report draft, demo script, Codex tasks, submission checklist
├── server.js               Express entry point
├── vercel.json, package.json, .env.example, .gitignore
└── AGENTS.md, README.md, TESTING.md, DEVELOPMENT_LOG.md, RUBRIC_CHECKLIST.md
```

## Installation and running locally

Requirements: **Node.js 22.12 or newer** and npm.

```bash
git clone https://github.com/ig229-svg/TripPilot.git
cd TripPilot
npm install
npm start          # http://localhost:3000
```

Other commands:

```bash
npm run dev        # restart automatically when files change
npm test           # run the automated tests
```

## Environment variables

No secrets or API keys are needed. Optional variables (see `.env.example`):

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | Local port |
| `TRIPPILOT_OFFLINE` | not set | Set to `1` to skip departure-city geocoding (used by the tests) |

## API routes

| Method | Route | Description |
|---|---|---|
| GET | `/api/health` | Server status and version |
| GET | `/api/options` | Allowed interests, accommodation types, travel styles, regions and limits |
| GET | `/api/destinations` | Destinations. Optional query: `q`, `region`, `interest`, `style`, `maxDaily`, `sort` (`name` or `cost`) |
| GET | `/api/destinations/:id` | One destination (404 if unsupported) |
| POST | `/api/plan` | JSON trip request → itinerary, budget, warnings and suggestions |
| GET | `/api/weather` | `destination` (required), `start` (YYYY-MM-DD) and `days` (optional) → Open-Meteo forecast and trip coverage |

Example `POST /api/plan` body:

```json
{
  "departureCity": "Newark, NJ",
  "destination": "rome",
  "startDate": "2027-03-10",
  "days": 5,
  "budget": 5000,
  "travelers": 2,
  "accommodation": "hotel",
  "style": "standard",
  "interests": ["food", "culture"]
}
```

`endDate` (YYYY-MM-DD) may be sent instead of `days`.

### Validation and errors

The server validates every request independently of the browser:

- **Required fields:** missing or empty fields are rejected.
- **Types:** numbers must be JSON numbers, not strings.
- **Limits:**
  - budget: $1 to $1,000,000
  - travelers: whole number from 1 to 20
  - trip length: 1 to 30 days
  - start date: a real calendar date, not in the past, at most 2 years ahead
  - departure city: 2 to 60 characters, letters and basic punctuation only
- **Allowed values:** destinations, interests, accommodation types and travel styles must come from
  the allowed lists, and unknown fields are rejected.
- **Request size:** bodies over 10 KB are rejected.

Errors use one format:

```json
{ "error": "Validation failed", "message": "Budget must be greater than zero.", "details": [{ "field": "budget", "message": "Budget must be greater than zero." }] }
```

| Status | Meaning |
|---|---|
| 400 | Invalid input or malformed JSON |
| 404 | Unknown route or destination |
| 413 | Request body larger than 10 KB |
| 415 | Body not sent as JSON |
| 503 | Weather service unavailable; the itinerary still works |

**Security:**
- All user and server text is inserted into the page with `textContent`, never `innerHTML`.
- CSV cells that start with `=`, `+`, `-` or `@` are escaped so spreadsheet apps don't treat them as formulas.
- The server sends security headers: a Content-Security-Policy (scripts and API calls only from this site), `X-Content-Type-Options`, `X-Frame-Options` and `Referrer-Policy`.

## Request flow

1. **Check the form.** Clicking **Generate itinerary** submits the form. In `public/js/planner.js`,
   the submit listener prevents a page reload and calls `generate()`. It collects the inputs with
   `readForm()` and runs `clientCheck()`. If any checks fail, `showErrors()` displays the problems
   and the browser sends no request.
2. **Send the trip.** In `public/js/planner.js`, `generate()` calls `setLoading(true)` to disable
   the button and show progress. In `public/js/app.js`, `api()` serializes the trip and uses
   `fetch()` to send `POST /api/plan` with `Content-Type: application/json`.
3. **Check the request body.** In `server.js`, `express.json()` parses JSON before the route runs.
   The error handler uses `sendError()` to return **400 Bad Request** for malformed JSON or
   **413 Payload Too Large** for JSON over 10 KB. The `app.post('/api/plan', …)` handler returns
   **415 Unsupported Media Type** if `req.is('application/json')` fails.
4. **Validate the trip.** In `lib/validation.js`, `validatePlanInput()` independently checks
   required fields, types, dates, ranges and allowed choices. It converts a return date into an
   inclusive day count. If validation fails, the route in `server.js` returns **400 Bad Request**
   with field details. Otherwise it uses the cleaned values.
5. **Locate both cities.** The route calls `getDestination()` in `lib/destinations.js` for the
   destination record and awaits `geocodeCity()` in `lib/transport.js` for the departure city.
   If Open-Meteo Geocoding finds no match, times out or is offline, planning continues with
   a fallback fare estimate.
6. **Build the daily schedule.** In `lib/plan.js`, `buildPlan()` calls `calculate()`, which starts
   with `generateItinerary()` in `lib/itinerary.js`. It ranks activities by interests and travel
   style, schedules them around arrival and departure, adds meals and estimates daily costs.
7. **Calculate and return the budget.** In `lib/plan.js`, `calculate()` calls `estimateTransport()`
   in `lib/transport.js` for a distance-based or fallback estimate. Then `summarizeBudget()` in
   `lib/budget.js` combines transportation and daily costs. In `lib/plan.js`, `buildPlan()` adds
   warnings and calls `buildSuggestions()` if the trip exceeds the budget. The route in `server.js`
   returns the complete plan as JSON with HTTP 200 using `res.json()`.
8. **Display the result.** In `public/js/app.js`, `api()` parses the response. In
   `public/js/planner.js`, `generate()` stores the plan and calls `renderPlan()` to show the
   itinerary, estimated budget, statistics and any warnings or suggestions. Weather loads
   separately. For HTTP errors, `api()` throws an `ApiError` and `generate()` calls `showErrors()`
   with field details when available. The button becomes active again in either case.

```mermaid
sequenceDiagram
    participant B as Browser
    participant S as Express server
    participant V as Validation
    participant G as Open-Meteo Geocoding
    B->>B: Read and check the form
    B->>S: POST /api/plan after local checks pass
    alt Malformed JSON, oversized JSON or wrong media type
        S-->>B: 400, 413 or 415
    else JSON parsed
        S->>V: validatePlanInput(body)
        alt Invalid trip
            V-->>S: Field errors
            S-->>B: 400 with details
        else Valid trip
            V-->>S: Cleaned inputs
            S->>S: Look up destination
            opt Geocoding enabled
                S->>G: Search for departure city
                G-->>S: City coordinates or no match
            end
            S->>S: Build itinerary and estimate costs
            S-->>B: 200 with plan and budget
            B->>B: Render results and load weather separately
        end
    end
```

## How the estimates are calculated

- **Transportation:** the departure city is located with Open-Meteo Geocoding, and the great-circle
  distance gives a round-trip estimate:
  - under 50 miles: a small local cost;
  - under 300 miles: a ground trip, `$30 + $0.25 × miles`;
  - otherwise: airfare, `$150 + $0.13 × miles` per traveler, multiplied by 0.85 for budget style
    and 2.5 for luxury.

  If the city can't be found, a typical U.S. fare is used and the user is told.
- **Accommodation:** the destination's room rate for the travel style, times the number of nights
  (days − 1), times the number of rooms or beds:
  - hotel and resort: 2 people per room (resort rate × 1.35);
  - apartment: up to 4 people per unit (× 1.6);
  - hostel: 1 bed per person (× 0.35).
- **Food, activities and local transport:** added up per day from the itinerary.
- **Miscellaneous:** 5% of the on-the-ground costs.
- **Rounding:** every daily amount is rounded to whole dollars first, so all totals add up exactly.

## Testing

```bash
npm test
```

- **Automated tests:** 71 tests covering validation, routes, itinerary and budget math, CSV export
  and weather (with a mocked Open-Meteo). They run in GitHub Actions on every push.
- **Deployment and UI checks:** 36/36 passed, plus 14/14 Stage 5 regression checks.
  On December 20, 2026, Israel Gutierrez tested TripPilot on a physical iPhone 15 Pro Max,
  including destination filtering and saved trip persistence after reopening the browser.
  See [TESTING.md](TESTING.md#d-33-physical-device-results) for the full mobile results.

## Project documentation

| File | Contents |
|---|---|
| [AGENTS.md](AGENTS.md) | Proposal, requirements, development rules, plan |
| [TESTING.md](TESTING.md) | Test cases with actual results (local, deployed, Stage 5 regression) |
| [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md) | Milestones, decisions, problems and fixes, prompts, AI usage |
| [RUBRIC_CHECKLIST.md](RUBRIC_CHECKLIST.md) | Grading categories and requirement review |
| [docs/](docs/) | Report draft, demo video script, Codex tasks, submission checklist |

## Limitations

- All prices are **estimates** from a curated dataset and simple formulas, not real-time flight,
  hotel or ticket prices.
- Only the 16 curated destinations are supported, and activity lists are finite: long trips include
  flexible free time.
- Saved trips are stored **only in the current browser**. There are no accounts and no syncing
  across devices, and clearing browser data deletes them.
- Weather forecasts cover only the next 16 days, so trips further ahead show "not available yet".
- Fare estimates depend on geocoding the departure city; ambiguous names (for example "Paris"
  could be Paris, Texas) use the most populated match.

## Future improvements

- Real-time flight and hotel prices through a booking API.
- User accounts with cloud-synced trips.
- More destinations, editable itineraries (drag and drop), and map views.
- Currency conversion and multi-city trips.
- PDF export and calendar (ICS) export.

## Credits

- Weather and geocoding: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0).
- Photos: [Unsplash](https://unsplash.com/).
- Font: Plus Jakarta Sans (Google Fonts).
- Icons: SVG sprite; most paths are based on [Lucide](https://lucide.dev/) (ISC license).
- Development assisted by AI tools (Claude Code); see [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md).
