import { ApifyClient } from 'apify-client';
import dotenv from 'dotenv';

dotenv.config();

const apifyClient = new ApifyClient({
  token: process.env.APIFY_API_TOKEN
});

// Twitter scraper actor IDs on Apify
const TWITTER_SCRAPER_ACTOR = 'apidojo/tweet-scraper';
const TWITTER_FOLLOWING_ACTOR = 'apidojo/twitter-user-scraper';

/**
 * Main function to scrape Twitter feed for stock mentions
 * @param {string} twitterHandle - The user's Twitter handle (without @)
 * @param {string[]} symbols - Array of stock symbols to search for
 * @returns {Object} Feed data with tweets and counts
 */
export async function scrapeTwitterFeed(twitterHandle, symbols) {
  console.log(`Starting Twitter scrape for @${twitterHandle}`);
  console.log(`Looking for mentions of: ${symbols.join(', ')}`);

  try {
    // Step 1: Get the list of accounts the user follows
    const following = await getFollowing(twitterHandle);
    console.log(`Found ${following.length} accounts that @${twitterHandle} follows`);

    if (following.length === 0) {
      console.log('No following found, returning empty feed');
      return { feed: [], counts: {} };
    }

    // Step 2: Get recent tweets from those accounts
    const tweets = await getTweetsFromAccounts(following, symbols);
    console.log(`Found ${tweets.length} tweets from following`);

    // Step 3: Filter tweets that mention any of the stock symbols
    const matchedTweets = filterTweetsForStocks(tweets, symbols);
    console.log(`Found ${matchedTweets.length} tweets mentioning portfolio stocks`);

    // Step 4: Calculate mention counts per symbol
    const counts = calculateCounts(matchedTweets);

    return {
      feed: matchedTweets,
      counts
    };
  } catch (error) {
    console.error('Scraper error:', error);

    // Return mock data if Apify is not configured
    if (!process.env.APIFY_API_TOKEN) {
      console.log('APIFY_API_TOKEN not configured, returning mock data');
      return getMockData(symbols);
    }

    throw error;
  }
}

/**
 * Get list of accounts a user follows
 */
async function getFollowing(handle) {
  if (!process.env.APIFY_API_TOKEN) {
    console.log('No Apify token, using mock following list');
    return getMockFollowing();
  }

  try {
    const run = await apifyClient.actor(TWITTER_FOLLOWING_ACTOR).call({
      handles: [handle],
      getFollowing: true,
      maxFollowing: 200, // Limit to avoid rate limits
    });

    const { items } = await apifyClient.dataset(run.defaultDatasetId).listItems();

    // Extract handles from following
    const following = items
      .filter(item => item.following)
      .flatMap(item => item.following.map(f => f.username || f.screen_name))
      .filter(Boolean);

    return [...new Set(following)]; // Remove duplicates
  } catch (error) {
    console.error('Error fetching following:', error);
    return [];
  }
}

/**
 * Get recent tweets from a list of accounts
 */
async function getTweetsFromAccounts(handles, symbols) {
  if (!process.env.APIFY_API_TOKEN) {
    return [];
  }

  try {
    // Create search queries for financial/stock-related content from these accounts
    const searchQueries = [];

    // Add symbol-specific searches
    symbols.forEach(symbol => {
      // Search for $SYMBOL mentions
      searchQueries.push(`$${symbol}`);
      // Search for stock symbol without $ sign
      searchQueries.push(`${symbol} stock`);
    });

    // Limit handles to avoid rate limits
    const limitedHandles = handles.slice(0, 50);

    const run = await apifyClient.actor(TWITTER_SCRAPER_ACTOR).call({
      searchTerms: searchQueries,
      maxTweets: 100,
      onlyVerified: false,
      maxTweetsPerQuery: 20,
    });

    const { items } = await apifyClient.dataset(run.defaultDatasetId).listItems();

    // Filter to only include tweets from accounts the user follows
    const handleSet = new Set(handles.map(h => h.toLowerCase()));

    return items.filter(tweet => {
      const authorHandle = (tweet.author?.username || tweet.user?.screen_name || '').toLowerCase();
      return handleSet.has(authorHandle);
    });
  } catch (error) {
    console.error('Error fetching tweets:', error);
    return [];
  }
}

/**
 * Filter tweets that mention any of the stock symbols
 */
