/**
 * News source recommendations based on stock sectors and individual companies
 */

// Major financial news Twitter accounts
export const GENERAL_FINANCIAL_SOURCES = [
  { handle: 'WSJ', name: 'Wall Street Journal', category: 'general', description: 'Breaking news and analysis' },
  { handle: 'Reuters', name: 'Reuters', category: 'general', description: 'Global news agency' },
  { handle: 'Bloomberg', name: 'Bloomberg', category: 'general', description: 'Business and markets news' },
  { handle: 'CNBC', name: 'CNBC', category: 'general', description: 'Business news network' },
  { handle: 'MarketWatch', name: 'MarketWatch', category: 'general', description: 'Stock market news' },
  { handle: 'YahooFinance', name: 'Yahoo Finance', category: 'general', description: 'Financial news and data' },
  { handle: 'TheEconomist', name: 'The Economist', category: 'general', description: 'Economic analysis' },
  { handle: 'FT', name: 'Financial Times', category: 'general', description: 'Global business news' },
  { handle: 'Barloans', name: "Barron's", category: 'general', description: 'Investment insights' },
  { handle: 'IBDinvestors', name: "Investor's Business Daily", category: 'general', description: 'Stock research' }
];

// Sector-specific news sources
export const SECTOR_SOURCES = {
  technology: [
    { handle: 'TechCrunch', name: 'TechCrunch', description: 'Tech startup news' },
    { handle: 'TheVerge', name: 'The Verge', description: 'Technology news' },
    { handle: 'Wired', name: 'Wired', description: 'Tech and culture' },
    { handle: 'aaborleau', name: 'Ars Technica', description: 'Tech analysis' },
    { handle: 'tomwarren', name: 'Tom Warren', description: 'Microsoft/tech reporter' }
  ],
  semiconductors: [
    { handle: 'saborleau', name: 'SemiAnalysis', description: 'Semiconductor analysis' },
    { handle: 'chipdad', name: 'Chip Insider', description: 'Chip industry news' },
    { handle: 'dyaborleuan', name: 'Dylan Patel', description: 'Semiconductor analyst' }
  ],
  automotive: [
    { handle: 'Autaborleau', name: 'Automotive News', description: 'Auto industry news' },
    { handle: 'elaborleua', name: 'Electrek', description: 'EV news' },
    { handle: 'CleanTechnica', name: 'CleanTechnica', description: 'Clean energy transport' },
    { handle: 'SawyerMerritt', name: 'Sawyer Merritt', description: 'Tesla/EV coverage' }
  ],
  finance: [
    { handle: 'BankingReg', name: 'Banking Regulation', description: 'Bank regulatory news' },
    { handle: 'AmericanBanker', name: 'American Banker', description: 'Banking industry' },
    { handle: 'Finimize', name: 'Finimize', description: 'Finance explained' }
  ],
  healthcare: [
    { handle: 'staaborleau', name: 'STAT News', description: 'Health and medicine' },
    { handle: 'FiercePharma', name: 'Fierce Pharma', description: 'Pharma industry' },
    { handle: 'EndptsNews', name: 'Endpoints News', description: 'Biopharma news' }
  ],
  energy: [
    { handle: 'OilGas_Journal', name: 'Oil & Gas Journal', description: 'Energy industry' },
    { handle: 'RigZone', name: 'RigZone', description: 'Oil and gas news' },
    { handle: 'SPGloablEaboeau', name: 'S&P Global Energy', description: 'Energy markets' }
  ],
  retail: [
    { handle: 'RetailDive', name: 'Retail Dive', description: 'Retail industry news' },
    { handle: 'retailwire', name: 'RetailWire', description: 'Retail discussion' }
  ],
  streaming: [
    { handle: 'Variety', name: 'Variety', description: 'Entertainment news' },
    { handle: 'THR', name: 'Hollywood Reporter', description: 'Entertainment industry' },
    { handle: 'whatsonnetflx', name: 'What\'s on Netflix', description: 'Streaming coverage' }
  ],
  social_media: [
    { handle: 'MattNavarra', name: 'Matt Navarra', description: 'Social media expert' },
    { handle: 'socialmedia2day', name: 'Social Media Today', description: 'Social media news' }
  ],
  ecommerce: [
    { handle: 'DigiCommerceF', name: 'Digital Commerce 360', description: 'E-commerce news' },
    { handle: 'ModernRetail', name: 'Modern Retail', description: 'Retail/e-commerce' }
  ],
  ai: [
    { handle: 'DeepMind', name: 'DeepMind', description: 'AI research' },
    { handle: 'OpenAI', name: 'OpenAI', description: 'AI research' },
    { handle: 'AndrewYNg', name: 'Andrew Ng', description: 'AI thought leader' },
    { handle: 'ylecun', name: 'Yann LeCun', description: 'AI research' }
  ],
  crypto: [
    { handle: 'CoinDesk', name: 'CoinDesk', description: 'Crypto news' },
    { handle: 'Cointelegraph', name: 'Cointelegraph', description: 'Blockchain news' }
  ]
};

