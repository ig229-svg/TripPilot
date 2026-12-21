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

Files: `tests/health.test.js` (2), `tests/api.test.js` (36: validation and routes), `tests/logic.test.js` (13: itinerary and budget math).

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

D-17 – D-22 were executed on 2026-12-21 against the deployment of commit `f516a81`.

| Test ID | Feature under test | Test steps | Expected result | Actual result | Status | Fix and retest notes |
|---|---|---|---|---|---|---|
| D-17 | Planner form → server → results | On the live site, open `/planner.html?destination=barcelona`, enter departure city Chicago, add the Beaches interest, click Generate itinerary | Itinerary and budget displayed | Headless Chrome (automated via DevTools Protocol) on production, 2026-12-21: banner "5 days in Barcelona", 5 day cards, total $3,378, departure resolved to "Chicago, Illinois, United States"; budget chart and over-budget suggestions displayed | Pass | |
| D-18 | Server rejection shown in UI | On the live planner, remove the `min` attribute of Number of travelers (DevTools → Elements), enter 0, click Generate itinerary | Browser check bypassed; server returns 400; UI shows a readable error | Network: `POST /api/plan` → 400. Error box: "The server could not create this plan: Number of travelers must be between 1 and 20." and the same message under the travelers field | Pass | First local run: the error box was filled but the page stayed scrolled down at the loading area (a smooth scroll to the skeleton overrode the scroll to the error). Fixed in `planner.js` (removed loading scroll; instant scroll to errors). Retest passed locally and on production. |
| D-19 | Invalid traveler count | `POST /api/plan` with `travelers: 0` (curl, production) | 400 | 400 "Number of travelers must be between 1 and 20." | Pass | |
| D-20 | Invalid dates / duration | `days: 45`; `startDate: 2025-01-01` (curl, production) | 400 for each | 400 "Trip duration must be between 1 and 30 days."; 400 "Start date cannot be in the past." | Pass | |
| D-21 | Invalid interest / accommodation / style / destination | `interests: ["hacking"]`, `accommodation: "castle"`, `style: "cheap"`, `destination: "atlantis"` (curl, production) | 400 for each | 400 for all four with the allowed values listed | Pass | |
| D-22 | Oversized text field | `departureCity` of 200 characters (curl, production) | 400 "at most 60 characters" | 400 "Departure city must be at most 60 characters." | Pass | |
| D-23 | Save trip | Generate a plan → Save | Trip appears in Saved Trips | | Pending | |
| D-24 | Restore after refresh | Save a trip, refresh the page | Trip still listed | | Pending | |
| D-25 | Restore after reopening browser | Save, close the browser fully, reopen site | Trip still listed | | Pending | |
| D-26 | Rename saved trip | Rename a saved trip | New name shown after refresh | | Pending | |
| D-27 | Delete saved trip | Delete a saved trip | Removed after refresh | | Pending | |
| D-28 | Edit & regenerate | Open saved trip → edit preferences → regenerate | New plan reflects changes | | Pending | |
| D-29 | Explore search & filters (UI) | Type a name; choose region, interest, style and max cost | List updates correctly | | Pending | |
| D-30 | CSV export | Download CSV, open in Excel/Sheets | Rows match itinerary and budget | | Pending | |
| D-31 | Weather retrieval | Plan a trip starting within 16 days | Forecast shown in °F | | Pending | |
| D-32 | Weather outside forecast window / failure | Plan a trip > 16 days ahead; call `/api/weather?destination=atlantis` | Clear "not available yet" message; 400 JSON; itinerary still works | | Pending | |
| D-33 | Phone layout (every page) | DevTools device toolbar (iPhone) and a real phone | No horizontal scrolling; readable | Partial: automated headless-Chrome screenshots at 390×844 of Home (incl. open mobile menu), Planner results and Explore looked correct. Real phone not yet tested. | Pending | Explore count text was unreadable on the dark header; fixed by adding the controls card (Stage 3). |
| D-34 | Laptop layout | 1366×768 and 1920×1080 | Layout correct | | Pending | |
| D-35 | Navigation & keyboard | Click every nav link/button; Tab through the planner | All work; focus visible | | Pending | |
