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
