# TripPilot – Development Log

Factual record of development to support the individual report. Entries are added as work happens.
Only real events are recorded here.

## AI tools used

- **Claude Code (Claude Opus 5.5)** – used inside VS Code to scaffold and implement the project.
- **Codex** – required by the professor (three successful prompts and one actual Codex error).
  See "Codex usage" below for the exact prompts, results and corrections.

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

## Codex prompts

See "Codex usage" at the end of this file.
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

---

## Stage 4 – Advanced features (2026-12-21)

Implemented in the required order, one commit each:

| Order | Feature | Commit | Main files |
|---|---|---|---|
| 1 | Browser storage: save, view, rename, edit & regenerate, delete | `8196d89` | `public/js/storage.js`, `public/saved.html`, `public/js/saved.js`, `planner.js`, `home.js` |
| 2 | Statistics and interactive charts | `eb318b1` | `public/js/stats-view.js` |
| 3 | Search, filter and sort (server-side) | `f723e83` | `public/js/explore.js` |
| 4 | CSV export | `d049e33` | `public/js/export.js`, `tests/csv.test.js` |
| 5 | Live weather (Open-Meteo, server-side) | `9273879` | `lib/weather.js`, `server.js`, `public/js/weather-view.js`, `tests/weather.test.js` |
| 6 | Automated tests in GitHub Actions (optional) | `89e224a` | `.github/workflows/test.yml` |

Technical decisions:
- **LocalStorage format:** one key `trippilot.savedTrips.v1` holding an array of
  `{ id, name, savedAt, updatedAt, request, plan }`. The request is kept so a trip can be edited and
  regenerated, and the plan so it opens instantly without calling the server. Reading ignores corrupted
  data instead of crashing. A full storage quota or disabled storage gives a readable message. The nav
  badge updates across tabs through the `storage` event.
- **Saved trip names** are user text, so they are shown with `textContent`. Test: renaming a trip to
  `Spring break <b>Lima</b>` displayed the tags literally (`&lt;b&gt;` in the HTML).
- **Statistics** reuse the server's numbers; the browser only derives ratios and extremes from them.
  The bar chart is plain SVG with keyboard-focusable bars.
- **Filtering on the server** (`/api/destinations`) shows validated query handling; an `AbortController`
  cancels outdated requests while typing; filters are mirrored in the URL.
- **CSV:** pure function `buildCsv()` (unit-tested by parsing the CSV back), RFC 4180 quoting,
  formula-injection guard, UTF-8 BOM so Excel shows "Cancún" correctly.
- **Weather:** fetched by the server (4 s timeout, 30-minute in-memory cache). Trip dates are matched
  against the 16-day window: `full`, `partial` or `unavailable`. No forecast is ever invented. Weather is
  requested separately from `/api/plan`, so its failure cannot break the itinerary.

Problems encountered and fixed:
1. **Screenshot script hung** after closing its connection before sending `Browser.close`
   (development tool only). Fixed the order and added a timeout.
2. **Phone layout overflow:** at 390 px the page became wider than the screen once the statistics
   table (min-width 520 px) was added. Grid items default to `min-width: auto`, so the table widened its
   column. Fixed with `min-width: 0` on results grid items; afterwards page width equaled screen width at
   360/390/768 px.
3. **Chart tooltip stale** after toggling a category; it now re-renders the selected day.
4. **Explore filters:** "Lowest daily cost" was cut off on desktop and dropdowns were squeezed on phones;
   adjusted the grid columns.
5. **CSV tests failed** with `SyntaxError: Unexpected token 'export'`: `package.json` had
   `"type": "commonjs"`, so Node treated the browser ES module as CommonJS. Removed the field (Node 22.12+
   detects module syntax) and set `engines.node` to `>=22.12`. Result: 56/56 tests passed.
6. **Misleading weather error:** when the weather request was blocked, the message said "Could not reach
   the TripPilot server". Reworded to "The weather request could not be completed…".
