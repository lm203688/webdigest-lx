// background.js - WebDigest MV3 background (Edge service worker / Firefox event page).
// BYOK: the AI request goes directly from this extension to the provider the user configures (Gemini).
// No proxy, no resale, no account, no ads, no telemetry.
// AI is bring-your-own-key: the key stays in this browser's local extension storage and is only sent to the provider.
// License: a code entered by the user is checked for real against our license service /verify endpoint.
const api = (typeof browser !== 'undefined') ? browser : chrome;

const VERIFY_ENDPOINT = 'https://snapmark-license.463102527.workers.dev/verify';
// PLACEHOLDER: wire the real Paddle priceId after the product is created (user/Chief action).
const BUYOUT_LINK = 'https://snapmark-t3-checkout.pages.dev/?priceId=pri_01mag3mgr827v366ntdst3r2w1&product=webdigest';
const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';
const FREE_DAILY = 5;
const MAX_CHARS = 12000;
const SEG_CHARS = 9000;
const HISTORY_MAX = 50;

// Guardrail text, verbatim (compliance A3).
const GUARD = 'Summarize only the page content provided. Do not invent facts, do not claim the summary is exhaustive or error-free, do not bypass paywalls, and do not add information not in the source.';

// -- local key storage (never uploaded) --
async function getKey() {
  const d = await api.storage.local.get('wd_apiKey');
  return (d && d.wd_apiKey) || '';
}

// -- Pro status (license code checked for real against /verify) --
async function getPro() {
  const d = await api.storage.local.get(['wd_pro', 'wd_pro_key']);
  return { isPro: Boolean(d && d.wd_pro), key: (d && d.wd_pro_key) || null };
}

// -- Free daily limit (soft limit, local daily count) --
async function dailyCount() {
  const d = await api.storage.local.get('wd_daily');
  const today = new Date().toISOString().slice(0, 10);
  if (!d || !d.wd_daily || d.wd_daily.date !== today) return { date: today, count: 0 };
  return d.wd_daily;
}
async function bumpDaily() {
  const c = await dailyCount();
  const next = { date: c.date, count: c.count + 1 };
  await api.storage.local.set({ wd_daily: next });
  return next;
}

// -- direct Gemini call (no proxy) --
async function ai(prompt, text) {
  const key = await getKey();
  const res = await fetch(GEMINI_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt + '\n\n' + String(text || '').slice(0, MAX_CHARS + 4000) }] }],
      generationConfig: { temperature: 0.2 }
    })
  });
  if (!res.ok) {
    let msg = 'Request failed (HTTP ' + res.status + ').';
    try { const b = await res.json(); msg = (b && b.error && b.error.message) || msg; } catch (e) {}
    return { ok: false, error: msg };
  }
  const body = await res.json();
  const out = (body && body.candidates && body.candidates[0] && body.candidates[0].content && body.candidates[0].content.parts || [])
    .map((p) => p.text || '').join('');
  return { ok: true, text: out };
}

function parseJson(s) {
  if (!s) return null;
  let t = String(s).trim();
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) t = fence[1].trim();
  const start = t.indexOf('{');
  const end = t.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try { return JSON.parse(t.slice(start, end + 1)); } catch (e) { return null; }
}
const strArr = (v) => Array.isArray(v) ? v.filter((x) => String(x).trim()).map((x) => String(x).trim()).slice(0, 8) : [];

// Split long text into paragraph-boundary chunks.
function chunkText(text) {
  const t = String(text || '').trim();
  if (t.length <= SEG_CHARS) return [t];
  const paras = t.split(/\n{2,}|\n/);
  const chunks = [];
  let cur = '';
  for (const p of paras) {
    if (cur.length + p.length + 1 > SEG_CHARS && cur) { chunks.push(cur); cur = p; }
    else cur = cur ? cur + '\n' + p : p;
  }
  if (cur) chunks.push(cur);
  return chunks.length > 1 ? chunks : [t.slice(0, SEG_CHARS)];
}

// Demo result (used only when no AI key is configured; deterministic, offline).
function mockResult(title) {
  const name = String(title || 'this page').slice(0, 80);
  return {
    ok: true,
    mocked: true,
    source: 'page',
    segmented: false,
    summary: 'Demo digest (no AI key configured). Add your own Gemini key in WebDigest settings to generate real digests of "' + name + '".',
    bullets: [
      'Demo point 1: the main topic of the page is "' + name + '".',
      'Demo point 2: the page is longer than a normal short post.',
      'Demo point 3: add your Gemini key to replace this demo output.'
    ],
    actions: ['Add your own Gemini key in settings.', 'Run the digest again on the real page.']
  };
}