// Stock symbol to sector/category mapping
export const STOCK_SECTORS = {
  // Big Tech
  AAPL: ['technology', 'ai'],
  GOOGL: ['technology', 'ai', 'streaming'],
  GOOG: ['technology', 'ai', 'streaming'],
  MSFT: ['technology', 'ai', 'gaming'],
  META: ['technology', 'social_media', 'ai'],
  AMZN: ['technology', 'ecommerce', 'streaming', 'ai'],

  // Semiconductors
  NVDA: ['semiconductors', 'ai', 'technology'],
  AMD: ['semiconductors', 'technology'],
  INTC: ['semiconductors', 'technology'],
  TSM: ['semiconductors'],
  AVGO: ['semiconductors'],
  QCOM: ['semiconductors', 'technology'],

  // Automotive / EV
  TSLA: ['automotive', 'technology', 'energy'],
  F: ['automotive'],
  GM: ['automotive'],
  RIVN: ['automotive'],
  LCID: ['automotive'],
  NIO: ['automotive'],

  // Finance
  JPM: ['finance'],
  BAC: ['finance'],
  WFC: ['finance'],
  GS: ['finance'],
  MS: ['finance'],
  C: ['finance'],
  V: ['finance'],
  MA: ['finance'],

  // Healthcare / Pharma
  JNJ: ['healthcare'],
  PFE: ['healthcare'],
  UNH: ['healthcare'],
  ABBV: ['healthcare'],
  MRK: ['healthcare'],
  LLY: ['healthcare'],

  // Energy
  XOM: ['energy'],
  CVX: ['energy'],
  COP: ['energy'],

  // Streaming / Entertainment
  NFLX: ['streaming', 'technology'],
  DIS: ['streaming', 'retail'],
  WBD: ['streaming'],

  // Retail / E-commerce
  WMT: ['retail', 'ecommerce'],
  TGT: ['retail'],
  COST: ['retail'],
  HD: ['retail'],

  // Crypto-related
  COIN: ['crypto', 'finance'],
  MSTR: ['crypto', 'technology'],

  // Social Media
  SNAP: ['social_media', 'technology'],
  PINS: ['social_media', 'technology'],
  RDDT: ['social_media', 'technology']
};

// Company-specific Twitter accounts (official accounts)
export const COMPANY_ACCOUNTS = {
  AAPL: [{ handle: 'Apple', name: 'Apple', description: 'Official account' }],
  GOOGL: [{ handle: 'Google', name: 'Google', description: 'Official account' }],
  MSFT: [{ handle: 'Microsoft', name: 'Microsoft', description: 'Official account' }],
  META: [{ handle: 'Meta', name: 'Meta', description: 'Official account' }],
  AMZN: [{ handle: 'amazon', name: 'Amazon', description: 'Official account' }],
  NVDA: [{ handle: 'nvidia', name: 'NVIDIA', description: 'Official account' }],
  TSLA: [{ handle: 'Tesla', name: 'Tesla', description: 'Official account' }],
  NFLX: [{ handle: 'netflix', name: 'Netflix', description: 'Official account' }],
  AMD: [{ handle: 'AMD', name: 'AMD', description: 'Official account' }],
  INTC: [{ handle: 'intel', name: 'Intel', description: 'Official account' }]
};

/**
 * Get recommended news sources based on portfolio stocks
 * @param {string[]} symbols - Array of stock symbols
 * @returns {Object} Recommended sources organized by category
 */
