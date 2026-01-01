// Stock Twitter Feed - Frontend Application

const API_BASE = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? 'http://localhost:3000/api'
  : '/api';

// State
let state = {
  twitterHandle: '',
  portfolio: [],
  feed: [],
  loading: false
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
  stockFilter: document.getElementById('stock-filter'),
  timeFilter: document.getElementById('time-filter'),
  refreshBtn: document.getElementById('refresh-btn'),
  resetLink: document.getElementById('reset-link')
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
  elements.stockFilter.addEventListener('change', filterFeed);
  elements.timeFilter.addEventListener('change', fetchFeed);
  elements.resetLink.addEventListener('click', (e) => {
    e.preventDefault();
    if (confirm('Reset all configuration and start over?')) {
      resetState();
    }
  });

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
  showFeedSection();
  fetchFeed();
}

function showFeedSection() {
  elements.setupSection.classList.add('hidden');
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
  const filter = elements.stockFilter.value;

  let filtered = state.feed;
  if (filter !== 'all') {
    filtered = state.feed.filter(item =>
      item.matchedSymbols && item.matchedSymbols.includes(filter)
    );
  }

  if (filtered.length === 0) {
    elements.feedEmpty.classList.remove('hidden');
    elements.feedContent.innerHTML = '';
    return;
  }

  elements.feedEmpty.classList.add('hidden');

  const html = filtered.map(item => `
    <article class="feed-item">
      <div class="feed-item-header">
        <div class="avatar">${getInitials(item.authorName || item.authorHandle)}</div>
        <div class="feed-item-meta">
          <div class="feed-item-author">${escapeHtml(item.authorName || item.authorHandle)}</div>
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
