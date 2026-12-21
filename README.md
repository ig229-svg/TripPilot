# TripPilot – Smart Travel Planner

TripPilot is a travel planning web application that generates personalized day-by-day itineraries and
estimated expense breakdowns based on destination, budget, trip duration, number of travelers and interests.

**Developer:** Israel Gutierrez

> 🚧 Status: Stage 1 (deployment setup). This README is completed as the project progresses.

## Links

- GitHub repository: https://github.com/ig229-svg/TripPilot
- Deployed application: https://trippilot1.vercel.app/

## Technology Stack

- Front end: HTML5, CSS3, vanilla JavaScript (in `public/`)
- Back end: Node.js + Express (`server.js`)
- Hosting: Vercel (free plan) with automatic deployment from GitHub
- Browser storage: LocalStorage
- External data: Open-Meteo weather API (free, no key)

## Run Locally

Requirements: Node.js 22 or newer.

```bash
git clone <repository-url>
cd <repository-folder>
npm install
npm start
```

Then open http://localhost:3000.

## Environment Variables

No secrets are required. Optionally copy `.env.example` to `.env` to change `PORT`.

## Testing

```bash
npm test
```

## API Routes

| Method | Route | Description |
|---|---|---|
| GET | `/api/health` | Server status and version |
| GET | `/api/options` | Allowed interests, accommodation types, travel styles, regions and limits |
| GET | `/api/destinations` | Destinations. Optional query: `q`, `region`, `interest`, `style`, `maxDaily`, `sort` (`name`/`cost`) |
| GET | `/api/destinations/:id` | One destination |
| POST | `/api/plan` | JSON body → itinerary, budget, warnings and suggestions |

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

`endDate` (YYYY-MM-DD) may be sent instead of `days`. Errors use a consistent format:
`{ "error": "Validation failed", "message": "...", "details": [{ "field": "budget", "message": "..." }] }`
with status 400 (invalid input or malformed JSON), 413 (body over 10 KB) or 415 (not JSON).
