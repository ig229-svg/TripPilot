# TripPilot – Smart Travel Planner: Individual Report (DRAFT)

> **Draft for you to review and rewrite in your own words.** Everything below is based on the actual
> work recorded in `DEVELOPMENT_LOG.md` and `TESTING.md`. Text in **[brackets]** must be completed by you.
> Do not submit placeholders. Target length: 2–3 pages, about 1,100–1,400 words plus up to two small
> figures.

**Name:** Israel Gutierrez  **Course:** [course code and section]  **Date:** [submission date]

- **GitHub repository:** https://github.com/ig229-svg/TripPilot
- **Deployed application:** https://trippilot1.vercel.app/
- **Demo video:** [paste the video link after uploading]

## 1. Application and intended users

TripPilot is a travel planning web application. A user enters a departure city, one of 16 curated
destinations, a start date and trip length (or return date), a total budget, the number of travelers,
an accommodation type, a travel style (budget, standard or luxury) and one or more of ten interests.
The Express server then returns a personalized day-by-day itinerary (morning, afternoon and evening,
suggested attractions, dining and daily costs) and an estimated budget in six categories. If the budget
is too small, the app says so and suggests realistic changes. The intended users are travelers,
students and families who want to plan a trip without exceeding a budget. Every price is clearly
labeled as an estimate, not a booking price.

The application uses plain HTML, CSS and JavaScript in `public/`, a Node.js/Express server
(`server.js`), and Vercel hosting. Vercel redeploys automatically from the `main` branch on GitHub.

## 2. Request flow: what happens when the user clicks "Generate itinerary"

1. **Browser – collect input.** `public/js/planner.js` → `generate()` calls `readForm()`, which builds a
   JSON object. Numbers are sent as numbers, and empty fields as `null`. `clientCheck()` performs quick
   browser checks for a friendly experience, but the server does not rely on them.
2. **Browser – send request.** `api('/api/plan', { method: 'POST', body })` in `public/js/app.js` uses
   `fetch()` with `Content-Type: application/json`.
3. **Server – parse.** In `server.js`, `express.json({ limit: '10kb' })` parses the body. Malformed JSON
   becomes a 400, and bodies over 10 KB become a 413, through the central error handler. A non-JSON
   content type gets a 415.
4. **Server – validate.** `validatePlanInput()` in `lib/validation.js` checks every field again: types,
   required values, ranges, real calendar dates, allowed destinations and interests, and unknown
   fields. On any problem it returns 400 with `{ error, message, details: [{ field, message }] }`.
5. **Server – locate the departure city.** `geocodeCity()` in `lib/transport.js` calls the free
   Open-Meteo Geocoding API with a 3-second timeout. `estimateTransport()` converts the great-circle
   distance into a round-trip fare estimate. If the city is not found, it uses a fallback fare and adds
   a notice.
6. **Server – build the itinerary.** `generateItinerary()` in `lib/itinerary.js` scores each activity:
   +10 per matched interest, plus style adjustments, plus a tie-breaker from a random generator seeded
   with the trip inputs. It fills the morning, afternoon and evening slots, plans lighter arrival and
   departure days, and calculates each day's costs in whole dollars.
7. **Server – budget and warnings.** `summarizeBudget()` in `lib/budget.js` adds up the daily costs into
   categories and computes the total, remaining budget, percent used, average per day and cost per
   traveler. `buildPlan()` in `lib/plan.js` adds warnings and, when over budget, money-saving suggestions,
   each recalculated by the server.
8. **Browser – display.** `renderPlan()` in `planner.js` draws the banner, warnings, budget cards and
   donut chart, statistics and bar chart, and the day cards. All text is inserted with `textContent`
   (never `innerHTML`). The weather panel then calls `GET /api/weather` separately, so a weather failure
   cannot break the itinerary. Validation errors are shown at the top of the form and under each field.

[Optional Figure 1: laptop screenshot of the results page; see `docs/SUBMISSION_CHECKLIST.md`]

## 3. Advanced features

- **Browser storage (primary feature in my proposal):** trips are saved in LocalStorage
  (`public/js/storage.js`) and can be viewed, renamed, edited and regenerated, downloaded or deleted on
  the Saved Trips page. They survive refreshing and reopening the browser.
- **Statistics:** budget used, cost per traveler per day, most and least expensive day, and an
  interactive SVG bar chart of daily spending.
- **External data:** the server retrieves Open-Meteo forecasts in °F. Only dates inside the 16-day
  forecast window are shown; later trips get a "not available yet" message.
- **Search and filter:** by name, country or region, interest, style and maximum daily cost, validated
  and filtered by the server.
- **CSV export** of the itinerary and budget.
- **Automated tests** (`npm test`), run by GitHub Actions on every push.