7. **Attribution correction:** the icon sprite comment said the icons were drawn for this project; most
   paths are based on Lucide, so the comment and README now credit Lucide (ISC license).

Actual results:
- `npm test`: **63 passed, 0 failed**. GitHub Actions "Tests" run for `89e224a`: **success**.
- Production tests D-23 – D-34 executed with headless Chrome and curl (see `TESTING.md`). The
  "reopen browser" test restarted the browser process with the same profile.
- Still to be done manually by the developer: real-phone check (D-33), keyboard navigation (D-35).


---

## Stage 5 – Final QA (2026-12-21)

Regression and quality checks (details in `TESTING.md`, section D):
- **Automated:** `npm test` 63/63; GitHub Actions success on every Stage 5 push.
- **API regression on production:** 50 scripted requests. The first run reported 49/50: my own test
  expected 7 results for the search "united", but 8 is correct (6 U.S. destinations plus the United
  Kingdom and the United Arab Emirates). After correcting the expectation: 50/50.
- **Browser audit** of every page and the full flow: no console errors, no broken links or images, no
  missing alt text, labels or button names, and no duplicate ids.
- **Keyboard test** with real key events: logical Tab order, Space toggles interests, Enter submits,
  the mobile menu opens by keyboard.
- **Security:** no secrets in Git history, `npm audit` reports 0 vulnerabilities, XSS attempts
  rejected or shown as text, and both GitHub and Vercel are public without login.

Problems found and fixed in Stage 5:
1. **No Content-Security-Policy** on pages → added a CSP in `server.js` (`script-src 'self'`,
   `connect-src 'self'`, fonts from Google, images from Unsplash). Verified: no CSP violations in the
   console.
2. **Heading levels skipped** on every page (footer `h4` directly after `h2`; Explore cards `h3` after
   the page `h1`) → footer titles are now `h2`; Explore has a visually hidden `h2`.
3. **Contrast:** white text on the teal buttons was 3.74:1 (WCAG AA needs 4.5:1) → buttons and section
   labels use the darker teal (5.21:1). The first version of this fix made the hero label dark on a
   dark photo; I noticed it in a screenshot and gave the hero label its own light color.
4. **Requirement gap:** each day must list "suggested attractions". They were only visible as activity
   titles, so a "Suggested attractions:" line was added to every day card.

Final production check: commit `728beb0` deployed automatically (GitHub status "Deployment has
completed"), and the new stylesheet is served by https://trippilot1.vercel.app/.

---

## Prompts used during development (Claude Code)

The developer's own prompts to Claude Code in VS Code, in order (summarized):
1. **Master prompt:** "TripPilot – Full-Stack Web Application Development". The full specification:
   stack, rules, design, sections, validation, stages, testing, documentation, report and demo.
2. "Connect the existing local TripPilot repository to … GitHub … verify that the Git repository root is
   the Trip Pilot project folder and not my Windows home directory … Do not force-push."
3. "Complete the Stage 1 verification … make a small meaningful change … verify that Vercel
   automatically redeploys … proceed directly to Stage 2."
4. "Vercel was incorrectly connected to ig229-svg/trippilot1 instead of ig229-svg/TripPilot … verify
   automatic deployment … proceed to Stage 3."
5. "Stage 3 confirmed. Please proceed with Stage 4" (saved trips, statistics, search and filter, CSV,
   weather).
6. "Stage 4 confirmed. Please proceed with Stages 5 and 6" (final QA and submission preparation).

### A real AI mistake caught during development (Claude Code, not Codex)

At the start of Stage 4, the Claude Code agent's own headless-Chrome screenshot helper (a development
tool kept outside the repository) **hung** and had to be stopped. It closed its DevTools connection
before sending the `Browser.close` command, so the script waited forever. Diagnosed from the stuck
background task; fixed by sending `Browser.close` first, with a timeout. In Stage 5, the agent also
wrote a production check script (outside the repository) with a wrong expected value (7 instead of 8 results for "united"); the
failing run revealed it and the expectation was corrected. These are **Claude** errors. The
professor's requirement asks for a **Codex** error, which must come from your own Codex session
(below).

