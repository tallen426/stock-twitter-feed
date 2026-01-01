// Stock Twitter Feed - Frontend Application

const API_BASE = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? 'http://localhost:3000/api'
  : '/api';

// State
let state = {
  twitterHandle: '',
  portfolio: [],
  feed: [],
  newsFeed: [],
  loading: false,
  selectedSources: [],
  recommendations: null,
  summary: null
};

// DOM Elements
const elements = {
  themeToggle: document.getElementById('theme-toggle'),
  twitterHandle: document.getElementById('twitter-handle'),
  csvUpload: document.getElementById('csv-upload'),
  uploadArea: document.getElementById('upload-area'),
  csvPreview: document.getElementById('csv-preview'),
  startBtn: document.getElementById('start-btn'),
  setupSection: document.getElementById('setup-section'),
  feedSection: document.getElementById('feed-section'),
  feedContent: document.getElementById('feed-content'),
  feedLoading: document.getElementById('feed-loading'),
  feedEmpty: document.getElementById('feed-empty'),
  portfolioSummary: document.getElementById('portfolio-summary'),
  sourceFilter: document.getElementById('source-filter'),
  stockFilter: document.getElementById('stock-filter'),
  timeFilter: document.getElementById('time-filter'),
  summaryBtn: document.getElementById('summary-btn'),
  refreshBtn: document.getElementById('refresh-btn'),
  resetLink: document.getElementById('reset-link'),
  // Sources section
  sourcesSection: document.getElementById('sources-section'),
  sourcesLoading: document.getElementById('sources-loading'),
  generalSources: document.getElementById('general-sources'),
  sectorSources: document.getElementById('sector-sources'),
  companySources: document.getElementById('company-sources'),
  sectorTags: document.getElementById('sector-tags'),
  selectAllSources: document.getElementById('select-all-sources'),
  fetchSourcesBtn: document.getElementById('fetch-sources-btn'),
  // Summary section
  summarySection: document.getElementById('summary-section'),
  closeSummary: document.getElementById('close-summary'),
  totalTweets: document.getElementById('total-tweets'),
  sentiment: document.getElementById('sentiment'),
  topMentions: document.getElementById('top-mentions'),
  summaryByStock: document.getElementById('summary-by-stock')
};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  loadSavedState();
  setupEventListeners();
  checkStartButton();
});

// Theme Management
function initTheme() {
  const savedTheme = localStorage.getItem('theme') || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);
  updateThemeIcon(savedTheme);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('theme', next);
  updateThemeIcon(next);
}

function updateThemeIcon(theme) {
  elements.themeToggle.querySelector('.icon').textContent = theme === 'dark' ? '☀️' : '🌙';
}

// State Management
function loadSavedState() {
  const saved = localStorage.getItem('stockFeedState');
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      state = { ...state, ...parsed };

      if (state.twitterHandle) {
        elements.twitterHandle.value = state.twitterHandle;
      }

      if (state.portfolio.length > 0) {
        renderCsvPreview();
      }

      // If we have both, show the feed
      if (state.twitterHandle && state.portfolio.length > 0) {
        showFeedSection();
        fetchFeed();
      }
    } catch (e) {
      console.error('Failed to load saved state:', e);
    }
  }
}

function saveState() {
  localStorage.setItem('stockFeedState', JSON.stringify({
    twitterHandle: state.twitterHandle,
    portfolio: state.portfolio
  }));
}

function resetState() {
  state = { twitterHandle: '', portfolio: [], feed: [], loading: false };
  localStorage.removeItem('stockFeedState');
  elements.twitterHandle.value = '';
  elements.csvPreview.classList.add('hidden');
  elements.csvPreview.innerHTML = '';
  elements.feedSection.classList.add('hidden');
  elements.setupSection.classList.remove('hidden');
  checkStartButton();
}