export function getRecommendedSources(symbols) {
  const recommendations = {
    general: [...GENERAL_FINANCIAL_SOURCES],
    sector: [],
    company: []
  };

  const addedSectorHandles = new Set();
  const relevantSectors = new Set();

  symbols.forEach(symbol => {
    const upperSymbol = symbol.toUpperCase();

    // Get sector sources
    const sectors = STOCK_SECTORS[upperSymbol] || [];
    sectors.forEach(sector => {
      relevantSectors.add(sector);
      const sectorSources = SECTOR_SOURCES[sector] || [];
      sectorSources.forEach(source => {
        if (!addedSectorHandles.has(source.handle)) {
          addedSectorHandles.add(source.handle);
          recommendations.sector.push({
            ...source,
            sector,
            relevantStocks: [upperSymbol]
          });
        } else {
          // Add stock to existing source
          const existing = recommendations.sector.find(s => s.handle === source.handle);
          if (existing && !existing.relevantStocks.includes(upperSymbol)) {
            existing.relevantStocks.push(upperSymbol);
          }
        }
      });
    });

    // Get company-specific accounts
    const companyAccounts = COMPANY_ACCOUNTS[upperSymbol] || [];
    companyAccounts.forEach(account => {
      recommendations.company.push({
        ...account,
        symbol: upperSymbol
      });
    });
  });

  // Sort sector sources by number of relevant stocks
  recommendations.sector.sort((a, b) =>
    (b.relevantStocks?.length || 0) - (a.relevantStocks?.length || 0)
  );

  return {
    recommendations,
    sectors: Array.from(relevantSectors),
    totalSources: recommendations.general.length +
                  recommendations.sector.length +
                  recommendations.company.length
  };
}

/**
 * Generate a summary of news from tweets
 * @param {Array} tweets - Array of tweet objects
 * @param {string[]} symbols - Stock symbols to focus on
 * @returns {Object} Summary object with key insights
 */
export function generateNewsSummary(tweets, symbols) {
  if (!tweets || tweets.length === 0) {
    return {
      overview: 'No recent news found for your portfolio stocks.',
      byStock: {},
      sentiment: 'neutral',
      topMentions: []
    };
  }

  const byStock = {};
  const allMentions = [];

  // Group tweets by stock
  symbols.forEach(symbol => {
    byStock[symbol] = {
      count: 0,
      tweets: [],
      sources: new Set()
    };
  });

  tweets.forEach(tweet => {
    (tweet.matchedSymbols || []).forEach(symbol => {
      if (byStock[symbol]) {
        byStock[symbol].count++;
        byStock[symbol].tweets.push(tweet);
        byStock[symbol].sources.add(tweet.authorHandle);
      }
    });
    allMentions.push(tweet);
  });

  // Convert Sets to arrays and calculate stats
  Object.keys(byStock).forEach(symbol => {
    byStock[symbol].sources = Array.from(byStock[symbol].sources);
    byStock[symbol].tweets = byStock[symbol].tweets.slice(0, 5); // Top 5 tweets
  });

  // Get top mentioned stocks
  const topMentions = Object.entries(byStock)
    .map(([symbol, data]) => ({ symbol, count: data.count }))
    .filter(item => item.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // Simple sentiment analysis based on keywords
  const positiveWords = ['up', 'gain', 'bull', 'surge', 'high', 'growth', 'profit', 'beat', 'exceed', 'strong'];
  const negativeWords = ['down', 'loss', 'bear', 'drop', 'low', 'decline', 'miss', 'weak', 'fall', 'crash'];

  let positiveCount = 0;
  let negativeCount = 0;

  tweets.forEach(tweet => {
    const content = (tweet.content || '').toLowerCase();
    positiveWords.forEach(word => {
      if (content.includes(word)) positiveCount++;
    });
    negativeWords.forEach(word => {
      if (content.includes(word)) negativeCount++;
    });
  });

  let sentiment = 'neutral';
  if (positiveCount > negativeCount * 1.5) sentiment = 'positive';
  else if (negativeCount > positiveCount * 1.5) sentiment = 'negative';

  // Generate overview
  const totalTweets = tweets.length;
  const stocksWithMentions = topMentions.length;
  const overview = `Found ${totalTweets} relevant tweets across ${stocksWithMentions} stocks in your portfolio. ` +
    (topMentions.length > 0
      ? `Most discussed: $${topMentions[0].symbol} (${topMentions[0].count} mentions).`
      : '');

  return {
    overview,
    byStock,
    sentiment,
    topMentions,
    totalTweets,
    generatedAt: new Date().toISOString()
  };
}