---

## Codex usage

### Task 1 – Weather forecast coverage (2026-12-20, New York)

Exact prompt

> You are working on my university final project, TripPilot, which is already developed and deployed.
>
> Before making any changes, read AGENTS.md, README.md, TESTING.md, and docs/CODEX_TASKS.md.
>
> Follow all existing project requirements and execute only the first task in docs/CODEX_TASKS.md.
>
> Preserve all existing functionality, run the appropriate tests, and document your actual changes, results, and any errors encountered.
>
> Do not fabricate test results or errors. Commit and push the changes once verified, and confirm that the Vercel deployment remains functional.
>
> Stop after completing Task 1 and provide a detailed summary.

Added four direct tests in `tests/coverage.test.js` using a simulated 16-day forecast starting
today in UTC. No application code changed. Reviewed the file and checked the returned dates
and status for each trip.

| Trip | Verified result |
|---|---|
| Day 1 only | Full coverage of day 1 |
| Days 14–16 | Full coverage through the last forecast date |
| Days 16–18 | Partial coverage, exactly one covered day (day 16) |
| Day 17 only | Unavailable, empty days array |

Local verification succeeded. `npm test` passed 63/63 before and 67/67 after the change,
with zero failures or skips. No Codex error occurred during implementation or local testing.

#### Deployment verification and Codex error