// Event Listeners
function setupEventListeners() {
  elements.themeToggle.addEventListener('click', toggleTheme);

  elements.twitterHandle.addEventListener('input', (e) => {
    state.twitterHandle = e.target.value.replace('@', '').trim();
    checkStartButton();
  });

  elements.csvUpload.addEventListener('change', handleFileUpload);

  // Drag and drop
  elements.uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    elements.uploadArea.classList.add('dragover');
  });

  elements.uploadArea.addEventListener('dragleave', () => {
    elements.uploadArea.classList.remove('dragover');
  });

  elements.uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    elements.uploadArea.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    if (file && file.name.endsWith('.csv')) {
      handleFile(file);
    }
  });

  elements.uploadArea.addEventListener('click', () => {
    elements.csvUpload.click();
  });

  elements.startBtn.addEventListener('click', startMonitoring);
  elements.refreshBtn.addEventListener('click', fetchFeed);
  elements.sourceFilter.addEventListener('change', filterFeed);
  elements.stockFilter.addEventListener('change', filterFeed);
  elements.timeFilter.addEventListener('change', fetchFeed);
  elements.resetLink.addEventListener('click', (e) => {
    e.preventDefault();
    if (confirm('Reset all configuration and start over?')) {
      resetState();
    }
  });

  // Summary button
  elements.summaryBtn.addEventListener('click', showSummary);
  elements.closeSummary.addEventListener('click', hideSummary);

  // Sources section
  elements.selectAllSources.addEventListener('click', toggleSelectAllSources);
  elements.fetchSourcesBtn.addEventListener('click', fetchFromSources);

  // Keyboard navigation
  document.addEventListener('keydown', handleKeyboard);
}

function handleKeyboard(e) {
  if (elements.feedSection.classList.contains('hidden')) return;

  const items = document.querySelectorAll('.feed-item');
  const focused = document.querySelector('.feed-item.focused');
  let currentIndex = focused ? Array.from(items).indexOf(focused) : -1;

  if (e.key === 'j' || e.key === 'ArrowDown') {
    e.preventDefault();
    if (focused) focused.classList.remove('focused');
    currentIndex = Math.min(currentIndex + 1, items.length - 1);
    items[currentIndex]?.classList.add('focused');
    items[currentIndex]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } else if (e.key === 'k' || e.key === 'ArrowUp') {
    e.preventDefault();
    if (focused) focused.classList.remove('focused');
    currentIndex = Math.max(currentIndex - 1, 0);
    items[currentIndex]?.classList.add('focused');
    items[currentIndex]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } else if (e.key === 'Enter' && focused) {
    const link = focused.querySelector('a[target="_blank"]');
    if (link) window.open(link.href, '_blank');
  } else if (e.key === 'r') {
    fetchFeed();
  }
}

// File Handling
function handleFileUpload(e) {
  const file = e.target.files[0];
  if (file) {
    handleFile(file);
  }
}

function handleFile(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    parseCSV(e.target.result);
  };
  reader.readAsText(file);
}