function filterTweetsForStocks(tweets, symbols) {
  const symbolPatterns = symbols.map(symbol => ({
    symbol,
    patterns: [
      new RegExp(`\\$${symbol}\\b`, 'i'),           // $AAPL
      new RegExp(`\\b${symbol}\\b`, 'i'),            // AAPL (word boundary)
    ]
  }));

  return tweets
    .map(tweet => {
      const content = tweet.text || tweet.full_text || '';

      // Find matching symbols
      const matchedSymbols = [];
      symbolPatterns.forEach(({ symbol, patterns }) => {
        if (patterns.some(p => p.test(content))) {
          matchedSymbols.push(symbol);
        }
      });

      if (matchedSymbols.length === 0) return null;

      return {
        id: tweet.id || tweet.id_str,
        content: content,
        authorName: tweet.author?.name || tweet.user?.name || '',
        authorHandle: tweet.author?.username || tweet.user?.screen_name || '',
        timestamp: tweet.created_at || new Date().toISOString(),
        url: `https://twitter.com/${tweet.author?.username || tweet.user?.screen_name}/status/${tweet.id || tweet.id_str}`,
        matchedSymbols,
        likes: tweet.public_metrics?.like_count || tweet.favorite_count || 0,
        retweets: tweet.public_metrics?.retweet_count || tweet.retweet_count || 0
      };
    })
    .filter(Boolean)
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}

/**
 * Calculate mention counts per symbol
 */
function calculateCounts(tweets) {
  const counts = {};
  tweets.forEach(tweet => {
    (tweet.matchedSymbols || []).forEach(symbol => {
      counts[symbol] = (counts[symbol] || 0) + 1;
    });
  });
  return counts;
}

/**
 * Mock data for testing without Apify
 */
function getMockFollowing() {
  return [
    'elikibanchi', 'chaikibanchi', 'unusual_whales', 'zaboromir',
    'jimcramer', 'stockcats', 'MarketWatch', 'WSJ',
    'business', 'Bloomberg', 'CNBC', 'Investopedia'
  ];
}

function getMockData(symbols) {
  const mockTweets = [
    {
      id: '1',
      content: `Big moves in $${symbols[0]} today! The quarterly earnings exceeded expectations. Bulls are back in control.`,
      authorName: 'Market Watch Bot',
      authorHandle: 'marketwatchbot',
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      url: 'https://twitter.com/marketwatchbot/status/1',
      matchedSymbols: [symbols[0]],
      likes: 42,
      retweets: 12
    },
    {
      id: '2',
      content: `Breaking: ${symbols[0]} announces new partnership. Stock up 3% in after-hours trading. $${symbols[0]}`,
      authorName: 'Stock News Daily',
      authorHandle: 'stocknewsdaily',
      timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
      url: 'https://twitter.com/stocknewsdaily/status/2',
      matchedSymbols: [symbols[0]],
      likes: 156,
      retweets: 45
    },
    {
      id: '3',
      content: `Watching $${symbols[1] || symbols[0]} closely. Technical analysis shows strong support at current levels.`,
      authorName: 'Chart Master',
      authorHandle: 'chartmaster',
      timestamp: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
      url: 'https://twitter.com/chartmaster/status/3',
      matchedSymbols: [symbols[1] || symbols[0]],
      likes: 89,
      retweets: 23
    },
    {
      id: '4',
      content: `Thread on why I'm bullish on $${symbols[0]} long term: 1) Strong fundamentals 2) Growing market share 3) Excellent management team`,
      authorName: 'Investment Pro',
      authorHandle: 'investmentpro',
      timestamp: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
      url: 'https://twitter.com/investmentpro/status/4',
      matchedSymbols: [symbols[0]],
      likes: 234,
      retweets: 67
    },
    {
      id: '5',
      content: `$${symbols[2] || symbols[0]} just hit a 52-week high! Congratulations to all holders. What's your PT?`,
      authorName: 'Trader Tom',
      authorHandle: 'tradertom',
      timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      url: 'https://twitter.com/tradertom/status/5',
      matchedSymbols: [symbols[2] || symbols[0]],
      likes: 178,
      retweets: 34
    }
  ];

  const counts = {};
  mockTweets.forEach(tweet => {
    tweet.matchedSymbols.forEach(symbol => {
      counts[symbol] = (counts[symbol] || 0) + 1;
    });
  });

  return { feed: mockTweets, counts };
}

// CLI mode for testing
if (process.argv[1] && process.argv[1].includes('scraper.js')) {
  const handle = process.argv[2] || 'testuser';
  const symbols = (process.argv[3] || 'AAPL,TSLA,GOOGL').split(',');

  console.log('Running scraper in CLI mode...');
  scrapeTwitterFeed(handle, symbols)
    .then(data => {
      console.log('\nResults:');
      console.log(JSON.stringify(data, null, 2));
    })
    .catch(err => {
      console.error('Error:', err);
      process.exit(1);
    });
}
