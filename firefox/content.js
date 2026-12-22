// content.js - WebDigest extraction (injected on demand into the active tab via activeTab).
// Reads the current page's text in the browser. Removes navigation, ads and chrome; finds the main
// article text; reads a page-provided transcript (video) if one exists. Sends nothing to us.
(() => {
  const api = (typeof browser !== 'undefined') ? browser : chrome;
  const REMOVE = 'script,style,noscript,iframe,svg,canvas,nav,header,footer,aside,form,button,[role="navigation"],[role="banner"],[role="complementary"],[role="dialog"],[aria-hidden="true"]';
  const BAD_CLASS = /nav|menu|sidebar|advert|adsense|\bad\b|social|share|comment|footer|header|cookie|popup|promo|subscribe|breadcrumb|related|recommend/i;

  function clean(el) {
    try {
      el.querySelectorAll(REMOVE).forEach((n) => n.remove());
      el.querySelectorAll('div,section,span,p,li,ul,ol').forEach((n) => {
        if (n.className && typeof n.className === 'string' && BAD_CLASS.test(n.className)) n.remove();
        if (n.id && BAD_CLASS.test(n.id)) n.remove();
      });
    } catch (e) {}
    return el;
  }

  function pickMain() {
    const sel = ['article', 'main', '[role="main"]', '.article', '.post', '.content', '.entry-content', '.post-content', '#content'];
    for (const s of sel) {
      const el = document.querySelector(s);
      if (el && el.innerText && el.innerText.trim().length > 400) return el;
    }
    return document.body || document.documentElement;
  }

  function textOf(el) {
    if (!el) return '';
    const c = clean(el.cloneNode(true));
    let t = c.innerText || c.textContent || '';
    return t.replace(/\u00a0/g, ' ').replace(/[ \t]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  }

  function findTranscript() {
    const nodes = document.querySelectorAll('*');
    let best = null, bestLen = 0;
    for (const n of nodes) {
      const id = (n.id || '').toLowerCase();
      const cls = (typeof n.className === 'string' ? n.className : '').toLowerCase();
      if (/transcript|caption-text|captions|youtube-transcript/i.test(id + ' ' + cls)) {
        const t = textOf(n);
        if (t.length > bestLen) { bestLen = t.length; best = t; }
      }
    }
    return bestLen > 200 ? best : '';
  }

  const main = pickMain();
  const title = (document.querySelector('meta[property="og:title"]') && document.querySelector('meta[property="og:title"]').content) || document.title || '';
  const result = {
    ok: true,
    title: String(title).trim().slice(0, 200),
    url: location.href.slice(0, 400),
    text: textOf(main).slice(0, 30000),
    transcript: findTranscript().slice(0, 30000)
  };
  return result;
})();
