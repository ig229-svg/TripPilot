# TripPilot – Testing

- **Deployed application:** https://trippilot1.vercel.app/
- **Local automated tests:** `npm test` (Node built-in test runner; files in `tests/`)
- **Deployed tests:** run against the live Vercel site using `curl`, the browser, and browser DevTools.

Status values: **Pass** (executed and matched the expected result) · **Fail** · **Pending** (not yet executed).
Only tests that were actually executed are marked Pass or Fail.

## A. Local automated tests

| Date (UTC) | Command | Actual result |
|---|---|---|
| 2026-12-21 | `npm test` (commit `b8a96c2`) | 51 tests, 51 passed, 0 failed |
| 2026-12-21 | `npm test` (commit `89e224a`) | 63 tests, 63 passed, 0 failed |
| 2026-12-21 | GitHub Actions "Tests" workflow on push of `89e224a` ([run](https://github.com/ig229-svg/TripPilot/actions/runs/50709161583)) | completed, conclusion: success |

Files: `tests/health.test.js` (2), `tests/api.test.js` (36: validation and routes), `tests/logic.test.js` (13: itinerary and budget math), `tests/csv.test.js` (5: CSV export matches the plan), `tests/weather.test.js` (7: weather route with a mocked Open-Meteo, including failure → 503).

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

D-17 – D-22 were executed on 2026-12-21 against the deployment of commit `f516a81`; D-23 – D-34 against `89e224a` (Stage 4).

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
| D-25 | Restore after reopening browser | Close the browser process completely, start a new one with the same profile, open Saved trips | Trips still listed | After restart both trips were still listed | Pass | Automated restart of headless Chrome; developer should repeat with a normal browser window (see checklist). |
| D-26 | Rename saved trip | Rename the first card, then reload | New name kept after reload | First card (the Tokyo trip) renamed to "Paris honeymoon"; name kept after reload | Pass | Test name text was arbitrary. |
| D-27 | Delete saved trip | Delete a trip (confirm), reload | Trip removed; badge updates | After delete + reload only "Paris honeymoon" remained; badge "1" | Pass | |
| D-28 | Edit & regenerate | Saved trips → Edit & regenerate → choose Luxury → Generate → Update saved trip | Saved trip now has the new plan | Stored trip changed to style `luxury`, total $9,316 (other trip unchanged: standard, $2,979) | Pass | |
| D-29 | Explore search & filters (UI) | Search "japan"; open `?region=Latin America&interest=beaches`; `?style=budget&maxDaily=120&sort=cost`; search "zzzz" | Correct results each time; empty state for no match | "japan" → Tokyo; Latin America + Beaches → Lima, Cancún; budget ≤ $120 sorted → Lima, Seoul, Tokyo, Cusco, Rome; "zzzz" → "No destinations match" | Pass | |
| D-30 | CSV export | Click Download CSV on the Paris plan; compare file with the screen | File downloads; totals match the UI | File `trippilot-paris-2026-12-25.csv`; row `Total estimated cost,2979,...` matches UI total $2,979; UTF-8 BOM bytes `EF BB BF` (checked locally) | Pass | Developer should also open a CSV in Excel/Google Sheets (checklist). |
| D-31 | Weather retrieval | Plan a trip starting 5 days ahead | Forecast in °F for every trip day | "Forecast available for all 4 trip days.", 4 forecast cards, chips on day cards | Pass | |
| D-32 | Weather outside window / failure | (a) Tokyo trip 60 days ahead; (b) block `/api/weather` in the browser; (c) invalid weather queries with curl | (a) clear "not available yet" message; (b) warning + itinerary still shown; (c) 400 | (a) "Forecasts are only available up to 16 days ahead (through 2027-01-05)… not available yet"; (b) "Weather is temporarily unavailable. Your itinerary and budget are not affected." with 3 day cards shown; (c) 400 for unsupported destination, missing destination, 2027-02-30, days=99, unknown parameter | Pass | Server-side Open-Meteo failure (503) is covered by the automated test in `tests/weather.test.js`. |
| D-33 | Phone layout (every page) | Automated: load every page at 360×740, 390×844 and 768×1024 and compare page width with screen width. Manual: real phone | No horizontal scrolling; readable | Automated on production: page width equals screen width on all 4 pages at all 3 sizes (12 checks). Real phone: not yet tested | Pending | Fixed during Stage 4: the statistics table widened the page on phones (grid `min-width: 0`). Mark Pass after the real-phone check. |
| D-34 | Laptop layout | Automated at 1366×768 and 1920×1080 on every page | Layout correct, no horizontal scrolling | Automated on production: no horizontal overflow on all 4 pages at both sizes; screenshots reviewed at 1366 px | Pass | |
| D-35 | Navigation & keyboard | Click every nav link/button; Tab through the planner | All work; focus visible | | Pending | To be executed manually by the developer. |
| D-36 | Automated tests in CI | Push to GitHub; open the Actions tab | "Tests" workflow passes | Run for `89e224a`: success | Pass | |
