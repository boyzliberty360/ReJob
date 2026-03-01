const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const scraper = require('./scraper');

const app = express();

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Secure CORS configuration - specify allowed origins
const corsOptions = {
  origin: process.env.ALLOWED_ORIGINS 
    ? process.env.ALLOWED_ORIGINS.split(',')
    : ['http://localhost:5173', 'http://localhost:4173'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

app.use(cors(corsOptions));
app.use(express.json({ limit: '10kb' })); // Limit body size to prevent DoS

// Rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: 'Too many requests from this IP, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const jobLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: { error: 'Too many job posts from this IP, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/', apiLimiter);
app.use('/api/jobs', jobLimiter);

// Strict rate limit for authentication endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5, // Only 5 attempts per 15 minutes
  message: { error: 'Too many login attempts, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Cache configuration
const CACHE_TTL = 5 * 60 * 1000;
const MAX_CACHE_SIZE = 100;
const cache = new Map();
const cacheMeta = new Map();

setInterval(() => {
  const now = Date.now();
  for (const [key, timestamp] of cacheMeta.entries()) {
    if (now - timestamp > CACHE_TTL) {
      cache.delete(key);
      cacheMeta.delete(key);
    }
  }
  if (cache.size > MAX_CACHE_SIZE) {
    const entriesToDelete = cache.size - MAX_CACHE_SIZE;
    const keys = cacheMeta.keys();
    for (let i = 0; i < entriesToDelete; i++) {
      const key = keys.next().value;
      if (key) {
        cache.delete(key);
        cacheMeta.delete(key);
      }
    }
  }
}, 60 * 1000);

async function getCachedJobs(location, keyword) {
  const cacheKey = `${location}:${keyword}`.toLowerCase();
  
  if (cache.has(cacheKey)) {
    return cache.get(cacheKey);
  }
  
  const jobs = await scraper.getJobs({ location, keyword });
  cache.set(cacheKey, jobs);
  cacheMeta.set(cacheKey, Date.now());
  
  return jobs;
}

app.get('/api/jobs', async (req, res) => {
  try {
    // Input validation and sanitization
    let { location = 'Abuja', keyword = '', page = 1, limit = 20 } = req.query;
    
    // Sanitize inputs - only allow alphanumeric and basic punctuation
    location = String(location).replace(/[^a-zA-Z0-9\s-]/g, '').slice(0, 50);
    keyword = String(keyword).replace(/[^a-zA-Z0-9\s-]/g, '').slice(0, 100);
    
    const p = Math.max(1, parseInt(page, 10) || 1);
    const l = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

    const jobs = await getCachedJobs(location, keyword);
    const start = (p - 1) * l;
    const end = start + l;
    const paginated = jobs.slice(start, end);

    res.json({ 
      data: paginated, 
      total: jobs.length, 
      page: p, 
      limit: l,
      totalPages: Math.ceil(jobs.length / l)
    });
  } catch (err) {
    console.error('API Error:', err);
    res.status(500).json({ error: 'Failed to fetch jobs' });
  }
});

// Admin endpoint to cleanup old jobs - PROTECTED
const ADMIN_API_KEY = process.env.ADMIN_API_KEY;

const authenticateAdmin = (req, res, next) => {
  const providedKey = req.headers['x-admin-key'];
  
  if (!ADMIN_API_KEY) {
    // If no admin key configured, deny access
    return res.status(403).json({ error: 'Admin access not configured' });
  }
  
  if (providedKey !== ADMIN_API_KEY) {
    return res.status(401).json({ error: 'Unauthorized - Invalid admin key' });
  }
  
  next();
};

app.post('/api/admin/cleanup', authenticateAdmin, async (req, res) => {
  try {
    const { days = 45 } = req.query;
    
    // This would connect to Supabase to delete old jobs
    // For now, return success message
    res.json({ 
      message: `Cleanup triggered for jobs older than ${days} days`,
      note: 'Connect this to Supabase client to perform actual deletion'
    });
  } catch (err) {
    console.error('Cleanup Error:', err);
    res.status(500).json({ error: 'Cleanup failed' });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    cacheSize: cache.size,
    uptime: process.uptime()
  });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Aggregator API listening on http://localhost:${PORT}`);
});
