# TripPilot – Rubric Checklist

Status legend: ✅ done with evidence · 🟡 needs developer action · ⬜ not started · 👤 personal involvement required

- **Live app:** https://trippilot1.vercel.app/
- **Repository:** https://github.com/ig229-svg/TripPilot
- **Last updated:** 2026-12-21 (including student mobile testing)

## 1. Grading categories

| Category | Points | Professor's requirements | Status | Evidence / files | Remaining work | Manual verification |
|---|---|---|---|---|---|---|
| Working application | 30 | Public Vercel app; Express server with meaningful logic; rejects empty, malformed and oversized input; front end shows errors | ✅ | Live URL; `server.js`, `lib/`; TESTING D-01 – D-22, S-02 (50/50 API checks), S-13 (full flow) | None | 👤 Run the demo flow once before recording |
| Scope & advanced features | 15 | ≥ 1 advanced feature (browser storage committed in proposal) | ✅ | Storage (D-23 – D-28), statistics (S-13, Stage 4 screenshots), weather (D-31, D-32), search/filter (D-29), CSV (D-30), automated tests + CI (D-36, S-01). README "Advanced features" | None | 👤 Show each in the video |
| Demo video | 15 | ≤ 5 minutes; workflow, DevTools request/response, server rejection, advanced features, code explanation | 🟡 | Script: `docs/DEMO_SCRIPT.md` | 👤 Record, narrate, upload, add link | Check length ≤ 5:00 |
| Individual report | 15 | 2–3 pages: URLs, app description, request flow, files and functions, testing, failures and fixes, limitations, AI usage, contributions | 🟡 | Draft: `docs/REPORT_DRAFT.md`; facts in `DEVELOPMENT_LOG.md`, `TESTING.md` | 👤 Select screenshots, finalize text, export PDF | 👤 Proofread |
| Proposal | 10 | Proposal content matches the app | 🟡 | `AGENTS.md` §1 (proposal, primary feature: browser storage) | 👤 Confirm it matches what you submitted | – |
| Testing | 10 | ≥ 12 test cases executed on the deployed site, documented | ✅ | `TESTING.md`: 36/36 deployment and UI checks, 14/14 Stage 5 checks, 71/71 automated tests | None for D-33 | Israel Gutierrez passed D-33 on an iPhone 15 Pro Max, December 20, 2026 |
| Code & README | 5 | Readable, organized code; complete README | ✅ | Commented modules in `lib/` and `public/js/`; `README.md` (install, run, env vars, API, validation, calculations, testing, limitations, future work) | None | – |
| **Total** | **100** | | | | | |

## 2. Requirement review (original instructions → implementation)

| Requirement | Implemented? | Where / evidence |
|---|---|---|
| Plain HTML/CSS/JS front end in `public/`; no frameworks | Yes | `public/` (ES modules, no libraries) |
| Express server, entry `server.js` at root | Yes | `server.js` |
| Vercel free plan, public GitHub, auto-deploy | Yes | D-01, S-11, S-14 |
| LocalStorage persistence | Yes | `public/js/storage.js`; D-23 – D-28 |
| Open-Meteo weather (free, no key) | Yes | `lib/weather.js`; D-31, D-32 |
| No paid services, no DB, no auth, no secrets, no uploads | Yes | README "Technology stack"; S-09 |
| Home: branding, hero, plan button, featured destinations, how it works, saved-trip access, footer | Yes | `public/index.html`, `home.js` |
| Planner inputs: departure, destination, start, duration or return date, budget, travelers, accommodation, style, 10 interests | Yes | `public/planner.html` |
| Request sent with `fetch()`; calculations done on the server | Yes | `planner.js` `generate()` → `POST /api/plan` → `lib/plan.js` |
| Itinerary: morning, afternoon, evening, suggested attractions, dining, daily expenses, descriptions; arrival and departure; personalized | Yes | `lib/itinerary.js`; day cards; `tests/logic.test.js` (different interests → different plan) |
| Insufficient budget → warning + realistic adjustments | Yes | `lib/plan.js` `buildSuggestions()`; D-11 |
| Budget: 6 categories, total, remaining, average per day, per traveler; charts; labeled as estimates | Yes | `budget-view.js`, `stats-view.js`; disclaimer on every plan and CSV |
| Explore: 16 listed destinations with all listed fields and a plan button | Yes | `data/destinations.json`; `explore.html` |
| Saved trips: save, view, reopen, rename, delete, modify and regenerate, persist; storage notice | Yes | `saved.html`; D-23 – D-28 |
| Statistics: total, average per day, by category, per traveler, remaining, % used; charts | Yes | Budget overview + Trip statistics panels |
| Weather: °F, conditions, precipitation chance, daily; no fabricated forecasts; graceful failure | Yes | D-31, D-32; `tests/weather.test.js` |
| Search and filter: name, country/region, daily cost, interests, style | Yes | `explore.js`; D-29 |
| CSV export matching the itinerary | Yes | `export.js`; D-30; `tests/csv.test.js` |
| Optional: automated tests with `npm test` and GitHub Actions | Yes | `tests/`, `.github/workflows/test.yml` |
| Routes: `/api/health`, `/api/destinations`, `/api/plan`, `/api/weather` (+ `/api/options`, `/api/destinations/:id`) | Yes | README "API routes" |
| Server rejects empty, missing, oversized, malformed, wrong types, negative budget, bad travelers, dates, durations, destinations, interests, accommodation, style, long text, big bodies; 400/413 JSON | Yes | `lib/validation.js`; S-02 (30 invalid cases) |
| Front end shows readable errors | Yes | D-18 |
| User text never executed as HTML/JS | Yes | `textContent` everywhere; CSP; S-08 |
| Server rejection demonstrable with DevTools | Yes | D-18; demo script step 5 |
| Responsive phone, tablet and laptop; accessible contrast; keyboard | Yes | S-06, S-12, D-33 (physical iPhone 15 Pro Max), D-34, D-35 |
| Every visible button works; no dead links | Yes | S-05 link audit; every button exercised in D-tests |
| AGENTS.md, README, TESTING, DEVELOPMENT_LOG, RUBRIC_CHECKLIST | Yes | Repository root |
| 3 Codex prompts + 1 Codex error | Recorded | `DEVELOPMENT_LOG.md` has three prompts and two verification command errors with corrections. Include an example in the report. |
| Report (2–3 pages) and demo video (≤ 5 min) | **Drafts ready – needs you** | `docs/REPORT_DRAFT.md`, `docs/DEMO_SCRIPT.md` |
