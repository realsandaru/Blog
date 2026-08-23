/* =========================================
   admin.js — Admin panel logic
   ========================================= */

// ── Config ────────────────────────────────
// Change this password before deploying!
const ADMIN_PASSWORD = 'sandariisgood';
const STORAGE_KEY    = 'blog_articles';

// ── State ─────────────────────────────────
let articles = [];
let editingId = null; // null = new, string = editing existing

// ── Helpers ───────────────────────────────
function slugify(str) {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 60);
}

function formatDate(iso) {
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}

function todayISO() {
  return new Date().toISOString().split('T')[0];
}

// ── Persistence ───────────────────────────
function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function save(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data, null, 2));
  refreshExport(data);
}

// ── Login ─────────────────────────────────
function setupLogin() {
  const btn    = document.getElementById('login-btn');
  const input  = document.getElementById('pw-input');
  const errMsg = document.getElementById('pw-error');

  function attempt() {
    if (input.value === ADMIN_PASSWORD) {
      document.getElementById('login-screen').style.display = 'none';
      document.getElementById('admin-main').classList.add('active');
      loadArticles();
    } else {
      errMsg.style.display = 'block';
      input.value = '';
      input.focus();
    }
  }

  btn.addEventListener('click', attempt);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') attempt(); });
}

// ── Load articles ─────────────────────────
async function loadArticles() {
  // Try localStorage first (user's drafts take precedence)
  const cached = load();
  if (cached) {
    articles = cached;
    renderTable();
    refreshExport(articles);
    return;
  }

  // Fall back to articles.json
  try {
    const res = await fetch('./articles.json?t=' + Date.now());
    if (res.ok) articles = await res.json();
  } catch (_) { articles = []; }

  save(articles);
  renderTable();
}

// ── Render table ──────────────────────────
function renderTable() {
  const tbody  = document.getElementById('articles-tbody');
  const noMsg  = document.getElementById('no-articles-msg');
  tbody.innerHTML = '';

  if (!articles.length) {
    noMsg.style.display = 'block';
    return;
  }

  noMsg.style.display = 'none';

  const sorted = [...articles].sort((a, b) => new Date(b.date) - new Date(a.date));

  sorted.forEach(art => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="col-title">${art.title}</td>
      <td class="col-date">${formatDate(art.date)}</td>
      <td class="col-tags">${(art.tags || []).join(', ')}</td>
      <td>
        <div class="table-actions">
          <button class="btn btn-secondary" data-edit="${art.id}" style="padding:5px 12px;font-size:0.78rem;">Edit</button>
          <button class="btn btn-danger"    data-del="${art.id}"  style="padding:5px 12px;font-size:0.78rem;">Delete</button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });

  // Attach events
  tbody.querySelectorAll('[data-edit]').forEach(btn =>
    btn.addEventListener('click', () => openEditor(btn.dataset.edit))
  );
  tbody.querySelectorAll('[data-del]').forEach(btn =>
    btn.addEventListener('click', () => deleteArticle(btn.dataset.del))
  );
}

// ── Editor ────────────────────────────────
function openEditor(id) {
  editingId = id || null;
  const isNew = !id;

  document.getElementById('editor-heading').textContent = isNew ? 'New article' : 'Edit article';
  document.getElementById('articles-section').style.display = 'none';
  document.getElementById('export-section').style.display = 'none';
  document.getElementById('editor-section').classList.add('active');

  if (isNew) {
    document.getElementById('art-title').value   = '';
    document.getElementById('art-date').value    = todayISO();
    document.getElementById('art-tags').value    = '';
    document.getElementById('art-summary').value = '';
    document.getElementById('art-content').value = '';
  } else {
    const art = articles.find(a => a.id === id);
    if (!art) return;
    document.getElementById('art-title').value   = art.title   || '';
    document.getElementById('art-date').value    = art.date    || todayISO();
    document.getElementById('art-tags').value    = (art.tags || []).join(', ');
    document.getElementById('art-summary').value = art.summary || '';
    document.getElementById('art-content').value = art.content || '';
  }

  document.getElementById('art-title').focus();
}

function closeEditor() {
  editingId = null;
  document.getElementById('editor-section').classList.remove('active');
  document.getElementById('articles-section').style.display = 'block';
  document.getElementById('export-section').style.display = 'block';
}

function saveArticle() {
  const title   = document.getElementById('art-title').value.trim();
  const date    = document.getElementById('art-date').value;
  const tags    = document.getElementById('art-tags').value.split(',').map(t => t.trim()).filter(Boolean);
  const summary = document.getElementById('art-summary').value.trim();
  const content = document.getElementById('art-content').value.trim();

  if (!title)   { alert('Title is required.'); return; }
  if (!date)    { alert('Date is required.'); return; }
  if (!content) { alert('Content is required.'); return; }

  if (editingId) {
    // Update existing
    const idx = articles.findIndex(a => a.id === editingId);
    if (idx !== -1) {
      articles[idx] = { ...articles[idx], title, date, tags, summary, content };
    }
  } else {
    // New article
    const id = slugify(title) || uid();
    // Ensure unique id
    const finalId = articles.find(a => a.id === id) ? uid() : id;
    articles.push({ id: finalId, title, date, tags, summary, content });
  }

  save(articles);
  renderTable();
  closeEditor();
  showToast('Article saved. Remember to export and deploy!');
}

function deleteArticle(id) {
  const art = articles.find(a => a.id === id);
  if (!art) return;
  if (!confirm(`Delete "${art.title}"? This cannot be undone.`)) return;
  articles = articles.filter(a => a.id !== id);
  save(articles);
  renderTable();
  showToast('Article deleted.');
}

// ── Export ────────────────────────────────
function refreshExport(data) {
  const el = document.getElementById('export-json');
  if (el) el.value = JSON.stringify(data, null, 2);
}

// ── Init ──────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  setupLogin();

  document.getElementById('new-article-btn').addEventListener('click', () => openEditor(null));
  document.getElementById('cancel-edit-btn').addEventListener('click', closeEditor);
  document.getElementById('save-article-btn').addEventListener('click', saveArticle);

  document.getElementById('copy-json-btn').addEventListener('click', () => {
    const el = document.getElementById('export-json');
    navigator.clipboard.writeText(el.value).then(() => {
      showToast('Copied to clipboard!');
    }).catch(() => {
      el.select();
      document.execCommand('copy');
      showToast('Copied!');
    });
  });
});
