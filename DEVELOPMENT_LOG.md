# TripPilot – Development Log

Factual record of development to support the individual report. Entries are added as work happens.
Only real events are recorded here.

## AI tools used

- **Claude Code (Claude Opus 5.5)** – used inside VS Code to scaffold and implement the project.
- **Codex** – required by the professor (three successful prompts and one actual Codex error).
  See the "Codex prompts" section at the end. These must be completed and recorded by the developer.

---

## Stage 1 – Deployment setup (2026-12-20)

**Milestone:** Project initialized with an Express server, a basic front-end page and documentation.

Work done:
- Inspected the workspace. The `Trip Pilot` folder was empty, but the parent home folder
  (`C:/Users/Administrator`) is itself a Git repository. A **separate** Git repository was initialized
  inside the project folder so the project history is not mixed with the home folder.
- `npm init` + installed `express@4` (only runtime dependency).
- Created `server.js` with `GET /api/health`, JSON 404 for unknown API routes, and an error handler that
  converts malformed JSON → 400 and oversized bodies → 413.
- Created `public/index.html` that calls `/api/health` with `fetch()` and shows the server status.
- Created `vercel.json`, `.gitignore` (excludes `node_modules`, `.env`, `.vercel`), `.env.example`,
  `AGENTS.md`, `README.md`, this log and `RUBRIC_CHECKLIST.md`.
- Added `tests/health.test.js` using Node's built-in test runner (no extra dependency).

Technical decisions:
- **`server.js` exports `app` and only calls `app.listen()` when run directly**
  (`require.main === module`). Vercel imports the exported app as a serverless function; locally,
  `npm start` listens on port 3000; tests start the app on a random port.
- **10 KB JSON body limit** (`express.json({ limit: '10kb' })`): a trip request is well under 1 KB,
  so anything bigger is rejected with HTTP 413.
- **Node's built-in test runner** instead of Jest/Mocha to avoid extra dependencies.

Problem encountered:
- First `npm test` run failed: `node --test tests/` reported `✖ tests ... 'test failed'` because the
  test runner treated the folder path as a file. **Fix:** changed the script to the glob
  `node --test "tests/**/*.test.js"`. Re-run: 2 tests passed. Because globs in `--test` need Node 21+,
  `engines.node` was set to `>=22`.

Local test results (actual):
- `npm test` → 2 passed, 0 failed.
- Manual: `curl localhost:3123/api/health` → `{"status":"ok",...}`; `GET /` → 200;
  `POST` with body `{bad` → `400 {"error":"Malformed JSON",...}`.

Pending (requires developer accounts): create public GitHub repository, push, import into Vercel,
verify public URL and automatic redeploy.

---

## Codex prompts (to be completed by the developer)

The professor requires three successful Codex prompts and one actual error made by Codex.
Suggested real tasks you can do with Codex on this repository (record what actually happens):

| # | Suggested prompt for Codex | Actual result (fill in) | Successful? |
|---|---|---|---|
| 1 | _To be suggested after Stage 2 (e.g., add a test for a validation rule)_ | | |
| 2 | | | |
| 3 | | | |
| Error | Describe a real Codex mistake, how you noticed it and how it was fixed | | |

---

## Stage 1 – GitHub connection (2026-12-20)

- Developer created the public repository https://github.com/ig229-svg/TripPilot.
- Before pushing, verified: repository root is the `Trip Pilot` folder (not the home directory),
  branch `main`, only 12 project files tracked, no `node_modules`, `.env` or secret-like strings.
- `git remote add origin https://github.com/ig229-svg/TripPilot.git` and `git push -u origin main`
  (no force push). `git ls-remote` confirmed `refs/heads/main` = `ae1c1ad`.
- Next: import into Vercel and verify the public URL.

---

## Stage 1 – Vercel verification (2026-12-21 00:50–00:56 UTC)

Production URL: https://trippilot1.vercel.app/ (deployed by the developer through Vercel).

Verified with anonymous `curl` requests (no cookies or login), so the site is publicly accessible:

| Request | Actual result |
|---|---|
| `GET /` | `200 OK`, `text/html`, title "TripPilot – Smart Travel Planner" |
| `GET /api/health` | `200 OK`, `{"status":"ok","app":"TripPilot","time":"2026-12-21T00:50:37.862Z"}` |
| `GET /api/nope` | `404`, `{"error":"Not found",...}` (JSON) |
| `POST /api/health` with body `{bad` | `400`, `{"error":"Malformed JSON",...}` |

Automatic-deployment check:
- Change: `/api/health` now also returns the app `version` (commit `00c0140`), pushed at 00:50:47 UTC.
- **Problem:** after more than 5 minutes, production still returned the old response without `version`.
- **Diagnosis:** GitHub's API showed **zero** deployments and zero commit statuses/check runs for every
  commit (`ae1c1ad`, `8d0eacb`, `00c0140`). A Vercel project connected to a GitHub repository posts
  these on each push, so the Vercel project does not appear to be connected to the repository.
- **Fix required (developer, Vercel dashboard):** Project → Settings → Git → Connect Git Repository →
  `ig229-svg/TripPilot`, production branch `main`. Status: _pending re-test_.

---

## Stage 2 – Server routes (2026-12-21, commit `fdad761`)

Work done:
- `data/destinations.json`: 16 curated destinations. Each has coordinates, image URL, description,
  neighborhoods, 12–13 interest-tagged activities (with best time of day and per-person cost),
  6 dining experiences (2 per price level) and cost data (hotel room rates per style, breakfast,
  local transport, fallback airfare).
