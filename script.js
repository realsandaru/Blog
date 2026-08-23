/* =========================================
   script.js — Blog frontend logic
   ========================================= */

const ARTICLES_URL = './articles.json';

let articles = [];

// ── Date formatting ───────────────────────
function formatDate(iso) {
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

// ── Simple markdown-like renderer ─────────
function renderContent(text) {
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const lines = escaped.split('\n');
  let html = '';
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.startsWith('## ')) {
      html += `<h2>${line.slice(3)}</h2>`;
    } else if (line.startsWith('### ')) {
      html += `<h3>${line.slice(4)}</h3>`;
    } else if (line.startsWith('&gt; ')) {
      html += `<blockquote><p>${inline(line.slice(5))}</p></blockquote>`;
    } else if (line === '') {
      // Skip blank lines between paragraphs
    } else {
      // Collect paragraph lines
      let para = line;
      while (i + 1 < lines.length && lines[i + 1] !== '' && !lines[i + 1].startsWith('#') && !lines[i + 1].startsWith('&gt;')) {
        i++;
        para += ' ' + lines[i];
      }
      html += `<p>${inline(para)}</p>`;
    }
    i++;
  }
  return html;
}

function inline(text) {
  return text
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
}

// ── Render article list ───────────────────
function renderList(data) {
  const list = document.getElementById('articles-list');
  const empty = document.getElementById('empty-state');
  list.innerHTML = '';

  if (!data || data.length === 0) {
    empty.style.display = 'block';
    return;
  }

  empty.style.display = 'none';

  // Sort newest first
  const sorted = [...data].sort((a, b) => new Date(b.date) - new Date(a.date));

  sorted.forEach(article => {
    const card = document.createElement('div');
    card.className = 'article-card';
    card.setAttribute('role', 'listitem');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', article.title);
    card.dataset.id = article.id;

    const tags = (article.tags || []).map(t => `<span class="tag">${t}</span>`).join('');

    card.innerHTML = `
      <div class="article-meta">
        <span class="article-date">${formatDate(article.date)}</span>
        <div class="article-tags">${tags}</div>
      </div>
      <div class="article-title">${article.title}</div>
      <div class="article-summary">${article.summary || ''}</div>
    `;

    card.addEventListener('click', () => showDetail(article));
    card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') showDetail(article); });

    list.appendChild(card);
  });
}

// ── Show article detail ───────────────────
function showDetail(article) {
  document.getElementById('list-view').style.display = 'none';
  const detail = document.getElementById('detail-view');
  detail.classList.add('active');

  document.getElementById('detail-meta').textContent = formatDate(article.date);
  document.getElementById('detail-title').textContent = article.title;

  const tagsEl = document.getElementById('detail-tags');
  tagsEl.innerHTML = (article.tags || []).map(t => `<span class="tag">${t}</span>`).join('');

  document.getElementById('detail-body').innerHTML = renderContent(article.content || '');

  document.title = `${article.title} — Sandaru Herath`;
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // Push state for browser back-button support
  history.pushState({ articleId: article.id }, '', `#${article.id}`);
}

// ── Show list ─────────────────────────────
function showList() {
  document.getElementById('list-view').style.display = 'block';
  const detail = document.getElementById('detail-view');
  detail.classList.remove('active');
  document.title = 'Sandaru Herath';
  history.pushState(null, '', window.location.pathname);
}

// ── Init ──────────────────────────────────
async function init() {
  // Back button
  document.getElementById('back-btn').addEventListener('click', showList);

  // Browser back/forward
  window.addEventListener('popstate', (e) => {
    if (e.state && e.state.articleId) {
      const article = articles.find(a => a.id === e.state.articleId);
      if (article) { showDetail(article); return; }
    }
    showList();
  });

  // Fetch articles
  try {
    const res = await fetch(ARTICLES_URL + '?t=' + Date.now());
    if (!res.ok) throw new Error('Failed to load articles');
    articles = await res.json();
    renderList(articles);
  } catch (err) {
    console.error('Could not load articles:', err);
    document.getElementById('empty-state').style.display = 'block';
    document.getElementById('empty-state').innerHTML = '<p>Could not load articles.</p>';
  }

  // Check if URL has a hash (deep link)
  const hash = window.location.hash.slice(1);
  if (hash) {
    const article = articles.find(a => a.id === hash);
    if (article) showDetail(article);
  }
}

document.addEventListener('DOMContentLoaded', init);
