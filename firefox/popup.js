// popup.js - WebDigest popup: entry, result view, export, history, Pro/Free status.
const api = (typeof browser !== 'undefined') ? browser : chrome;
const CAPTION = 'AI summary, informational only, may contain errors. Verify against the original page.';
let last = null;
// Cached Pro flag: export is a Pro feature, so the export row must follow the same
// gate as the Pro status line (real license check, not a demo unlock).
let isProNow = false;

async function getActiveTab() {
  const tabs = await api.tabs.query({ active: true, currentWindow: true });
  return tabs[0];
}
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s || '').replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]));

function render(r) {
  const out = $('out');
  if (!r || !r.ok) {
    out.innerHTML = '<div class="err">' + esc((r && r.error) || 'Could not summarize this page.') + '</div>';
    return;
  }
  let html = '';
  if (r.mocked) html += '<div class="demo">' + esc(r.summary) + '</div>';
  else {
    html += '<div class="card"><div class="muted" style="margin-bottom:4px">' + esc(r.title || '') +
      (r.source === 'transcript' ? ' <span class="tag">transcript</span>' : (r.segmented ? ' <span class="tag">segmented</span>' : '')) + '</div>';
    html += '<div id="summary">' + esc(r.summary) + '</div>';
    if (r.bullets && r.bullets.length) html += '<ul id="bullets">' + r.bullets.map((b) => '<li>' + esc(b) + '</li>').join('') + '</ul>';
    if (r.actions && r.actions.length) html += '<div class="muted" style="margin-top:8px">Action items</div><ul id="actions">' + r.actions.map((a) => '<li>' + esc(a) + '</li>').join('') + '</ul>';
    html += '<div class="cap">' + CAPTION + '</div></div>';
  }
  out.innerHTML = html;
  last = r;
  $('export').style.display = 'none';
  $('export-hint').style.display = 'none';
  if (r && r.ok && !r.mocked) {
    if (isProNow) $('export').style.display = 'block';
    else $('export-hint').style.display = 'block';
  }
}

async function refresh() {
  const pro = await api.runtime.sendMessage({ type: 'getPro' });
  const daily = await api.runtime.sendMessage({ type: 'getDaily' });
  isProNow = Boolean(pro && pro.isPro);
  $('plan').textContent = pro.isPro ? 'Pro' : 'Free';
  $('daily').textContent = pro.isPro ? 'Unlimited digests (Pro).' : 'Free digests left today: ' + Math.max(0, (daily.limit || 5) - (daily.count || 0)) + ' of ' + (daily.limit || 5) + '.';
  const histCard = $('hist-card');
  if (pro.isPro) {
    const h = await api.runtime.sendMessage({ type: 'getHistory' });
    const items = (h && h.history) || [];
    histCard.style.display = 'block';
    $('history').innerHTML = items.length ? items.map((it, i) => '<div class="hist" data-i="' + i + '"><b>' + esc(it.title || 'Page') + '</b><br><span class="muted">' + new Date(it.at).toLocaleString() + '</span></div>').join('') : '<span class="muted">Empty.</span>';
    $('history').querySelectorAll('.hist').forEach((el) => el.addEventListener('click', () => {
      const it = items[Number(el.getAttribute('data-i'))];
      if (it) render({ ok: true, mocked: false, source: it.source, segmented: it.segmented, title: it.title, summary: it.summary, bullets: it.bullets, actions: it.actions });
    }));
  } else histCard.style.display = 'none';
}

async function summarize() {
  const btn = $('btn-summary');
  btn.disabled = true; btn.textContent = 'Summarizing\u2026';
  $('out').innerHTML = '<p class="muted">Reading this page and generating a digest\u2026</p>';
  try {
    const tab = await getActiveTab();
    if (!tab || !tab.id) { render({ ok: false, error: 'No active tab.' }); return; }
    const injected = await api.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] }).catch(() => []);
    const page = (injected && injected[0] && injected[0].result) || { title: tab.title || '', url: tab.url || '', text: '', transcript: '' };
    if (!page.text && !page.transcript) { render({ ok: false, error: 'No readable content on this page.' }); return; }
    const r = await api.runtime.sendMessage({ type: 'digest', page });
    render(r);
  } catch (e) {
    render({ ok: false, error: (e && e.message) || 'Could not summarize this page.' });
  } finally {
    btn.disabled = false; btn.textContent = 'Summarize this page';
  }
}

function buildMd() {
  if (!last) return '';
  const lines = ['# ' + (last.title || 'WebDigest summary'), '', 'Source: ' + (last.url || ''), '', '## Summary', last.summary, '', '## Key points'];
  (last.bullets || []).forEach((b) => lines.push('- ' + b));
  if (last.actions && last.actions.length) { lines.push('', '## Action items'); last.actions.forEach((a) => lines.push('- ' + a)); }
  lines.push('', '> ' + CAPTION);
  return lines.join('\n');
}
function buildTxt() {
  return buildMd().replace(/^#+ /gm, '').replace(/\*\*/g, '');
}
function download(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 500);
}

$('btn-summary').addEventListener('click', summarize);
// Export is a Pro feature. These buttons are hidden for Free users by render(), but keep a
// guard as defense in depth: a Free user clicking export is sent to the upgrade checkout.
const requirePro = () => {
  if (isProNow) return true;
  api.runtime.sendMessage({ type: 'openCheckout' });
  return false;
};
$('btn-md').addEventListener('click', () => { if (last && requirePro()) download('webdigest-' + (last.title || 'page').replace(/[^\w-]+/g, '-').slice(0, 40) + '.md', buildMd()); });
$('btn-txt').addEventListener('click', () => { if (last && requirePro()) download('webdigest-' + (last.title || 'page').replace(/[^\w-]+/g, '-').slice(0, 40) + '.txt', buildTxt()); });
$('btn-copy').addEventListener('click', async () => {
  if (!last || !requirePro()) return;
  try { await navigator.clipboard.writeText(buildTxt()); $('export').insertAdjacentHTML('beforeend', '<span class="muted" style="margin-left:6px">Copied.</span>'); }
  catch (e) { $('export').insertAdjacentHTML('beforeend', '<span class="muted" style="margin-left:6px;color:#b91c1c">Copy failed.</span>'); }
});
$('btn-options').addEventListener('click', () => api.runtime.openOptionsPage());
$('btn-upgrade').addEventListener('click', () => api.runtime.sendMessage({ type: 'openCheckout' }));
$('hist-clear').addEventListener('click', async () => { await api.runtime.sendMessage({ type: 'clearHistory' }); refresh(); });

refresh();
