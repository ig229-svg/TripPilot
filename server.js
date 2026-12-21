/**
 * TripPilot – Smart Travel Planner
 * Express server entry point.
 *
 * Locally:  `npm start` → serves /public and the /api routes on http://localhost:3000
 * Vercel:   Vercel imports this file and uses the exported `app` as a serverless
 *           function. Files in /public are served directly by Vercel's CDN.
 */
const path = require('path');
const express = require('express');
const { version } = require('./package.json');

const app = express();
const PORT = process.env.PORT || 3000;

// Hide the "X-Powered-By: Express" header (small security hardening).
app.disable('x-powered-by');

// Parse JSON bodies. The small limit means oversized bodies are rejected with 413.
app.use(express.json({ limit: '10kb' }));

// Serve the front end (HTML, CSS, JS) from the public folder.
app.use(express.static(path.join(__dirname, 'public')));

// ---- API routes -----------------------------------------------------------

// GET /api/health – simple status check used to verify the server is running.
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    app: 'TripPilot',
    version,
    time: new Date().toISOString(),
  });
});

// Unknown API routes → JSON 404 (instead of an HTML page).
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Not found', message: `No API route for ${req.method} ${req.originalUrl}` });
});

// Central error handler: turns body-parser errors into readable JSON.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Payload too large', message: 'Request body must be 10 KB or smaller.' });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Malformed JSON', message: 'The request body is not valid JSON.' });
  }
  console.error(err);
  res.status(500).json({ error: 'Server error', message: 'Something went wrong on the server.' });
});

// Only start listening when run directly (node server.js). On Vercel the
// exported app is used instead, and tests start it on a random port.
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`TripPilot running at http://localhost:${PORT}`);
  });
}

module.exports = app;
