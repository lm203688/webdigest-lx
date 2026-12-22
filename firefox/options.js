// options.js - WebDigest settings: BYOK Gemini key + Pro license activation.
const api = (typeof browser !== 'undefined') ? browser : chrome;
const $ = (id) => document.getElementById(id);

async function refresh() {
  const d = await api.storage.local.get('wd_apiKey');
  $('key').value = (d && d.wd_apiKey) || '';
  const pro = await api.runtime.sendMessage({ type: 'getPro' });
  if (pro.isPro) { $('license-status').textContent = 'Pro active.'; $('license-status').className = 'muted ok'; }
}
$('save').addEventListener('click', async () => {
  const v = String($('key').value || '').trim();
  await api.storage.local.set({ wd_apiKey: v });
  $('status').textContent = v ? 'Key saved. It is stored only in this browser.' : 'Key removed. The extension will show a demo digest.';
  $('status').className = 'muted ok';
});
$('buy').addEventListener('click', () => api.runtime.sendMessage({ type: 'openCheckout' }));
$('activate').addEventListener('click', async () => {
  const r = await api.runtime.sendMessage({ type: 'activateLicense', license: $('license').value });
  if (r && r.ok) { $('license-status').textContent = 'Pro activated.'; $('license-status').className = 'muted ok'; }
  else { $('license-status').textContent = (r && r.error) || 'Activation failed.'; $('license-status').className = 'muted err'; }
});
refresh();
