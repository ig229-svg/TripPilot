# TripPilot – Rubric Checklist

Status legend: ✅ done with evidence · 🟡 in progress · ⬜ not started · 👤 needs developer action

| Category | Points | Professor's requirements | Status | Evidence / files | Remaining work | Manual verification |
|---|---|---|---|---|---|---|
| Working application | 30 | Public Vercel app, Express server with meaningful logic, rejects bad input, front end shows errors | 🟡 | `server.js`, `public/index.html`; live at https://trippilot1.vercel.app/ (verified 2026-12-21: `/` 200, `/api/health` 200, malformed JSON 400) | Stages 2–3; Vercel↔GitHub auto-deploy not yet working | 👤 Connect repo in Vercel Settings → Git |
| Scope & advanced features | 15 | ≥1 advanced feature (browser storage committed) | ⬜ | – | Stage 4 | 👤 Verify each feature on the deployed site |
| Demo video | 15 | ≤ 5 min, shows workflow, DevTools request, server rejection, advanced features, code | ⬜ | – | Script in Stage 6 | 👤 Record and narrate |
| Individual report | 15 | 2–3 pages, URLs, request flow, testing, AI usage | ⬜ | `DEVELOPMENT_LOG.md` | Outline in Stage 6 | 👤 Write final report |
| Proposal | 10 | Proposal content | 🟡 | `AGENTS.md` §1 | Keep consistent with final app | 👤 Confirm matches submitted proposal |
| Testing | 10 | ≥ 12 tests executed on deployed site, documented | ⬜ | `tests/health.test.js` | `TESTING.md` in Stage 5 | 👤 Run deployed tests |
| Code & README | 5 | Readable code, complete README | 🟡 | `README.md` (repo + live URLs), https://github.com/ig229-svg/TripPilot | Finish README | – |
| **Total** | **100** | | | | | |
