# Stock Twitter Feed

Monitor your Twitter/X following for news about stocks in your portfolio.

## Features

- **CSV Portfolio Upload**: Upload your stock portfolio as a CSV file
- **Twitter Integration**: Scrape tweets from accounts you follow
- **Stock Mention Detection**: Automatically detect mentions of your portfolio stocks (e.g., $AAPL, AAPL)
- **Real-time Filtering**: Filter by stock symbol and time range
- **Dark Mode**: Toggle between light and dark themes
- **Keyboard Navigation**: Use J/K or arrow keys to navigate the feed

## Quick Start

### 1. Install Dependencies

```bash
cd stock-twitter-feed
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` and add your Apify API token:

```
APIFY_API_TOKEN=your_apify_token_here
```

Get your Apify token at: https://console.apify.com/account/integrations

### 3. Start the Server

```bash
npm start
```

The app will be available at http://localhost:3000

### 4. Use the App

1. Enter your Twitter/X handle (without the @)
2. Upload a CSV file with your stock portfolio
3. Click "Start Monitoring" to fetch relevant tweets

## CSV Format

Your portfolio CSV should have at least a Symbol column. Optional columns include Company Name and Shares.

```csv
Symbol,Company Name,Shares
AAPL,Apple Inc.,100
GOOGL,Alphabet Inc.,50
TSLA,Tesla Inc.,25
```

A sample portfolio is provided in `scripts/sample-portfolio.csv`.

## Architecture

```
stock-twitter-feed/
├── docs/                    # Frontend (served as static files)
│   ├── index.html          # Main HTML
│   ├── styles.css          # Styles with dark mode support
│   └── app.js              # Frontend JavaScript
├── src/
│   ├── server.js           # Express API server
│   └── scraper.js          # Twitter scraping via Apify
├── scripts/
│   └── sample-portfolio.csv
├── .github/workflows/
│   └── scrape.yml          # GitHub Actions for scheduled scraping
├── .env.example
└── package.json
```

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/feed` | POST | Get stock mentions from Twitter following |
| `/api/parse-csv` | POST | Parse uploaded CSV file |
| `/api/health` | GET | Health check |

### POST /api/feed

Request body:
```json
{
  "twitterHandle": "username",
  "symbols": "AAPL,GOOGL,TSLA",
  "timeRange": "24h"
}
```

## GitHub Actions (Optional)

For automated scheduled scraping:

1. Fork this repository
2. Add repository secrets:
   - `APIFY_API_TOKEN`: Your Apify API token
3. Add repository variables:
   - `DEFAULT_TWITTER_HANDLE`: Your Twitter handle
   - `DEFAULT_STOCK_SYMBOLS`: Comma-separated stock symbols

The workflow runs every 30 minutes and updates `docs/feed-data.json`.

## Development

```bash
# Run with auto-reload
npm run dev

# Test scraper directly
node src/scraper.js username AAPL,GOOGL,TSLA
```

## Mock Mode

If `APIFY_API_TOKEN` is not set, the app runs in mock mode with sample data. This is useful for development and testing the UI.

## Technologies

- **Frontend**: Vanilla HTML/CSS/JavaScript
- **Backend**: Node.js + Express
- **Twitter Scraping**: Apify (apidojo/tweet-scraper)
- **Hosting**: Can be deployed to any Node.js host or as static site with GitHub Actions

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `j` / `↓` | Next item |
| `k` / `↑` | Previous item |
| `Enter` | Open tweet |
| `r` | Refresh feed |

## License

MIT
