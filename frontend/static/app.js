/* ═════════════════════════════════════════════════════════
   SpamShield — Frontend Application Logic
   Communicates with FastAPI backend at /api/*
═════════════════════════════════════════════════════════ */

const API = '';   // same origin — FastAPI serves the HTML

// ── Example messages ─────────────────────────────────────
const EXAMPLES = {
  spam1: "Congratulations! You've been selected as a winner of our weekly lottery. To claim your £1,000 prize, reply WIN to 83600 or call 09061701461.",
  spam2: "URGENT: Your PayPal account has been limited! Verify your identity immediately to avoid suspension. Click: http://paypal-secure-verify.com/login",
  ham1:  "Hey! Are you coming to the match tonight? Let me know if you need a ride, I'm leaving around 7.",
  ham2:  "Hi team, please find attached the agenda for tomorrow's 10am meeting. Let me know if you have any items to add before end of day."
};

// ── State ─────────────────────────────────────────────────
let lastDonutData = null;


// ── Utilities ─────────────────────────────────────────────
function showToast(msg, type = 'info') {
  const c = document.getElementById('toast-container');
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.textContent = msg;
  c.appendChild(t);
  setTimeout(() => t.remove(), 3100);
}

function setLoading(on) {
  document.getElementById('loading-overlay').classList.toggle('hidden', !on);
}

function showView(name) {
  document.querySelectorAll('.view').forEach(v => {
    v.classList.toggle('active', v.id === `view-${name}`);
    v.classList.toggle('hidden', v.id !== `view-${name}`);
  });
  document.querySelectorAll('.nav-btn').forEach(b => {
    b.classList.toggle('active', b.id === `nav-${name}`);
  });
}

