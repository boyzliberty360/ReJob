const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const scraper = require('./scraper');

const app = express();
app.use(cors());
app.use(express.json());

// Rate limiting: 100 requests per 15 minutes per IP (general)
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === '/api/jobs', // skip if it's /api/jobs, let jobLimiter handle it
});

// Stricter rate limit for job-related endpoints: 10 requests per hour per IP
const jobLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: 'Too many job posts from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply general limiter to all API routes
app.use('/api/', apiLimiter);
// Apply stricter limiter specifically to /api/jobs
app.use('/api/jobs', jobLimiter);

// Simple in-memory cache
const cache = new Map();

app.get('/api/jobs', async (req, res) => {
  try {
    const { location = 'Abuja', keyword = '', page = 1, limit = 20 } = req.query;
    const cacheKey = `${location}:${keyword}`.toLowerCase();

    let jobs = cache.get(cacheKey);
    if (!jobs) {
      jobs = await scraper.getJobs({ location, keyword });
      cache.set(cacheKey, jobs);
      // simple TTL: clear after 5 minutes
      setTimeout(() => cache.delete(cacheKey), 5 * 60 * 1000);
    }

    // filter by keyword and location client-side as well
    const filtered = jobs.filter(j =>
      j.title.toLowerCase().includes(String(keyword).toLowerCase()) &&
      j.location.toLowerCase().includes(String(location).toLowerCase())
    );

    const p = Math.max(1, parseInt(page, 10));
    const l = Math.max(1, parseInt(limit, 10));
    const start = (p - 1) * l;
    const paginated = filtered.slice(start, start + l);

    res.json({ data: paginated, total: filtered.length, page: p, limit: l });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch jobs' });
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Aggregator API listening on http://localhost:${PORT}`);
});
