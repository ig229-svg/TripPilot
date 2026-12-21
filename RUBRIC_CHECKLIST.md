# TripPilot – Rubric Checklist

Status legend: ✅ done with evidence · 🟡 in progress · ⬜ not started · 👤 needs developer action

| Category | Points | Professor's requirements | Status | Evidence / files | Remaining work | Manual verification |
|---|---|---|---|---|---|---|
| Working application | 30 | Public Vercel app, Express server with meaningful logic, rejects bad input, front end shows errors | 🟡 | Live at https://trippilot1.vercel.app/; auto-deploy verified (TESTING D-01); backend routes, itinerary/budget engine and validation verified on production (D-02 – D-16); `server.js`, `lib/`, `data/`; home, planner (itinerary + budget charts) and explore pages live (TESTING D-17, D-18) | Stage 4 features; real-phone check | 👤 Try the deployed site on a phone and a laptop |
| Scope & advanced features | 15 | ≥1 advanced feature (browser storage committed) | 🟡 | Browser storage (D-23 – D-28), statistics (D-30/D-31 screenshots, stats tiles + chart), external weather data (D-31, D-32), search & filter (D-29), CSV export (D-30), automated tests + CI (D-36). See README "Advanced features" | Developer verification on own devices | 👤 Run the Stage 4 checklist |
| Demo video | 15 | ≤ 5 min, shows workflow, DevTools request, server rejection, advanced features, code | ⬜ | – | Script in Stage 6 | 👤 Record and narrate |
| Individual report | 15 | 2–3 pages, URLs, request flow, testing, AI usage | ⬜ | `DEVELOPMENT_LOG.md` | Outline in Stage 6 | 👤 Write final report |
| Proposal | 10 | Proposal content | 🟡 | `AGENTS.md` §1 | Keep consistent with final app | 👤 Confirm matches submitted proposal |
| Testing | 10 | ≥ 12 tests executed on deployed site, documented | 🟡 | `TESTING.md`: 34 tests executed with results (all Pass), 2 pending manual checks; 63 automated tests pass locally and in GitHub Actions | Real-phone layout (D-33) and keyboard navigation (D-35) | 👤 Execute D-33 and D-35 and record results |
| Code & README | 5 | Readable code, complete README | 🟡 | `README.md` (features, stack, install/run, env vars, API routes, validation, calculations, testing, limitations, future work); commented modules in `lib/` and `public/js/` | Final review in Stage 6 | – |
| **Total** | **100** | | | | | |
