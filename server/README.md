# HustleHub Aggregator

Lightweight Express API to expose job listings to the frontend.

Run locally:

```bash
cd server
npm install
npm start
```

API:
- `GET /api/jobs?location=Abuja&keyword=developer&page=1&limit=20`

Notes:
- The current implementation returns curated sample jobs. Set `ENABLE_SCRAPE=1` to let the scraper attempt remote fetches (needs careful tuning and legal checks for each source).
- Cache TTL is 5 minutes.
