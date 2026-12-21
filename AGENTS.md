# AGENTS.md – TripPilot Project Guide

This file is read by AI coding agents (Claude Code, Codex, etc.) and by humans working on the project.
It contains the project proposal, technology requirements, development rules and implementation plan.

## 1. Project Proposal

**TripPilot – Smart Travel Planner** is an interactive travel planning web application. Users enter a
destination, budget, trip dates/duration, number of travelers, accommodation preference, travel style and
interests. The Express server generates a personalized day-by-day itinerary and an estimated expense
breakdown. TripPilot also offers destination exploration, weather forecasts and saved trips.

- **Intended users:** travelers, students, families and anyone who wants to organize a trip within a budget.
- **Developer:** Israel Gutierrez (individual project)
- **Due date:** December 21, 2026, 11:59 PM
- **Primary advanced feature (committed in proposal):** browser storage (LocalStorage saved trips)
- **Additional advanced features (if time permits):** statistics/charts, search & filter, CSV export,
  external weather data (Open-Meteo), automated tests with GitHub Actions.

## 2. Mandatory Technology Stack

| Layer | Requirement |
|---|---|
| Front end | Plain HTML5, CSS3, vanilla JavaScript. **No** React/Vue/Angular/Next.js/TypeScript/frameworks |
| Front-end location | Everything inside `public/` |
| Backend | Node.js + Express |
| Entry point | `server.js` in the repository root |
| Hosting | Vercel free plan, auto-deploy from the GitHub production branch (`main`) |
| Source control | Public GitHub repository |
| Browser storage | LocalStorage |
| External data | Open-Meteo (free, no API key) called **from the server** |

No paid services, no credit-card services, no database and no authentication unless the developer approves it.

## 3. Development Rules

1. `server.js` is the entry point; static files live in `public/`.
2. Secrets go in environment variables only. Never commit `.env`, API keys, passwords or credentials.
3. Do not collect sensitive personal information. No file uploads. Images are referenced by URL.
4. Each completed task ends with a meaningful Git commit (and push once the remote exists).
5. Never fabricate commits, timestamps, test results, deployment results or Codex interactions.
6. Keep code readable for a computer engineering student; avoid unnecessary dependencies.
7. All itinerary and budget calculations happen **on the server** (`lib/`).
8. The server validates every input independently of the browser (`lib/validation.js`).
9. User-supplied text is always inserted into the page with `textContent` (never `innerHTML`) to prevent XSS.
10. Every visible button must work. No dead links or placeholder sections in the final app.
11. All prices are labeled as **estimates**, never as real booking prices.
12. Weather is shown only for dates the Open-Meteo forecast actually covers (max 16 days ahead).

## 4. Architecture

```
Browser (public/*.html + js)  ──fetch()──►  Express (server.js)
                                              ├─ lib/validation.js  → rejects bad input (400/413)
                                              ├─ lib/itinerary.js   → day-by-day plan
                                              ├─ lib/budget.js      → expense math
                                              ├─ data/destinations.json (curated dataset)
                                              └─ Open-Meteo API (weather, server-side fetch)
LocalStorage ◄── saved trips (public/js/storage.js)
```

On Vercel, `server.js` exports the Express `app`, which runs as a serverless function; files in
`public/` are served by Vercel's CDN. Locally, `app.listen()` runs and `express.static` serves `public/`.

## 5. Implementation Plan (mandatory order)

| Stage | Work | Checkpoint |
|---|---|---|
| 1. Deployment | Express skeleton, basic page, docs, `.gitignore`, Vercel config, Git, GitHub, Vercel | Public URL works; push triggers redeploy |
| 2. Server routes | Dataset, `/api/destinations`, `/api/plan`, itinerary + budget logic, validation, tests | Routes verified on deployed URL |
| 3. Core app | Responsive UI: home, planner, results, explore, saved | Phone + laptop check on deployed URL |
| 4. Advanced | 1) LocalStorage 2) statistics 3) search/filter 4) CSV export 5) weather 6) automated tests + CI | Each feature verified individually |
| 5. QA | Run ~30 test cases (≥12 on deployed site), fix bugs, retest | `TESTING.md` filled with real results |
| 6. Docs | README, development log, report outline, demo script, rubric checklist | Developer reviews |

## 6. Planned API Routes

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/health` | Server status |
| GET | `/api/destinations` | Destination list with optional validated filters |
| GET | `/api/destinations/:id` | One destination |
| POST | `/api/plan` | Validate trip input; return itinerary + budget |
| GET | `/api/weather?destination=id[&start=YYYY-MM-DD&days=n]` | Forecast from Open-Meteo via the server, with trip coverage |

## 7. Useful Commands

```bash
npm install      # install dependencies
npm start        # run on http://localhost:3000
npm run dev      # run with auto-restart on file changes
npm test         # run automated tests (Node built-in test runner)
```