- `lib/constants.js` (allowed values + limits), `lib/destinations.js` (public view, daily cost
  estimate, search/filter), `lib/validation.js`, `lib/transport.js`, `lib/budget.js`,
  `lib/itinerary.js`, `lib/plan.js`.
- Routes: `GET /api/options`, `GET /api/destinations` (validated `q`, `region`, `interest`, `style`,
  `maxDaily`, `sort`), `GET /api/destinations/:id`, `POST /api/plan`.

Technical decisions:
- **Whole-dollar math.** Every daily cost is rounded to whole dollars first; category totals are
  sums of daily values; the grand total is the sum of categories. So totals always add up exactly.
- **Seeded random generator** (`seededRandom` in `lib/itinerary.js`): the seed is built from the
  trip inputs, so identical requests give identical itineraries (testable), but changing interests,
  style, dates or travelers changes the plan.
- **Interest scoring:** +10 per matched interest; budget style penalizes activities over $60 and
  favors free ones; luxury favors premium ones.
- **Distance-based transport:** the departure city is geocoded on the server with the free Open-Meteo
  Geocoding API; haversine distance → <50 mi local, <300 mi ground, otherwise airfare
  `150 + 0.13 × miles` (× 0.85 budget, × 2.5 luxury). If geocoding fails, a fallback fare is used and
  the user is told. `TRIPPILOT_OFFLINE=1` disables geocoding in automated tests.
- **Strict validation:** unknown fields rejected; numbers must be JSON numbers (not strings);
  real calendar dates only (`2027-02-30` rejected); city names limited to letters and basic
  punctuation (blocks `<script>`); non-JSON content type → 415.

Problems found while testing:
- The destination query validator returned early on an unknown parameter and did not report the
  other invalid filters. Fixed so all errors are reported together.
- A Tokyo luxury trip with a $3,000 budget had no "shorten the trip" suggestion because even one day
  was over budget. Added a combined "budget style + hostel" suggestion and a warning when
  transportation alone exceeds the budget.

Actual local test results: `npm test` → **51 tests, 51 passed, 0 failed**.

Deployment: pushed to GitHub, but production did not update (GitHub shows no Vercel deployment
for `fdad761`; `/api/destinations` on production returned 404). Waiting for the Vercel ↔ GitHub
connection to be fixed (see Stage 1 verification).

---

## Stage 1 & 2 – Deployment verification (2026-12-21 01:10 UTC)

- **Root cause of the auto-deploy failure:** the Vercel project was connected to a different GitHub
  repository (`ig229-svg/trippilot1`) instead of `ig229-svg/TripPilot`. The developer reconnected the
  correct repository in Vercel → Settings → Git. The production URL `https://trippilot1.vercel.app/`
  was kept.
- **Retest:** bumped `version` to 1.1.0 (commit `b8a96c2`), pushed at 01:09:59 UTC. Production
  `/api/health` returned `"version":"1.1.0"` at 01:10:16 UTC and GitHub showed the Vercel status
  "Deployment has completed". Automatic deployment verified.
- **Stage 2 on production:** 16 deployed tests executed with `curl` (D-01 – D-16 in `TESTING.md`), all
  passed. Geocoding of the departure city works on Vercel ("Newark, NJ" → "Newark, New Jersey,
  United States").

---

## Stage 3 – Core application UI (2026-12-21, commit `f516a81`)

Work done:
- Pages: `index.html` (hero + quick start, highlights, featured destinations, how it works, CTA),
  `planner.html` (5-step form + results), `explore.html` (all destinations, details, price toggle).
- JS (ES modules, no frameworks): `app.js` (API helper, safe `el()` DOM builder, formatting, toasts,
  mobile menu), `cards.js`, `home.js`, `planner.js`, `budget-view.js` (SVG donut chart), `explore.js`.
- `css/styles.css`: white/navy/teal design system, Plus Jakarta Sans, skeleton loaders, responsive
  breakpoints at 1080/860/640/380 px, visible focus rings, reduced-motion support.
- `img/icons.svg` sprite and `favicon.svg`.

Technical decisions:
- **XSS prevention:** every dynamic value is inserted with `textContent` through `el()`; the code never
  assigns user or server data to `innerHTML`.
- **Server-side numbers only:** the browser just displays the server's totals; it does not recalculate.
- **Client checks are a convenience:** `planner.js` sends what the user typed (numbers as numbers, empty
  fields as `null`), so removing an HTML `min` attribute in DevTools lets the request reach the
  server, which rejects it.
- **Suggestion buttons** apply the server's suggested change to the form and regenerate.
- Visual QA used a small headless-Chrome script (DevTools Protocol, kept outside the repository) to take
  screenshots at 1366×860 and 390×844.

Problems found and fixed:
1. Nav "Plan a trip" button text was dark on teal (low contrast): `.nav a` color overrode
   `.btn-primary`. Fixed with a more specific rule.
2. Donut colors: CSS variables do not work reliably in SVG presentation attributes → set via `style`.
3. Server error box was filled but not visible: the page stayed scrolled at the loading skeleton
   (`window.scrollY` = 1509, error box at −1155 px). Cause: the smooth scroll to the skeleton kept running
   and `html { scroll-behavior: smooth }` made `behavior: 'auto'` smooth too. Fixed by removing the
   skeleton scroll and using `behavior: 'instant'` for errors (after fix: scrollY 0, box at 354 px).
4. Explore: the result count overlapped the dark page header (unreadable). Fixed with a controls card.
5. Field misalignment between Departure city and Destination (grid rows stretched) → `align-content: start`.

Deployed verification (production): all pages, CSS, JS modules and icons return 200; planner flow
works end-to-end (D-17); UI shows server rejection (D-18); D-19 – D-22 pass. `npm test`: 51/51.
