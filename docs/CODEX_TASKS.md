# Codex Tasks (to be done by you)

The professor requires **three successful Codex prompts and one actual error made by Codex**. These
must be your own Codex sessions; nothing here has been done yet. Each task is small, useful, and safe
to verify with `npm test`. Do them on a branch, verify, then merge and push.

## Before you start

```bash
cd "Trip Pilot"
git checkout -b codex-tasks
npm test            # should report 63 passed before you begin
```

For each task, record in `DEVELOPMENT_LOG.md` (section "Codex usage"):
- the exact prompt you gave Codex;
- what Codex changed;
- how you verified it;
- whether it succeeded.

Take a screenshot of each Codex conversation for your report.

---

## Task 1 – Add tests for weather forecast coverage edge cases

**Prompt to give Codex:**

> In this Node.js project, `lib/weather.js` exports `tripCoverage(forecastDays, start, length)`. Add a new
> test file `tests/coverage.test.js` using Node's built-in `node:test` and `node:assert` (CommonJS
> `require`, like the other files in `tests/`). Test these cases with a fake 16-day `forecastDays` array
> built from dates starting today: (1) a 1-day trip on the first forecast day returns status `full`;
> (2) a trip whose last day is exactly the last forecast day returns `full`; (3) a trip that starts on
> the last forecast day with length 3 returns `partial` with coveredDays 1; (4) a trip starting the day
> after the last forecast day returns `unavailable` with an empty `days` array. Do not change
> `lib/weather.js`.

**Verify:** run `npm test`. The total should rise from 63 by the number of new tests, all passing. Read
the test file and confirm it really checks the four cases.

## Task 2 – Document the "Generate itinerary" request flow

**Prompt to give Codex:**

> Read `public/js/planner.js` (`generate()`), `public/js/app.js` (`api()`), `server.js`
> (`app.post('/api/plan')`), `lib/validation.js` (`validatePlanInput`), `lib/transport.js`,
> `lib/itinerary.js` and `lib/plan.js`. Add a section "Request flow" to `README.md` that explains, in 8
> numbered steps, what happens from the click on "Generate itinerary" until the results are shown,
> naming the file and function for each step and the HTTP status codes for errors (400, 413, 415).
> Also add a Mermaid `sequenceDiagram` with Browser, Express server, validation, and Open-Meteo
> Geocoding. Do not change any code.

**Verify:** open README.md on GitHub after pushing and check that the diagram renders and every file or
function named actually exists. This also helps your report and video.

## Task 3 – Add a server validation test for a gap in the test suite

**Prompt to give Codex:**

> In `tests/api.test.js`, the trip validation tests use the helpers in `tests/helpers.js` (`validTrip`,
> `postPlan`, `futureDate`). Add tests for these cases that are not yet covered: (1) `travelers` sent as
> the string "2" is rejected with 400 for field `travelers`; (2) a start date more than 730 days in the
> future is rejected with 400 for `startDate`; (3) sending both `days: 3` and an `endDate` that makes a
> 10-day trip is rejected with 400 for `endDate`; (4) `interests` containing a number, `[5]`, is
> rejected with 400 for `interests`. Use the existing `expectRejected` helper. Do not change
> `lib/validation.js`.

**Verify:** `npm test` passes with the new tests. To confirm a test really tests something, temporarily
change one expected field name: it should fail. Then change it back.

---

## The required "actual Codex error"

You must report a **real** mistake. Do not create a fake one. Codex errors are common in tasks like
these; watch for:
- tests that fail when you run `npm test`, for example because of a wrong import style (`import` vs
  `require`), wrong date math, or a wrong expected value;
- tests that pass but don't check what was asked;
- invented function names, files or options that don't exist in this project;
- changes to files you told it not to touch.

When it happens, record:
- the prompt;
- the wrong output or error message (screenshot or copy);
- how you noticed (`npm test` output, reading the diff);
- the follow-up prompt or manual fix;
- the final passing result.

If Codex gets all three tasks right, give it one more task, such as Task 3 with a different edge case,
or ask it to explain how `seededRandom()` works and check the explanation against the code. Report
honestly whatever really happens.

## After the tasks

```bash
npm test
git add -A
git commit -m "Codex: <short description>"   # one commit per task is clearest
git checkout main && git merge codex-tasks && git push
```

Check that GitHub Actions is green and that Vercel redeployed.