function parseCSV(content) {
  const lines = content.trim().split('\n');
  const portfolio = [];

  // Try to detect if first row is header
  const firstLine = lines[0].toLowerCase();
  const hasHeader = firstLine.includes('symbol') || firstLine.includes('ticker') ||
                    firstLine.includes('stock') || firstLine.includes('name');

  const startIndex = hasHeader ? 1 : 0;

  for (let i = startIndex; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // Handle quoted CSV fields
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

  state.portfolio = portfolio;
  renderCsvPreview();
  checkStartButton();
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

function renderCsvPreview() {
  if (state.portfolio.length === 0) {
    elements.csvPreview.classList.add('hidden');
    return;
  }

  const html = `
    <table>
      <thead>
        <tr>
          <th>Symbol</th>
          <th>Name</th>
          <th>Shares</th>
        </tr>
      </thead>
      <tbody>
        ${state.portfolio.slice(0, 10).map(stock => `
          <tr>
            <td><strong>${escapeHtml(stock.symbol)}</strong></td>
            <td>${escapeHtml(stock.name)}</td>
            <td>${stock.shares || '-'}</td>
          </tr>
        `).join('')}
        ${state.portfolio.length > 10 ? `
          <tr>
            <td colspan="3" style="text-align: center; color: var(--text-muted)">
              ... and ${state.portfolio.length - 10} more stocks
            </td>
          </tr>
        ` : ''}
      </tbody>
    </table>
  `;

  elements.csvPreview.innerHTML = html;
  elements.csvPreview.classList.remove('hidden');
}

function checkStartButton() {
  elements.startBtn.disabled = !state.twitterHandle || state.portfolio.length === 0;
}

// Feed Management
function startMonitoring() {
  saveState();
  showSourcesSection();
}

function showSourcesSection() {
  elements.setupSection.classList.add('hidden');
  elements.sourcesSection.classList.remove('hidden');
  fetchRecommendedSources();
}

function showFeedSection() {
  elements.setupSection.classList.add('hidden');
  elements.sourcesSection.classList.add('hidden');
  elements.feedSection.classList.remove('hidden');
  renderPortfolioSummary();
  updateStockFilter();
}

function renderPortfolioSummary() {
  const html = state.portfolio.map(stock => `
    <span class="stock-tag" data-symbol="${escapeHtml(stock.symbol)}">
      $${escapeHtml(stock.symbol)}
      <span class="count">0</span>
    </span>
  `).join('');

  elements.portfolioSummary.innerHTML = html;
}

function updateStockFilter() {
  const options = ['<option value="all">All Stocks</option>'];
  state.portfolio.forEach(stock => {
    options.push(`<option value="${escapeHtml(stock.symbol)}">$${escapeHtml(stock.symbol)}</option>`);
  });
  elements.stockFilter.innerHTML = options.join('');
}

async function fetchFeed() {
  if (state.loading) return;

  state.loading = true;
  elements.feedLoading.classList.remove('hidden');
  elements.feedContent.innerHTML = '';
  elements.feedEmpty.classList.add('hidden');

  try {
    const timeFilter = elements.timeFilter.value;
    const symbols = state.portfolio.map(s => s.symbol).join(',');

    const response = await fetch(`${API_BASE}/feed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        twitterHandle: state.twitterHandle,
        symbols: symbols,
        timeRange: timeFilter
      })
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    const data = await response.json();
    state.feed = data.feed || [];

    updateMentionCounts(data.counts || {});
    renderFeed();
  } catch (error) {
    console.error('Failed to fetch feed:', error);
    elements.feedContent.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">⚠️</span>
        <p>Failed to fetch feed</p>
        <small>${escapeHtml(error.message)}</small>
      </div>
    `;
  } finally {
    state.loading = false;
    elements.feedLoading.classList.add('hidden');
  }
}

function updateMentionCounts(counts) {
  state.portfolio.forEach(stock => {
    const tag = document.querySelector(`.stock-tag[data-symbol="${stock.symbol}"]`);
    if (tag) {
      const countEl = tag.querySelector('.count');
      countEl.textContent = counts[stock.symbol] || 0;
    }
  });
}

function filterFeed() {
  renderFeed();
}

function renderFeed() {
  const stockFilter = elements.stockFilter.value;
  const sourceFilter = elements.sourceFilter.value;

  // Combine feeds
  let allFeed = [...state.feed, ...state.newsFeed];

  // Filter by source type
  if (sourceFilter === 'following') {
    allFeed = allFeed.filter(item => !item.isNewsSource);
  } else if (sourceFilter === 'news') {
    allFeed = allFeed.filter(item => item.isNewsSource);
  }

  // Filter by stock
  if (stockFilter !== 'all') {
    allFeed = allFeed.filter(item =>
      item.matchedSymbols && item.matchedSymbols.includes(stockFilter)
    );
  }

  // Sort by timestamp
  allFeed.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  if (allFeed.length === 0) {
    elements.feedEmpty.classList.remove('hidden');
    elements.feedContent.innerHTML = '';
    return;
  }

  elements.feedEmpty.classList.add('hidden');

  const html = allFeed.map(item => `
    <article class="feed-item ${item.isNewsSource ? 'news-source' : ''}">
      <div class="feed-item-header">
        <div class="avatar">${getInitials(item.authorName || item.authorHandle)}</div>
        <div class="feed-item-meta">
          <div class="feed-item-author">
            ${escapeHtml(item.authorName || item.authorHandle)}
            ${item.isNewsSource ? '<span class="news-badge">News</span>' : ''}
          </div>
          <div class="feed-item-handle">@${escapeHtml(item.authorHandle)}</div>
        </div>
        <div class="feed-item-time">${formatTime(item.timestamp)}</div>
      </div>
      <div class="feed-item-content">${highlightStocks(item.content, item.matchedSymbols)}</div>
      <div class="feed-item-footer">
        <span>Stocks: ${(item.matchedSymbols || []).map(s => '$' + s).join(', ')}</span>
        <a href="${escapeHtml(item.url)}" target="_blank" rel="noopener">View on X</a>
      </div>
    </article>
  `).join('');

  elements.feedContent.innerHTML = html;
}

// Utilities
function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function getInitials(name) {
  if (!name) return '?';
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

function formatTime(timestamp) {
  if (!timestamp) return '';

  const date = new Date(timestamp);
  const now = new Date();
  const diff = now - date;

  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m`;
  if (hours < 24) return `${hours}h`;
  if (days < 7) return `${days}d`;

  return date.toLocaleDateString();
}

function highlightStocks(text, symbols) {
  if (!text || !symbols || symbols.length === 0) return escapeHtml(text);

  let result = escapeHtml(text);

  symbols.forEach(symbol => {
    const regex = new RegExp(`(\\$${symbol}|\\b${symbol}\\b)`, 'gi');
    result = result.replace(regex, '<span class="stock-mention">$1</span>');
  });

  return result;
}

// ============================================
// News Sources Functions
// ============================================

async function fetchRecommendedSources() {
  elements.sourcesLoading.classList.remove('hidden');

  try {
    const symbols = state.portfolio.map(s => s.symbol).join(',');

    const response = await fetch(`${API_BASE}/sources/recommend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ symbols })
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    const data = await response.json();
    state.recommendations = data;

    renderSources(data);
  } catch (error) {
    console.error('Failed to fetch sources:', error);
    // Show error but continue to feed
    showFeedSection();
    fetchFeed();
  } finally {
    elements.sourcesLoading.classList.add('hidden');
  }
}

function renderSources(data) {
  const { recommendations, sectors } = data;

  // Render sector tags
  if (sectors && sectors.length > 0) {
    elements.sectorTags.innerHTML = sectors.map(sector =>
      `<span class="sector-tag">${escapeHtml(sector.replace('_', ' '))}</span>`
    ).join('');
  }

  // Render general sources
  renderSourceList(
    elements.generalSources.querySelector('.source-list'),
    recommendations.general.slice(0, 6),
    'general'
  );

  // Render sector sources
  renderSourceList(
    elements.sectorSources.querySelector('.source-list'),
    recommendations.sector.slice(0, 8),
    'sector'
  );

  // Render company sources
  if (recommendations.company.length > 0) {
    elements.companySources.classList.remove('hidden');
    renderSourceList(
      elements.companySources.querySelector('.source-list'),
      recommendations.company,
      'company'
    );
  } else {
    elements.companySources.classList.add('hidden');
  }

  // Add click handlers to source items
  document.querySelectorAll('.source-item').forEach(item => {
    item.addEventListener('click', (e) => {
      if (e.target.type !== 'checkbox') {
        const checkbox = item.querySelector('input[type="checkbox"]');
        checkbox.checked = !checkbox.checked;
      }
      item.classList.toggle('selected', item.querySelector('input').checked);
      updateFetchButton();
    });
  });

  updateFetchButton();
}

function renderSourceList(container, sources, type) {
  const html = sources.map(source => `
    <div class="source-item" data-handle="${escapeHtml(source.handle)}" data-type="${type}">
      <input type="checkbox" ${type === 'general' ? 'checked' : ''}>
      <div class="source-info">
        <div class="source-name">${escapeHtml(source.name)}</div>
        <div class="source-handle">@${escapeHtml(source.handle)}</div>
        <div class="source-description">${escapeHtml(source.description || '')}</div>
        ${source.relevantStocks ? `<div class="source-stocks">Covers: ${source.relevantStocks.map(s => '$' + s).join(', ')}</div>` : ''}
        ${source.symbol ? `<div class="source-stocks">$${escapeHtml(source.symbol)}</div>` : ''}
      </div>
    </div>
  `).join('');

  container.innerHTML = html;

  // Mark pre-selected items
  container.querySelectorAll('.source-item').forEach(item => {
    if (item.querySelector('input').checked) {
      item.classList.add('selected');
    }
  });
}

function toggleSelectAllSources() {
  const items = document.querySelectorAll('.source-item');
  const allSelected = Array.from(items).every(item => item.querySelector('input').checked);

  items.forEach(item => {
    const checkbox = item.querySelector('input');
    checkbox.checked = !allSelected;
    item.classList.toggle('selected', !allSelected);
  });

  elements.selectAllSources.textContent = allSelected ? 'Select All' : 'Deselect All';
  updateFetchButton();
}

function updateFetchButton() {
  const selectedCount = document.querySelectorAll('.source-item.selected').length;
  elements.fetchSourcesBtn.disabled = selectedCount === 0;
  elements.fetchSourcesBtn.textContent = selectedCount > 0
    ? `Fetch News from ${selectedCount} Sources`
    : 'Select Sources to Continue';
}

function getSelectedSources() {
  const selected = [];
  document.querySelectorAll('.source-item.selected').forEach(item => {
    selected.push({
      handle: item.dataset.handle,
      type: item.dataset.type
    });
  });
  return selected;
}

async function fetchFromSources() {
  state.selectedSources = getSelectedSources();

  // Show feed section and start loading
  showFeedSection();

  // Fetch from your Twitter following
  await fetchFeed();

  // Also fetch from selected news sources
  if (state.selectedSources.length > 0) {
    await fetchNewsFromSources();
  }
}

async function fetchNewsFromSources() {
  try {
    const symbols = state.portfolio.map(s => s.symbol).join(',');

    const response = await fetch(`${API_BASE}/sources/fetch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        symbols,
        sources: state.selectedSources
      })
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    const data = await response.json();
    state.newsFeed = data.feed || [];

    // Update counts with news feed data
    const allCounts = { ...data.counts };
    state.feed.forEach(item => {
      (item.matchedSymbols || []).forEach(symbol => {
        allCounts[symbol] = (allCounts[symbol] || 0) + 1;
      });
    });

    updateMentionCounts(allCounts);
    renderFeed();
  } catch (error) {
    console.error('Failed to fetch news sources:', error);
  }
}

// ============================================
// Summary Functions
// ============================================

async function showSummary() {
  const allFeed = [...state.feed, ...state.newsFeed];

  if (allFeed.length === 0) {
    alert('No data to summarize. Fetch some news first!');
    return;
  }

  try {
    const symbols = state.portfolio.map(s => s.symbol).join(',');

    const response = await fetch(`${API_BASE}/summary`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tweets: allFeed,
        symbols
      })
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    state.summary = await response.json();
    renderSummary(state.summary);

    elements.summarySection.classList.remove('hidden');
    elements.feedSection.classList.add('hidden');
  } catch (error) {
    console.error('Failed to generate summary:', error);
  }
}

function hideSummary() {
  elements.summarySection.classList.add('hidden');
  elements.feedSection.classList.remove('hidden');
}

function renderSummary(summary) {
  // Overview stats
  elements.totalTweets.textContent = summary.totalTweets || 0;

  const sentimentEl = elements.sentiment;
  sentimentEl.textContent = capitalize(summary.sentiment || 'neutral');
  sentimentEl.className = `stat-value sentiment ${summary.sentiment || 'neutral'}`;

  // Top mentions
  const mentionsList = elements.topMentions.querySelector('.mentions-list');
  if (summary.topMentions && summary.topMentions.length > 0) {
    mentionsList.innerHTML = summary.topMentions.map(item => `
      <div class="mention-badge">
        <span class="symbol">$${escapeHtml(item.symbol)}</span>
        <span class="count">${item.count} mentions</span>
      </div>
    `).join('');
  } else {
    mentionsList.innerHTML = '<p>No mentions found</p>';
  }

  // By stock summaries
  const stockSummaries = elements.summaryByStock.querySelector('.stock-summaries');
  const stockEntries = Object.entries(summary.byStock || {}).filter(([_, data]) => data.count > 0);

  if (stockEntries.length > 0) {
    stockSummaries.innerHTML = stockEntries.map(([symbol, data]) => `
      <div class="stock-summary-item">
        <div class="stock-summary-header">
          <span class="stock-summary-symbol">$${escapeHtml(symbol)}</span>
          <span class="stock-summary-count">${data.count} mentions</span>
        </div>
        <div class="stock-summary-sources">
          Sources: ${data.sources.slice(0, 5).map(s => '@' + s).join(', ')}
          ${data.sources.length > 5 ? ` +${data.sources.length - 5} more` : ''}
        </div>
      </div>
    `).join('');
  } else {
    stockSummaries.innerHTML = '<p>No stock-specific data available</p>';
  }
}

function capitalize(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}