// -- the main digest flow --
async function digest(page) {
  const pro = await getPro();
  const text = String((page && page.text) || '').trim();
  const transcript = String((page && page.transcript) || '').trim();
  const title = String((page && page.title) || 'Page').slice(0, 120);
  const url = String((page && page.url) || '').slice(0, 300);

  // Demo result when no key is set.
  if (!(await getKey())) return mockResult(title);

  if (!pro.isPro) {
    const c = await dailyCount();
    if (c.count >= FREE_DAILY) {
      return { ok: false, error: 'Daily limit reached (' + FREE_DAILY + ' per day). Pro removes the limit.' };
    }
  }

  // Pro: long-form segmented summary + merge; transcript summary when the page provides one.
  let label = 'page';
  let payload = text;
  if (pro.isPro && transcript && transcript.length > 200) { payload = transcript; label = 'transcript'; }

  const basePrompt = 'You are WebDigest, a one-click page summarizer. ' + GUARD +
    ' Summarize the provided content into: a short summary (2-4 sentences), 5-7 key bullet points, and up to 3 action items. ' +
    'Respond with JSON only: {"summary":"...","bullets":["..."],"actions":["..."]}. Return JSON only.';

  let result = null;
  let segmented = false;

  if (pro.isPro && payload.length > MAX_CHARS) {
    segmented = true;
    const parts = [];
    for (const chunk of chunkText(payload)) {
      const r = await ai('You are WebDigest. ' + GUARD +
        ' Summarize this section of a longer ' + label + ' into 3-5 bullet points. Respond with JSON only: {"summary":"...","bullets":["..."]}. Return JSON only.', chunk);
      if (!r.ok) return { ok: false, error: r.error };
      const j = parseJson(r.text) || {};
      parts.push({ summary: String(j.summary || '').trim(), bullets: strArr(j.bullets) });
    }
    const merged = parts.map((p, i) => 'Section ' + (i + 1) + ':\n' + p.summary + '\n- ' + p.bullets.join('\n- ')).join('\n\n');
    const m = await ai('You are WebDigest. ' + GUARD +
      ' Merge these section digests of the same ' + label + ' into ONE digest: a 2-4 sentence summary, 5-7 key bullet points, and up to 3 action items. ' +
      'Respond with JSON only: {"summary":"...","bullets":["..."],"actions":["..."]}. Return JSON only.', merged);
    if (!m.ok) return { ok: false, error: m.error };
    const mj = parseJson(m.text) || {};
    result = { summary: String(mj.summary || '').trim(), bullets: strArr(mj.bullets), actions: strArr(mj.actions) };
  } else {
    const r = await ai(basePrompt, payload);
    if (!r.ok) return { ok: false, error: r.error };
    const j = parseJson(r.text) || {};
    result = { summary: String(j.summary || '').trim() || String(r.text || '').slice(0, 400), bullets: strArr(j.bullets), actions: strArr(j.actions) };
  }

  const out = { ok: true, mocked: false, source: label, segmented: segmented, summary: result.summary, bullets: result.bullets, actions: result.actions, title: title, url: url, chars: payload.length };

  // History library is a Pro feature (saved locally in this browser).
  if (pro.isPro) {
    const h = (await api.storage.local.get('wd_history')).wd_history || [];
    h.unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), title: title, url: url, at: Date.now(), source: label, summary: result.summary, bullets: result.bullets, actions: result.actions, segmented: segmented });
    await api.storage.local.set({ wd_history: h.slice(0, HISTORY_MAX) });
  }
  await bumpDaily();
  return out;
}

// -- message routing --
api.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    try {
      if (!msg || !msg.type) { sendResponse({ ok: false, error: 'Unknown message' }); return; }
      if (msg.type === 'digest') {
        sendResponse(await digest(msg.page || {}));
      } else if (msg.type === 'getPro') {
        sendResponse(await getPro());
      } else if (msg.type === 'getDaily') {
        const c = await dailyCount();
        sendResponse(Object.assign({ limit: FREE_DAILY }, c));
      } else if (msg.type === 'getHistory') {
        sendResponse({ ok: true, history: (await api.storage.local.get('wd_history')).wd_history || [] });
      } else if (msg.type === 'clearHistory') {
        await api.storage.local.set({ wd_history: [] });
        sendResponse({ ok: true });
      } else if (msg.type === 'hasKey') {
        sendResponse({ ok: true, hasKey: Boolean(await getKey()) });
      } else if (msg.type === 'openCheckout') {
        sendResponse({ ok: true, url: BUYOUT_LINK });
        api.tabs.create({ url: BUYOUT_LINK }).catch(() => {});
      } else if (msg.type === 'activateLicense') {
        const license = String((msg && msg.license) || '').trim();
        if (!license) { sendResponse({ ok: false, error: 'Enter your license key.' }); return; }
        try {
          const res = await fetch(VERIFY_ENDPOINT, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ license: license })
          });
          const data = await res.json();
          if (data && data.valid) {
            await api.storage.local.set({ wd_pro: true, wd_pro_key: license });
            sendResponse({ ok: true, plan: data.plan || null });
          } else {
            sendResponse({ ok: false, error: (data && data.error) || 'Invalid or expired license.' });
          }
        } catch (e) {
          sendResponse({ ok: false, error: 'Could not reach the license service: ' + ((e && e.message) || e) });
        }
      } else {
        sendResponse({ ok: false, error: 'Unknown message' });
      }
    } catch (e) {
      sendResponse({ ok: false, error: e && e.message ? e.message : String(e) });
    }
  })();
  return true;
});
