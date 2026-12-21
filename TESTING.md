# TripPilot – Testing

- **Deployed application:** https://trippilot1.vercel.app/
- **Local automated tests:** `npm test` (Node built-in test runner; files in `tests/`)
- **Deployed tests:** run against the live Vercel site using `curl`, the browser, and browser DevTools.

Status values: **Pass** (executed and matched the expected result) · **Fail** · **Pending** (not yet executed).

**Summary:** 36 deployed/UI tests (D-01 – D-36) with 36 Pass, 0 Fail and 0 Pending, plus 14 Stage 5 regression checks (S-01 – S-14), all Pass. 71 automated tests pass.
Only tests that were actually executed are marked Pass or Fail.

## A. Local automated tests

| Date (UTC) | Command | Actual result |
|---|---|---|
| 2026-12-21 | `npm test` (commit `b8a96c2`) | 51 tests, 51 passed, 0 failed |
| 2026-12-21 | `npm test` (commit `89e224a`) | 63 tests, 63 passed, 0 failed |
| 2026-12-21 | GitHub Actions "Tests" workflow on push of `89e224a` ([run](https://github.com/ig229-svg/TripPilot/actions/runs/50709161583)) | completed, conclusion: success |

Codex checks (2026-12-21 UTC)

- Task 1 added four forecast boundary tests (63 to 67 passing). Task 2 retained 67 passing.
- Task 3 added four HTTP 400 checks for a string traveler count, a start 731 days ahead,
  three days conflicting with ten inclusive dates, and a numeric interest. All 71 tests passed.
- Intentional check: expecting `budget` instead of `travelers` failed the targeted test.
  After restoring `travelers`, `npm test` passed 71/71 with zero skips.

Files: `tests/coverage.test.js` (4), `tests/health.test.js` (2), `tests/api.test.js` (40: validation and routes), `tests/logic.test.js` (13: itinerary and budget math), `tests/csv.test.js` (5: CSV export matches the plan), `tests/weather.test.js` (7: weather route with a mocked Open-Meteo, including failure → 503).

## B. Tests executed on the deployed Vercel application

Execution environment for D-01 – D-16: `curl` from the developer's Windows machine against `https://trippilot1.vercel.app`, 2026-12-21 ~01:10 UTC, deployment of commit `b8a96c2`.
`<FUTURE>` = a start date 60 days ahead.

| Test ID | Feature under test | Test steps | Expected result | Actual result | Status | Fix and retest notes |
|---|---|---|---|---|---|---|
| D-01 | Automatic Vercel redeployment | Change `version` to 1.1.0, commit, `git push`, poll `/api/health` | New version live without manual action | Pushed 01:09:59 UTC; `/api/health` returned `"version":"1.1.0"` at 01:10:16 UTC; GitHub commit status "Deployment has completed" | Pass | First attempt (commit `00c0140`) failed: Vercel was connected to the wrong repository (`ig229-svg/trippilot1`). Developer reconnected `ig229-svg/TripPilot`; retest passed. |
| D-02 | Server health | `GET /api/health` | 200, `status: ok` | 200 `{"status":"ok","app":"TripPilot","version":"1.1.0",...}` | Pass | |
| D-03 | Form options | `GET /api/options` | 200 with interests, accommodations, styles | 200 with all 10 interests | Pass | |
| D-04 | Destination list | `GET /api/destinations` | 200, 16 destinations | 200, `"count":16` | Pass | |
| D-05 | Destination search | `GET /api/destinations?q=peru` | Lima and Cusco only | 200, `"count":2` (Lima, Cusco) | Pass | |
| D-06 | Destination filtering | `GET /api/destinations?region=Europe&interest=culture&style=budget&maxDaily=150&sort=cost` | European culture destinations ≤ $150/day budget, cheapest first | 200, `"count":2`, Rome first | Pass | |
| D-07 | Single destination / unsupported id | `GET /api/destinations/cusco`, `GET /api/destinations/atlantis` | 200 for Cusco, 404 JSON for Atlantis | 200; 404 `{"error":"Not found","message":"That destination is not supported."}` | Pass | |
| D-08 | Invalid filters | `GET /api/destinations?region=Mars&maxDaily=abc` | 400 with details for both fields | 400 `"Invalid query"`, details for `region` and `maxDaily` | Pass | |
| D-09 | Valid trip generation | `POST /api/plan` Newark → Rome, `<FUTURE>`, 5 days, $5,000, 2 travelers, hotel, standard, food + culture | 200 with 5-day itinerary and budget | 200; departure resolved to "Newark, New Jersey, United States"; 5 days; flight estimate for 4,288 mi | Pass | |
| D-10 | Budget calculation accuracy | Sum the six categories of D-09's response | Sum equals total | Total 3224, sum of categories 3224 | Pass | |
| D-11 | Insufficient budget warning | `POST /api/plan` LA → Tokyo, 8 days, $3,000, 3 travelers, resort, luxury | 200 with `overBudget: true`, error warning, suggestions | `overBudget: true`; warnings `error, warning, info`; 5 suggestions | Pass | |
| D-12 | Empty input | `POST /api/plan` with `{}` | 400 listing every required field | 400 `"Validation failed"` listing all 9 required fields | Pass | |
| D-13 | Malformed JSON | `POST /api/plan` with body `{"budget":` | 400 Malformed JSON | 400 `{"error":"Malformed JSON",...}` | Pass | |
| D-14 | Negative budget | Valid trip with `"budget": -50` | 400 for `budget` | 400 "Budget must be greater than zero." | Pass | |
| D-15 | Oversized request body | 20 KB JSON body | 413 | 413 `{"error":"Payload too large",...}` | Pass | |
| D-16 | Wrong content type | `POST /api/plan` with `Content-Type: text/plain` | 415 | 415 `"Unsupported media type"` | Pass | |

## C. User-interface and feature tests

The earlier checks for D-17 – D-22 were executed on 2026-12-21 against the deployment of commit `f516a81`; D-23 – D-34 against `89e224a` (Stage 4). The student’s physical-device session is documented separately below.

| Test ID | Feature under test | Test steps | Expected result | Actual result | Status | Fix and retest notes |
|---|---|---|---|---|---|---|
| D-17 | Planner form → server → results | On the live site, open `/planner.html?destination=barcelona`, enter departure city Chicago, add the Beaches interest, click Generate itinerary | Itinerary and budget displayed | Headless Chrome (automated via DevTools Protocol) on production, 2026-12-21: banner "5 days in Barcelona", 5 day cards, total $3,378, departure resolved to "Chicago, Illinois, United States"; budget chart and over-budget suggestions displayed | Pass | |
| D-18 | Server rejection shown in UI | On the live planner, remove the `min` attribute of Number of travelers (DevTools → Elements), enter 0, click Generate itinerary | Browser check bypassed; server returns 400; UI shows a readable error | Network: `POST /api/plan` → 400. Error box: "The server could not create this plan: Number of travelers must be between 1 and 20." and the same message under the travelers field | Pass | First local run: the error box was filled but the page stayed scrolled down at the loading area (a smooth scroll to the skeleton overrode the scroll to the error). Fixed in `planner.js` (removed loading scroll; instant scroll to errors). Retest passed locally and on production. |
| D-19 | Invalid traveler count | `POST /api/plan` with `travelers: 0` (curl, production) | 400 | 400 "Number of travelers must be between 1 and 20." | Pass | |
| D-20 | Invalid dates / duration | `days: 45`; `startDate: 2025-01-01` (curl, production) | 400 for each | 400 "Trip duration must be between 1 and 30 days."; 400 "Start date cannot be in the past." | Pass | |
| D-21 | Invalid interest / accommodation / style / destination | `interests: ["hacking"]`, `accommodation: "castle"`, `style: "cheap"`, `destination: "atlantis"` (curl, production) | 400 for each | 400 for all four with the allowed values listed | Pass | |
| D-22 | Oversized text field | `departureCity` of 200 characters (curl, production) | 400 "at most 60 characters" | 400 "Departure city must be at most 60 characters." | Pass | |
| D-23 | Save trip | Generate Newark → Paris (4 days, starting 5 days ahead), click Save trip | Button changes to saved state; nav badge shows 1 | Headless Chrome on production (automated via the DevTools Protocol), 2026-12-21 ~01:45 UTC, deployment of `89e224a`: button "Saved · view all", badge "1" | Pass | |
| D-24 | Restore after refresh | Save a second trip (Seattle → Tokyo), open/refresh Saved trips | Both trips listed | Saved page listed "5-day trip to Tokyo · Feb 2027" and "4-day trip to Paris · Dec 2026" | Pass | |
| D-25 | Restore after reopening browser | Close the browser process completely, start a new one with the same profile, open Saved trips | Trips still listed | After restart both trips were still listed | Pass | Automated restart of headless Chrome; the student also confirmed persistence on the iPhone (D-33). |
| D-26 | Rename saved trip | Rename the first card, then reload | New name kept after reload | First card (the Tokyo trip) renamed to "Paris honeymoon"; name kept after reload | Pass | Test name text was arbitrary. |
| D-27 | Delete saved trip | Delete a trip (confirm), reload | Trip removed; badge updates | After delete + reload only "Paris honeymoon" remained; badge "1" | Pass | |
| D-28 | Edit & regenerate | Saved trips → Edit & regenerate → choose Luxury → Generate → Update saved trip | Saved trip now has the new plan | Stored trip changed to style `luxury`, total $9,316 (other trip unchanged: standard, $2,979) | Pass | |
| D-29 | Explore search & filters (UI) | Search "japan"; open `?region=Latin America&interest=beaches`; `?style=budget&maxDaily=120&sort=cost`; search "zzzz" | Correct results each time; empty state for no match | "japan" → Tokyo; Latin America + Beaches → Lima, Cancún; budget ≤ $120 sorted → Lima, Seoul, Tokyo, Cusco, Rome; "zzzz" → "No destinations match" | Pass | |
| D-30 | CSV export | Click Download CSV on the Paris plan; compare file with the screen | File downloads; totals match the UI | File `trippilot-paris-2026-12-25.csv`; row `Total estimated cost,2979,...` matches UI total $2,979; UTF-8 BOM bytes `EF BB BF` (checked locally) | Pass | Developer should also open a CSV in Excel/Google Sheets (checklist). |
| D-31 | Weather retrieval | Plan a trip starting 5 days ahead | Forecast in °F for every trip day | "Forecast available for all 4 trip days.", 4 forecast cards, chips on day cards | Pass | |
| D-32 | Weather outside window / failure | (a) Tokyo trip 60 days ahead; (b) block `/api/weather` in the browser; (c) invalid weather queries with curl | (a) clear "not available yet" message; (b) warning + itinerary still shown; (c) 400 | (a) "Forecasts are only available up to 16 days ahead (through 2027-01-05)… not available yet"; (b) "Weather is temporarily unavailable. Your itinerary and budget are not affected." with 3 day cards shown; (c) 400 for unsupported destination, missing destination, 2027-02-30, days=99, unknown parameter | Pass | Server-side Open-Meteo failure (503) is covered by the automated test in `tests/weather.test.js`. |
| D-33 | Mobile layout and functionality | Check all four pages at 360×740, 390×844 and 768×1024 and on a physical phone | Readable pages without horizontal scrolling and working mobile navigation | Page width matched screen width in all 12 automated production checks. Israel Gutierrez also tested all four pages and mobile navigation on an iPhone 15 Pro Max on December 20, 2026. | Pass | Stage 4 fixed statistics table overflow with `min-width: 0`. See the student’s results below. |
| D-34 | Laptop layout | Automated at 1366×768 and 1920×1080 on every page | Layout correct, no horizontal scrolling | Automated on production: no horizontal overflow on all 4 pages at both sizes; screenshots reviewed at 1366 px | Pass | |
| D-35 | Navigation & keyboard | Real key events (DevTools Protocol `Input.dispatchKeyEvent`) on the local build of `d65de94`: Tab through the planner, Space on an interest, Enter to submit; on 390 px, Tab to the menu button and press Enter. All nav links checked by the link audit (S-05) | Logical tab order, visible focus, form usable by keyboard, menu opens | Order: Skip link → logo → Home → Explore → Saved trips → Plan a trip → departure city → destination → duration toggle → dates → days → travelers → budget → accommodation → style → interests. Space checked "adventure"; Enter generated 5 days and moved focus to the results; mobile menu opened (`aria-expanded=true`). Inputs show focus with a teal border and glow | Pass | Developer can repeat in a normal browser for the demo. |
| D-36 | Automated tests in CI | Push to GitHub; open the Actions tab | "Tests" workflow passes | Run for `89e224a`: success | Pass | |


### D-33 physical-device results

**Israel Gutierrez performed these tests manually on December 20, 2026, using a physical iPhone 15 Pro Max.**
Codex documented the student’s results. The student recorded the session and extracted screenshots for the individual report.

- Home, Planner, Explore and Saved Trips passed the responsive layout and mobile navigation checks.
- Itinerary generation, budget calculations, interactive statistics and charts, weather forecasts and CSV export passed.
- The student confirmed that destination search and filters worked and that trips could be saved, renamed and deleted.
- After closing and reopening the browser, the student confirmed that saved trips were still available.

These results count as one D-33 pass. The individual checks are not additional test cases.

## D. Stage 5 – Final regression and quality assurance (2026-12-21)

Run against the production deployment unless stated otherwise. Commits: `d65de94`, `1d7368d` and `728beb0` (QA fixes).

| Test ID | Area | Test steps | Expected result | Actual result | Status | Fix and retest notes |
|---|---|---|---|---|---|---|
| S-01 | Automated test suite | `npm test` locally; GitHub Actions on push | All pass | 63/63 passed locally; GitHub Actions success for `4678eea`, `d65de94`, `1d7368d`, `728beb0` | Pass | |
| S-02 | API regression (50 requests) | Scripted `fetch` against https://trippilot1.vercel.app covering every route: health, options, destinations (list, id, 404, search, filters, invalid sort, 51-char search, `<script>` search, repeated parameter), plan (valid, endDate, 1-day, 30-day, 20 travelers, over budget) and 30 invalid inputs (empty, malformed, array, null, text/plain → 415, 12 KB → 413, long city, HTML in city, budget −1/0/string/2,000,000, travelers 0/21/1.5, days 0/31, days vs endDate mismatch, endDate before start, past date, month 13, > 2 years ahead, unsupported destination, invalid interest, empty interests, invalid accommodation and style, unknown field), weather (valid, beyond window, invalid destination, days=0) | Every response has the expected status and content | First run: 49/50. The failing case was a mistake in the test: "united" matches 8 destinations (6 U.S. + United Kingdom + United Arab Emirates), not 7. Expectation corrected; rerun **50/50** | Pass | Test-script error, not an application bug. |
| S-03 | Calculation accuracy | In S-02, check that the categories sum to the total; 1-day trip has $0 lodging; 20 travelers in an apartment use 5 units | All true | All true | Pass | Also covered by `tests/logic.test.js` and `tests/csv.test.js`. |
| S-04 | Browser console and CSP | Load all 4 pages and the full planner flow in Chrome; collect console messages | No errors; no CSP violations | No console messages at all on any page or flow | Pass | |
| S-05 | Broken links and images | Audit every `<a href>` (same-origin links fetched) and every `<img>` on all pages | No broken links or images | 0 broken links (home 15, explore 25, saved 9–11, planner 9 links); 0 broken images | Pass | |
| S-06 | Accessibility checks | Per page: `lang`, one `h1`, heading order, alt on images, names for links/buttons, labels for inputs, duplicate ids; contrast ratios computed | No issues | First run: heading-level skips on every page (footer `h4` after `h2`; Explore cards `h3` after `h1`); white on teal buttons 3.74:1 (below 4.5:1). After fixes: 0 skips, 0 missing alt/names/labels, 0 duplicate ids; button contrast 5.21:1 | Pass | Fixed in `d65de94`, `1d7368d`, `728beb0`. |
| S-07 | Security headers | Read response headers of `/` and `/api/health` | nosniff, frame DENY, referrer policy, CSP, no `X-Powered-By` | All present after `d65de94`; CSP `default-src 'self'; script-src 'self'; …` | Pass | CSP added in Stage 5. |
| S-08 | XSS | (a) `<img src=x onerror=alert(1)>` as departure city; (b) `<script>` in search; (c) trip renamed to `Spring break <b>Lima</b>` | (a), (b) rejected with 400; (c) shown as plain text | (a) 400; (b) 400; (c) shown literally (Stage 4) | Pass | All dynamic text uses `textContent`; CSP blocks inline scripts. |
| S-09 | Secrets and credentials | Search tracked files and the full Git history for keys, passwords, tokens, `.env` | None | No sensitive files tracked; no secret-like strings in history; `.env` ignored; app uses no keys | Pass | |
| S-10 | Dependencies | `npm audit --omit=dev` | 0 vulnerabilities | found 0 vulnerabilities (1 runtime dependency: express) | Pass | |
| S-11 | Public access | Anonymous requests to GitHub and Vercel | Both public | GitHub page 200, API `private: false, visibility: public`; Vercel site 200 without login | Pass | |
| S-12 | Responsive regression | Page width vs. screen width for all pages at 360×740 and 1366×768 on production | No horizontal scroll | Equal at both sizes on all 4 pages | Pass | |
| S-13 | Full flow regression | Production: Chicago → Barcelona, 4 days from 4 days ahead → save → CSV → weather | Everything works | 4 days with "Suggested attractions" lines, weather "all 4 trip days", saved, CSV 76 rows, chart 4 bars | Pass | |
| S-14 | Automatic redeploy (final) | Push `728beb0`, check production | New version live | GitHub status for `728beb0`: "Deployment has completed"; production `styles.css` contains the new rule; GitHub Actions success for `d65de94`, `1d7368d`, `728beb0` | Pass | |
