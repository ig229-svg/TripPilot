# TripPilot – Demo Video Script (target 4:30, maximum 5:00)

You record and narrate this yourself. The narration is a suggestion; say it in your own words. Times
are approximate. Rehearse once with a timer.

## Before recording (setup, about 5 minutes)

1. Use Chrome or Edge on the laptop, with browser zoom at 110% so text is readable in the video. Close
   other tabs and notifications.
2. Open https://trippilot1.vercel.app/ in one tab and **VS Code** with the project open in another
   window. Have `server.js` and `lib/validation.js` open.
3. Choose a **start date within the next 10 days** so the weather forecast appears.
4. Pre-type this snippet somewhere you can paste it into the DevTools Console (step 5):
   ```js
   fetch('/api/plan', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"budget": -5,' })
     .then((r) => r.json()).then(console.log)
   ```
5. Optional: delete old saved trips so the Saved page starts clean.
6. Recording tool: OBS Studio (free) or the Windows Snipping Tool screen recorder (Win + Shift + R).

## Script

| Time | Show on screen | Narration (suggested) |
|---|---|---|
| **0:00 – 0:20** | Home page, address bar visible | "Hi, I'm Israel Gutierrez. This is TripPilot, a smart travel planner deployed on Vercel at trippilot1.vercel.app. It creates personalized itineraries and estimated budgets for travelers, students and families who want to plan a trip within a budget." |
| **0:20 – 0:35** | Scroll the home page: hero, featured destinations, "Pick up where you left off", footer | "The front end is plain HTML, CSS and JavaScript, and the back end is Node.js with Express. Here are featured destinations and quick access to saved trips." |
| **0:35 – 1:25** | Click **Plan a trip**. Press **F12**, open the **Network** tab (filter: Fetch/XHR). Fill in: Newark, NJ → Rome, start date within 10 days, 5 days, 2 travelers, $5,000, Hotel, Standard, Food and dining + History and culture. Click **Generate itinerary**. Click the `plan` request → **Payload**, then **Response** | "I'll plan five days in Rome for two people with a five-thousand-dollar budget. When I click Generate itinerary, the browser sends this JSON with fetch to POST /api/plan. The server validates it, builds the itinerary and calculates the budget, and here is the JSON response with the days and the expense categories." |
| **1:25 – 2:10** | Close DevTools. Scroll the results: banner; **Budget overview** (cards, % used, donut); **Trip statistics** (hover a bar, toggle a category); **Weather forecast**; one **day card** (morning/afternoon/evening, suggested attractions, dining, day cost) | "The budget overview shows transportation, accommodation, food, activities, local transport and miscellaneous costs. All are labeled as estimates, with the remaining budget, average per day and cost per traveler. The statistics panel has an interactive daily-spending chart. The weather comes live from Open-Meteo through my server, in Fahrenheit. Each day has morning, afternoon and evening plans, suggested attractions, dining and a daily cost, and activities are chosen to match my interests." |
| **2:10 – 2:50** | **Server rejection.** F12 → **Elements**: select the *Number of travelers* input, delete `min="1"`, type **0**, click Generate. Network: the `plan` request → **400** → Response. Show the red error on the page. Then the **Console**: paste the snippet → show `Malformed JSON` | "The browser normally blocks bad values, so I'll remove the minimum in DevTools and send zero travelers. The server rejects it on its own with status 400 and a clear JSON error, and the page shows the message. I can also send broken JSON from the console, and the server answers 400 Malformed JSON. Oversized bodies get 413." |
| **2:50 – 3:05** | Set travelers back to 2 and the budget to **1000** → Generate. Show the red warning and suggestions; click **Apply & regenerate** on one | "If the budget is too small, TripPilot doesn't pretend it's affordable. It warns me and suggests realistic changes that the server recalculates." |
| **3:05 – 3:45** | Click **Save trip** (badge shows 1) → **Saved trips**. **Rename** the trip → press **F5** to refresh (still there) → **CSV** (open the file briefly) → mention Edit & regenerate → **Delete** | "Browser storage is my main advanced feature. Saved trips are kept in LocalStorage, so they survive refreshing and reopening the browser. I can rename, edit and regenerate, export to CSV, or delete them. The page also explains that trips stay on this device only." |
| **3:45 – 4:05** | **Explore**: type "peru"; reset; choose region Europe + interest Beaches; Budget style; move the price slider; sort by lowest cost | "In Explore, the server searches and filters the destinations by name, region, interest, travel style and maximum daily cost." |
| **4:05 – 4:40** | VS Code: `server.js`, the `app.post('/api/plan'…)` route (around line 100), then `lib/validation.js` → `validatePlanInput()` (budget and travelers checks) | "Here is the important code. This route checks that the request is JSON, then calls validatePlanInput, which checks every field again on the server: types, ranges, dates and allowed values. Only then does it build the plan. That's why invalid input can't get through even if the browser is bypassed." |
| **4:40 – 4:55** | GitHub repo → **Actions** tab (green check), then back to the live site | "The project has 71 automated tests that run on every push, and Vercel redeploys automatically. Thanks for watching." |

## Checklist while editing

- Length ≤ 5:00. The deployed URL is visible at least once.
- The video shows: the main workflow, the itinerary, the budget, a DevTools request and response, a
  server rejection (400), every advanced feature (storage, statistics, weather, search and filter,
  CSV, automated tests) and one code explanation.
- Upload as **Unlisted** on YouTube (or your school's video platform), test the link in a private window,
  then paste it into the report and Canvas.