## 4. Testing

I tested at three levels:
- **Automated tests:** 71 tests with Node's built-in test runner. They cover validation, routes,
  itinerary and budget math, CSV output and the weather route with a simulated Open-Meteo failure. All
  pass locally and in GitHub Actions.
- **Deployment and UI checks:** All 36 checks in `TESTING.md` passed, including my physical phone test and the local keyboard check. Examples:
  - empty input, malformed JSON, a negative budget and 0 travelers return 400;
  - a 20 KB body returns 413;
  - the budget categories always add up to the total;
  - saved trips remain after restarting the browser;
  - the CSV total matches the screen.
- **Final regression (Stage 5):** 50 scripted API requests (50/50 passed), plus a browser audit for
  console errors, broken links, accessibility, contrast, security headers and responsive layout.
  All 14 Stage 5 checks passed.

For D-33, I tested TripPilot on my iPhone 15 Pro Max on December 20, 2026. All four pages
adapted to the screen, and mobile navigation worked. I generated an itinerary and checked the
budget, interactive charts and statistics, weather forecast and CSV export. I also confirmed
that destination search and filtering worked. I saved, renamed and deleted trips, then verified
that saved trips remained available after I closed and reopened the browser. I recorded the
session and extracted screenshots for this report.

## 5. Problems encountered and how they were fixed

- **Automatic deployment did not work.** After a push, production still served the old code. The
  GitHub API showed no Vercel deployments for any commit. I found that the Vercel project was connected
  to the wrong repository (`ig229-svg/trippilot1` instead of `ig229-svg/TripPilot`). After reconnecting
  it, a test push went live in about 17 seconds.
- **Error message hidden.** When the server rejected a request, the error box was filled but the page
  stayed scrolled down: a smooth scroll to the loading skeleton overrode the scroll to the error.
  Removing that scroll fixed it.
- **Phone layout overflow.** The statistics table (minimum 520 px wide) made the page wider than a
  390 px phone, because CSS grid items do not shrink below their content by default. Setting
  `min-width: 0` fixed it.
- **Tests could not import the CSV module** (`SyntaxError: Unexpected token 'export'`) because
  `package.json` declared CommonJS. Removing that setting let Node detect ES modules.
- **Accessibility:** white text on the teal buttons had a contrast ratio of 3.74:1, below WCAG AA (4.5:1).
  I switched to a darker teal (5.21:1).

## 6. Limitations and future improvements

Prices are estimates from a curated dataset and simple formulas, not live prices. Only 16 destinations
are supported. Saved trips are stored in one browser and are not synced across devices. Weather is
limited to 16 days ahead. Future improvements: real flight and hotel price APIs, user accounts with
cloud storage, more destinations, map views, and PDF or calendar export.

## 7. AI development tools

- **Claude Code (Claude Opus 5.5 in VS Code):** I used it with a detailed specification and staged
  instructions. It wrote most of the code and documentation. I reviewed each stage, created the GitHub
  repository, connected Vercel, verified the deployments myself and confirmed each stage before the
  next one. It also made mistakes that were caught by testing; for example, its production check script expected
  7 search results instead of 8. These are recorded in `DEVELOPMENT_LOG.md`.
- **Codex – three successful prompts:** [Describe the three Codex tasks you actually ran (see
  `docs/CODEX_TASKS.md`), what changed, and how you verified each with `npm test` or the browser.]
- **Codex – one actual error:** [Describe a real mistake Codex made, how you noticed it (failing test,
  wrong output, error message), and how it was fixed.]

## 8. Individual contributions

[Rewrite in your own words. Facts from the development record that you can use:
- wrote the project proposal and the full specification prompt;
- created the public GitHub repository and the Vercel project, and diagnosed and fixed the Vercel
  repository misconnection;
- reviewed and confirmed every development stage and tested the deployed site on your own devices;
- ran the Codex tasks;
- performed and recorded physical mobile testing and extracted screenshots.

Add anything else you personally did.]

## 9. References

- Express 4 documentation – https://expressjs.com/
- Vercel documentation (Express on Vercel, Git integration) – https://vercel.com/docs
- Open-Meteo Forecast API and Geocoding API – https://open-meteo.com/ (CC BY 4.0)
- MDN Web Docs (Fetch API, LocalStorage, SVG, CSP) – https://developer.mozilla.org/
- WCAG 2.1 contrast guidelines – https://www.w3.org/TR/WCAG21/
- Unsplash (destination photos) – https://unsplash.com/
- Lucide icons (ISC license; basis for most icon paths) – https://lucide.dev/
- Node.js test runner – https://nodejs.org/api/test.html
- AI tools: Claude Code (Anthropic); Codex (OpenAI) [confirm the version you used]