[GitHub Actions](https://github.com/ig229-svg/TripPilot/actions/runs/50714057142) passed for
`4f56e72` and Vercel reported deployment complete. The homepage, health endpoint and destination
list returned HTTP 200. The list reported 16 destinations.

During verification Codex called `Substring(0,100)` on the short health response. PowerShell
reported "Index and length must refer to a location within the string." The HTTP request
succeeded, but the command failed to display its body. Codex reran the check using the full
response and parsed the JSON to confirm `status` was `ok`. No application fix was needed.

### Task 2 – Document the itinerary request

Exact prompt

```text
Task 1 is confirmed. Please proceed with Task 2 only.

Read `public/js/planner.js` (`generate()`), `public/js/app.js` (`api()`), `server.js` (`app.post('/api/plan')`), `lib/validation.js` (`validatePlanInput`), `lib/transport.js`, `lib/itinerary.js` and `lib/plan.js`.

Add a section titled "Request flow" to README.md that explains, in eight numbered steps, what happens from clicking "Generate itinerary" until the results are displayed.

Name the actual file and function responsible for each step and explain the HTTP error status codes 400, 413 and 415.

Add a Mermaid sequenceDiagram with Browser, Express server, validation and Open-Meteo Geocoding.

Requirements:
- Verify that every referenced file and function actually exists.
- Do not change application code.
- Preserve all Task 1 changes.
- Run npm test and confirm all 67 existing tests still pass.
- Record my exact prompt, your changes, verification results and any genuine errors in DEVELOPMENT_LOG.md.
- Commit and push the changes.
- Verify GitHub Actions and Vercel deployment.
- Verify the Mermaid diagram on GitHub if possible; otherwise identify this as a manual verification step.

Stop after Task 2 and provide a detailed summary suitable for my university project submission.
```

Added eight steps and a Mermaid sequence diagram under **Request flow** in `README.md`.
Traced the submit listener through server validation, geocoding, itinerary and budget
calculations, and rendering. Explained the two causes of HTTP 400 and the 413 and 415 responses.

Before and after the README edit, `npm test` passed all 67 tests with zero failures or skips,
including the four Task 1 cases. No application or test files changed.

**Codex verification error.** The first PowerShell check stopped with `Step count`. I used
`.Split()` with a heading string that Windows PowerShell treated as individual separator
characters, truncating the section. I switched to `-split` with the complete heading.
The corrected check found steps 1 through 8 and verified the named project functions and
class against their source files. Git also warned about automatic LF to CRLF conversion.

#### Published verification

For [commit ffbdf51](https://github.com/ig229-svg/TripPilot/blob/ffbdf51/README.md#request-flow),
headless Chrome confirmed that GitHub rendered the Mermaid diagram as an SVG containing the
error branches, geocoding lookup and successful response.
[GitHub Actions](https://github.com/ig229-svg/TripPilot/actions/runs/50714835990) passed and
Vercel reported deployment complete. The homepage, planner and health endpoint returned HTTP 200.
Health reported TripPilot 1.2.0 with status `ok`. A live JSON `POST /api/plan` for two travelers
from Newark to Rome returned HTTP 200, three itinerary days and an estimated total of $2,454.

### Task 3 - Server validation tests

Exact prompt

```text
Task 2 is confirmed. Please proceed with Task 3, the final Codex task.

In tests/api.test.js, use the existing helpers in tests/helpers.js (validTrip, postPlan, futureDate) and the existing expectRejected helper to add tests for these four validation scenarios:

1. Travelers sent as the string "2" must be rejected with HTTP 400 for the travelers field.
2. A start date more than 730 days in the future must be rejected with HTTP 400 for startDate.
3. Sending both days: 3 and an endDate that creates a 10-day trip must be rejected with HTTP 400 for endDate.
4. Interests containing a number, [5], must be rejected with HTTP 400 for interests.

Requirements:
- Do not change lib/validation.js or other application code.
- Preserve all Task 1 and Task 2 changes.
- Run npm test. The expected total is 71 passing tests.
- Temporarily change one expected field name to confirm the corresponding test fails, then restore it and rerun the complete test suite. Document this as intentional test verification, not an accidental Codex error.
- Record my exact prompt, implementation, actual test results and any genuine errors in DEVELOPMENT_LOG.md.
- Update relevant testing documentation.
- Commit and push the changes.
- Verify GitHub Actions and Vercel production deployment.
- Confirm the working directory is clean.

After completing Task 3, provide a consolidated final summary of all three Codex tasks, including the exact prompts, files changed, test results, genuine errors and corrections, GitHub commits, and deployment verification.

Review the professor's original requirements in AGENTS.md and identify any remaining submission requirements. Do not fabricate evidence or mark unfinished requirements as completed.

Do not implement any additional features. Stop after completing the final verification and summary.
```

Added four cases in `tests/api.test.js`. Each uses `validTrip()` and `expectRejected()`,
which calls `postPlan()` and checks HTTP 400, "Validation failed" and the specific field.
The server rejected the string "2" for `travelers`, `futureDate(731)` for `startDate`,
three days with dates from `futureDate(10)` through `futureDate(19)` for `endDate`,
and [5] for `interests`. No application code or earlier tests changed.

Local `npm test` passed 67/67 before and 71/71 after adding the cases. For intentional
verification I changed only the first new test's expected field to `budget` and ran
`node --test --test-name-pattern="travelers as a string" tests/api.test.js`.
The single test failed as intended (exit 1) with this assertion:

```text
expected an error for budget: [{"field":"travelers","message":"Number of travelers must be a whole number."}]
```

I restored `travelers` and reran the full suite. All 71 passed with zero failures or skips.
This deliberate failure verified the field assertion. No accidental Task 3 implementation
or test errors occurred. Git warned about Windows line-ending conversion.

Updated the current test totals and reconciled the D-series summary against its 36 rows
(35 passing, one pending). No historical test outcomes changed.

**Genuine verification errors.** My PowerShell command to count tests by file failed with
`$(subexpression) is missing the closing ')'.` A broad search for `test(` then counted a
regular expression in `tests/logic.test.js` as a fourteenth test. Restricting the search to
`^test(` found 13 declarations there, confirmed by running that file (13/13). The six file
counts total 71. Neither issue affected the tests or the server.
