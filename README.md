# TripPilot – Smart Travel Planner

TripPilot is a travel planning web application that generates personalized day-by-day itineraries and
estimated expense breakdowns based on destination, budget, trip duration, number of travelers and interests.

**Developer:** Israel Gutierrez

> 🚧 Status: Stage 1 (deployment setup). This README is completed as the project progresses.

## Links

- GitHub repository: _to be added after the repository is created_
- Deployed application: _to be added after the Vercel deployment is verified_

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
| GET | `/api/health` | Returns server status |
