# TripPilot – Final Submission Checklist

**Deadline:** December 21, 2026, 11:59 PM

| Item | Value |
|---|---|
| GitHub repository | https://github.com/ig229-svg/TripPilot |
| Deployed application | https://trippilot1.vercel.app/ |
| Demo video | **[your unlisted video link]** |
| Individual report | **[your PDF, from `docs/REPORT_DRAFT.md`]** |

## 1. Things only you can do (👤)

- [x] **Codex:** complete the 3 tasks in `docs/CODEX_TASKS.md`, and record the prompts and one real Codex
      error in `DEVELOPMENT_LOG.md` ("Codex usage" section). Commit and push.
- [x] **Phone test (D-33):** Israel Gutierrez tested all four pages on an iPhone 15 Pro Max
      on December 20, 2026. All checks passed, including search, filters and persistence after browser restart.
- [x] **Mobile evidence:** The student recorded the session and extracted report screenshots.
- [ ] **Screenshots:** Review the mobile screenshots and collect any remaining evidence from section 2.
- [ ] **Demo video:** record it with `docs/DEMO_SCRIPT.md` (≤ 5:00), upload it as unlisted, and test the
      link in a private window.
- [ ] **Report:** rewrite `docs/REPORT_DRAFT.md` in your own words. Fill every **[bracket]**, add 1–2
      screenshots, keep it to 2–3 pages, and export it as PDF.
- [ ] **Proposal:** confirm `AGENTS.md` §1 matches the proposal you submitted.
- [ ] **Final push:** `git status` is clean, GitHub Actions is green, Vercel shows the latest commit,
      and the live site works.

## 2. Screenshots to take

Use real screenshots of the **deployed** site.
- **Laptop:** Windows **Win + Shift + S** (Snipping Tool), or in Chrome DevTools press Ctrl + Shift + P
  and run "Capture full size screenshot".
- **Phone:** take them on your real phone (side/power button + volume up/down). If you use Chrome
  DevTools device mode instead (Ctrl + Shift + M, iPhone 12 Pro), say so in the report.

**Laptop (1366 px or wider):**

| # | Screenshot | How to get it |
|---|---|---|
| L1 | Home page hero with the URL bar visible | Open https://trippilot1.vercel.app/ |
| L2 | Planner form filled in | Planner with a destination, dates and interests |
| L3 | Results: trip banner + Budget overview (cards, progress bar, donut) | After Generate itinerary |
| L4 | Trip statistics with a bar hovered | Hover a bar in the daily spending chart |
| L5 | Weather forecast panel | Start date within the next 10 days |
| L6 | A day card (morning/afternoon/evening, suggested attractions, dining, cost) | Scroll to Day 2 |
| L7 | Over-budget warning + suggestions | Set the budget to 1000 and generate |
| L8 | DevTools Network: `POST /api/plan` → Response (200) | F12 → Network → click `plan` |
| L9 | DevTools Network: **400** response + error on the page | Remove `min` on travelers, enter 0, generate |
| L10 | Saved trips page with a trip | After Save trip |
| L11 | Explore with filters applied | e.g. Region Europe, Interest Beaches |
| L12 | CSV opened in Excel or Google Sheets | Download CSV on a trip |
| L13 | GitHub Actions run with a green check | Repo → Actions |
| L14 | Vercel deployments list (or GitHub commit with the "Deployment has completed" check) | Vercel dashboard → Deployments |

**Phone:**

| # | Screenshot |
|---|---|
| P1 | Home page top (hero) |
| P2 | Open navigation menu (tap ☰) |
| P3 | Planner results: budget overview |
| P4 | Day card in the itinerary |
| P5 | Saved trips page |
| P6 | Explore with filters |

Suggested report figures: **L3** (results on laptop) and **P3** (same view on phone), side by side.
Keep the others for the video or an appendix if the professor allows it.

## 3. Canvas submission (pending)

- [ ] Repository URL opens without logging in (test in a private window).
- [ ] Deployed URL opens without logging in and a trip can be generated.
- [ ] Demo video link opens without logging in and the video is ≤ 5:00.
- [ ] Report PDF is 2–3 pages, includes both URLs and the video link, and has no placeholders left.
- [ ] Report mentions three Codex prompts and one real Codex error (only what really happened).
- [ ] README has both URLs; TESTING.md has ≥ 12 deployed tests with actual results (36/36 deployment and UI checks, 14/14 regression checks, 71/71 automated tests).
- [ ] Submit everything Canvas asks for (URLs in the text box or comments, PDF uploaded) before
      **11:59 PM, Dec 21, 2026**.

## 4. Quick final verification (2 minutes, just before submitting)

```bash
cd "Trip Pilot"
git pull && npm test          # 71 passed
git status                    # nothing to commit
```

Then open https://trippilot1.vercel.app/api/health. It should show `"status":"ok"`.
