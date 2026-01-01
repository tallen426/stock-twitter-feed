import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { scrapeTwitterFeed, scrapeFromSources } from './scraper.js';
import { getRecommendedSources, generateNewsSummary } from './news-sources.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS for development
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Serve static files from docs folder
app.use(express.static(path.join(__dirname, '../docs')));

// File upload configuration
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'));
    }
  }
});

// In-memory cache for feed results
const feedCache = new Map();
const CACHE_DURATION = (parseInt(process.env.CACHE_DURATION_MINUTES) || 30) * 60 * 1000;

function getCacheKey(twitterHandle, symbols) {
  return `${twitterHandle.toLowerCase()}_${symbols}`;
}

// API Routes

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Main feed endpoint
app.post('/api/feed', async (req, res) => {
  try {
    const { twitterHandle, symbols, timeRange } = req.body;

    if (!twitterHandle) {
      return res.status(400).json({ error: 'Twitter handle is required' });
    }

    if (!symbols) {
      return res.status(400).json({ error: 'Stock symbols are required' });
    }

    const symbolList = symbols.split(',').map(s => s.trim().toUpperCase()).filter(Boolean);

    if (symbolList.length === 0) {
      return res.status(400).json({ error: 'At least one valid stock symbol is required' });
    }

    // Check cache
    const cacheKey = getCacheKey(twitterHandle, symbols);
    const cached = feedCache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      console.log(`Cache hit for ${cacheKey}`);
      return res.json(filterByTimeRange(cached.data, timeRange));
    }

    console.log(`Fetching feed for @${twitterHandle} with symbols: ${symbolList.join(', ')}`);

    // Scrape Twitter feed
    const feedData = await scrapeTwitterFeed(twitterHandle, symbolList);

    // Cache results
    feedCache.set(cacheKey, {
      timestamp: Date.now(),
      data: feedData
    });

    res.json(filterByTimeRange(feedData, timeRange));
  } catch (error) {
    console.error('Feed error:', error);
    res.status(500).json({
      error: 'Failed to fetch feed',
      message: error.message
    });
  }
});

// CSV upload and parse endpoint
app.post('/api/parse-csv', upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const content = req.file.buffer.toString('utf-8');
    const portfolio = parseCSV(content);

    res.json({ portfolio });
  } catch (error) {
    console.error('CSV parse error:', error);
    res.status(500).json({ error: 'Failed to parse CSV', message: error.message });
  }
});

// Helper functions

function parseCSV(content) {
  const lines = content.trim().split('\n');
  const portfolio = [];

  // Detect header row
  const firstLine = lines[0].toLowerCase();
  const hasHeader = firstLine.includes('symbol') || firstLine.includes('ticker') ||
                    firstLine.includes('stock') || firstLine.includes('name');

  const startIndex = hasHeader ? 1 : 0;

  for (let i = startIndex; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const parts = parseCSVLine(line);

    if (parts.length >= 1) {
      const symbol = parts[0].trim().toUpperCase().replace(/[^A-Z]/g, '');
      if (symbol && symbol.length <= 5) {
        portfolio.push({
          symbol,
          name: parts[1]?.trim() || symbol,
          shares: parseFloat(parts[2]) || 0
        });
      }
    }
  }

  return portfolio;
}

function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);

  return result;
}

function filterByTimeRange(data, timeRange) {
  if (!data.feed || !timeRange) return data;

  const now = Date.now();
  let cutoff;

  switch (timeRange) {
    case '24h':
      cutoff = now - 24 * 60 * 60 * 1000;
      break;
    case '7d':
      cutoff = now - 7 * 24 * 60 * 60 * 1000;
      break;
    case '30d':
      cutoff = now - 30 * 24 * 60 * 60 * 1000;
      break;
    default:
      cutoff = 0;
  }

  const filtered = data.feed.filter(item => {
    const itemTime = new Date(item.timestamp).getTime();
    return itemTime >= cutoff;
  });

  // Recalculate counts
  const counts = {};
  filtered.forEach(item => {
    (item.matchedSymbols || []).forEach(symbol => {
      counts[symbol] = (counts[symbol] || 0) + 1;
    });
  });

  return { feed: filtered, counts };
}

// Get recommended news sources based on portfolio
app.post('/api/sources/recommend', (req, res) => {
  try {
    const { symbols } = req.body;

    if (!symbols) {
      return res.status(400).json({ error: 'Stock symbols are required' });
    }

    const symbolList = symbols.split(',').map(s => s.trim().toUpperCase()).filter(Boolean);

    if (symbolList.length === 0) {
      return res.status(400).json({ error: 'At least one valid stock symbol is required' });
    }

    const recommendations = getRecommendedSources(symbolList);
    res.json(recommendations);
  } catch (error) {
    console.error('Source recommendation error:', error);
    res.status(500).json({ error: 'Failed to get recommendations', message: error.message });
  }
});

// Fetch news from selected sources
app.post('/api/sources/fetch', async (req, res) => {
  try {
    const { symbols, sources } = req.body;

    if (!symbols || !sources || sources.length === 0) {
      return res.status(400).json({ error: 'Symbols and sources are required' });
    }

    const symbolList = symbols.split(',').map(s => s.trim().toUpperCase()).filter(Boolean);
    const sourceHandles = sources.map(s => s.handle || s).filter(Boolean);

    console.log(`Fetching from ${sourceHandles.length} sources for symbols: ${symbolList.join(', ')}`);

    const feedData = await scrapeFromSources(sourceHandles, symbolList);
    res.json(feedData);
  } catch (error) {
    console.error('Source fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch from sources', message: error.message });
  }
});

// Generate news summary
app.post('/api/summary', (req, res) => {
  try {
    const { tweets, symbols } = req.body;

    if (!tweets || !symbols) {
      return res.status(400).json({ error: 'Tweets and symbols are required' });
    }

    const symbolList = symbols.split(',').map(s => s.trim().toUpperCase()).filter(Boolean);
    const summary = generateNewsSummary(tweets, symbolList);

    res.json(summary);
  } catch (error) {
    console.error('Summary error:', error);
    res.status(500).json({ error: 'Failed to generate summary', message: error.message });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ error: 'Internal server error', message: err.message });
});

// Start server
app.listen(PORT, () => {
  console.log(`Stock Twitter Feed server running on http://localhost:${PORT}`);
  console.log(`API endpoints:`);
  console.log(`  POST /api/feed - Get stock mentions from Twitter following`);
  console.log(`  POST /api/parse-csv - Parse uploaded CSV file`);
  console.log(`  POST /api/sources/recommend - Get recommended news sources`);
  console.log(`  POST /api/sources/fetch - Fetch from selected sources`);
  console.log(`  POST /api/summary - Generate news summary`);
  console.log(`  GET  /api/health - Health check`);
});