function formatUptime(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

function timeAgo(isoString) {
  const diff = (Date.now() - new Date(isoString)) / 1000;
  if (diff < 60) return `${Math.floor(diff)}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

async function apiFetch(path, options = {}) {
  const res = await fetch(API + path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || 'Request failed');
  }
  return res.json();
}


// ── Health Check ─────────────────────────────────────────
async function checkHealth() {
  const dot  = document.getElementById('api-status').querySelector('.status-dot');
  const text = document.getElementById('api-status').querySelector('.status-text');
  try {
    await apiFetch('/api/health');
    dot.className  = 'status-dot online';
    text.textContent = 'API Online';
  } catch {
    dot.className  = 'status-dot offline';
    text.textContent = 'API Offline';
  }
}


// ── Classify Single ───────────────────────────────────────
function setExample(key) {
  const ta = document.getElementById('message-input');
  ta.value = EXAMPLES[key];
  updateCharCount();
  ta.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function updateCharCount() {
  const msg = document.getElementById('message-input').value;
  document.getElementById('char-count').textContent = msg.length;
  document.getElementById('clear-btn').style.display = msg.length > 0 ? 'block' : 'none';
}

function clearInput() {
  document.getElementById('message-input').value = '';
  updateCharCount();
  document.getElementById('result-card').classList.add('hidden');
}

async function classify() {
  const message = document.getElementById('message-input').value.trim();
  if (!message) { showToast('Please enter a message first', 'error'); return; }

  const btn = document.getElementById('classify-btn');
  btn.disabled = true;
  btn.innerHTML = '<span class="btn-icon">⏳</span> Analyzing…';

  try {
    const data = await apiFetch('/api/classify', {
      method: 'POST',
      body: JSON.stringify({ message }),
    });
    renderResult(data);
  } catch (err) {
    showToast(`Error: ${err.message}`, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<span class="btn-icon">⚡</span> Analyze Message';
  }
}

function renderResult(data) {
  const card    = document.getElementById('result-card');
  const badge   = document.getElementById('result-badge');
  const confVal = document.getElementById('conf-value');
  const fill    = document.getElementById('conf-fill');
  const pre     = document.getElementById('preprocessed-text');

  card.classList.remove('hidden', 'spam-result', 'ham-result');
  badge.className = `result-badge ${data.is_spam ? 'spam' : 'ham'}`;

  if (data.is_spam) {
    badge.innerHTML = '🚫 SPAM DETECTED';
    card.classList.add('spam-result');
  } else {
    badge.innerHTML = '✅ LEGITIMATE';
    card.classList.add('ham-result');
  }

  confVal.textContent = `${data.confidence}%`;
  pre.textContent     = data.preprocessed_text || '(empty after preprocessing)';

  // Animate confidence bar
  fill.style.width = '0';
  requestAnimationFrame(() => {
    requestAnimationFrame(() => { fill.style.width = `${data.confidence}%`; });
  });

  card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}


// ── Batch Classify ────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const batchInput = document.getElementById('batch-input');
  if (batchInput) {
    batchInput.addEventListener('input', () => {
      const lines = batchInput.value.split('\n').filter(l => l.trim()).length;
      document.getElementById('batch-count').textContent = `${lines} message${lines !== 1 ? 's' : ''}`;
    });
  }
});

async function classifyBatch() {
  const raw = document.getElementById('batch-input').value;
  const messages = raw.split('\n').map(l => l.trim()).filter(Boolean);

  if (!messages.length) { showToast('Enter at least one message', 'error'); return; }
  if (messages.length > 50) { showToast('Maximum 50 messages per batch', 'error'); return; }

  const btn = document.getElementById('batch-btn');
  btn.disabled = true;
  btn.innerHTML = '<span class="btn-icon">⏳</span> Processing…';
  setLoading(true);

  try {
    const data = await apiFetch('/api/classify/batch', {
      method: 'POST',
      body: JSON.stringify({ messages }),
    });
    renderBatch(data.results);
  } catch (err) {
    showToast(`Error: ${err.message}`, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<span class="btn-icon">⚡</span> Analyze All';
    setLoading(false);
  }
}

function renderBatch(results) {
  const container = document.getElementById('batch-results');
  const summary   = document.getElementById('batch-summary');
  const list      = document.getElementById('batch-list');

  const spamCount = results.filter(r => r.is_spam).length;
  const hamCount  = results.length - spamCount;

  summary.innerHTML = `
    <span class="summary-pill total">📊 ${results.length} Total</span>
    <span class="summary-pill spam">🚫 ${spamCount} Spam</span>
    <span class="summary-pill ham">✅ ${hamCount} Legitimate</span>
  `;

  list.innerHTML = results.map((r, i) => `
    <div class="batch-item ${r.is_spam ? 'spam' : 'ham'}">
      <span class="batch-label ${r.is_spam ? 'spam' : 'ham'}">${r.is_spam ? 'SPAM' : 'HAM'}</span>
      <span class="batch-msg">${escapeHtml(r.original_text)}</span>
      <span class="batch-conf ${r.is_spam ? 'spam' : 'ham'}">${r.confidence}%</span>
    </div>
  `).join('');

  container.classList.remove('hidden');
  container.scrollIntoView({ behavior: 'smooth', block: 'start' });
}


// ── History ───────────────────────────────────────────────
async function loadHistory() {
  const list = document.getElementById('history-list');
  list.innerHTML = `<div class="loading-state"><div class="spinner"></div><p>Loading…</p></div>`;

  try {
    const data = await apiFetch('/api/history?limit=50');
    if (!data.length) {
      list.innerHTML = `<div class="empty-state"><span style="font-size:2.5rem">📭</span><p>No predictions yet. Classify a message first!</p></div>`;
      return;
    }
    list.innerHTML = data.map(item => `
      <div class="history-item ${item.is_spam ? 'spam' : 'ham'}">
        <div class="history-badge ${item.is_spam ? 'spam' : 'ham'}">${item.is_spam ? '🚫' : '✅'}</div>
        <div class="history-body">
          <div class="history-msg">${escapeHtml(item.original_text)}</div>
          <div class="history-meta">${timeAgo(item.timestamp)}</div>
        </div>
        <div class="history-conf">
          <div class="history-conf-val ${item.is_spam ? 'spam' : 'ham'}">${item.confidence}%</div>
        </div>
      </div>
    `).join('');
  } catch (err) {
    list.innerHTML = `<div class="empty-state"><span style="color:var(--spam-color)">⚠️ ${err.message}</span></div>`;
  }
}

async function clearHistory() {
  if (!confirm('Clear all prediction history?')) return;
  try {
    await apiFetch('/api/history', { method: 'DELETE' });
    showToast('History cleared', 'success');
    loadHistory();
  } catch (err) {
    showToast(`Error: ${err.message}`, 'error');
  }
}


// ── Stats ─────────────────────────────────────────────────
async function loadStats() {
  try {
    const data = await apiFetch('/api/stats');
    document.getElementById('stat-total').textContent  = data.total_predictions;
    document.getElementById('stat-spam').textContent   = data.spam_count;
    document.getElementById('stat-ham').textContent    = data.ham_count;
    document.getElementById('stat-rate').textContent   = `${data.spam_rate}%`;
    document.getElementById('stat-uptime').textContent = formatUptime(data.uptime_seconds);
    drawDonut(data.spam_count, data.ham_count);
  } catch (err) {
    showToast(`Stats error: ${err.message}`, 'error');
  }
}

function drawDonut(spam, ham) {
  const canvas = document.getElementById('donut-canvas');
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const cx = W / 2, cy = H / 2, r = 80, iR = 52;
  const total = spam + ham;

  ctx.clearRect(0, 0, W, H);

  if (total === 0) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = r - iR;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.font = '600 13px Inter';
    ctx.textAlign = 'center';
    ctx.fillText('No data', cx, cy + 5);

    const legend = document.getElementById('donut-legend');
    legend.innerHTML = `<div class="legend-item"><div class="legend-dot" style="background:rgba(255,255,255,0.1)"></div><span style="color:var(--text-muted)">No data yet</span></div>`;
    return;
  }

  const slices = [
    { value: spam, color: '#ff4d6d', label: 'Spam' },
    { value: ham,  color: '#22d3a5', label: 'Legitimate' },
  ].filter(s => s.value > 0);

  let startAngle = -Math.PI / 2;
  const gap = 0.03;

  slices.forEach(slice => {
    const angle = (slice.value / total) * (Math.PI * 2 - gap * slices.length);
    ctx.beginPath();
    ctx.arc(cx, cy, r, startAngle + gap / 2, startAngle + angle + gap / 2);
    ctx.arc(cx, cy, iR, startAngle + angle + gap / 2, startAngle + gap / 2, true);
    ctx.closePath();
    ctx.fillStyle = slice.color;
    ctx.shadowColor = slice.color;
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.shadowBlur = 0;
    startAngle += angle + gap;
  });

  // Center text
  ctx.fillStyle = 'rgba(241,241,248,0.9)';
  ctx.font = `800 ${total > 999 ? '18' : '22'}px Inter`;
  ctx.textAlign = 'center';
  ctx.fillText(total, cx, cy - 4);
  ctx.font = '500 11px Inter';
  ctx.fillStyle = 'rgba(139,143,168,0.8)';
  ctx.fillText('messages', cx, cy + 16);

  // Legend
  const legend = document.getElementById('donut-legend');
  legend.innerHTML = slices.map(s => `
    <div class="legend-item">
      <div class="legend-dot" style="background:${s.color};box-shadow:0 0 6px ${s.color}44"></div>
      <span style="color:var(--text-secondary)">${s.label}</span>
      <span style="color:var(--text-muted);margin-left:auto;padding-left:1rem">${s.value} (${((s.value/total)*100).toFixed(1)}%)</span>
    </div>
  `).join('');
}


// ── Helpers ───────────────────────────────────────────────
function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}


// ── Event Listeners ───────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Char counter
  const ta = document.getElementById('message-input');
  if (ta) {
    ta.addEventListener('input', updateCharCount);
    // Allow Ctrl+Enter to submit
    ta.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') classify();
    });
  }

  // Initial health check, repeat every 30s
  checkHealth();
  setInterval(checkHealth, 30000);

  // Show classify view on load
  showView('classify');
});
