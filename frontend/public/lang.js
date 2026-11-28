/* ModinaLink language switch: English (default) / Bengali.
   Pages are authored in Bengali; English text comes from /lang-en.json (exact-match dictionary, one entry per line of text).
   The visitor's choice is stored in localStorage + a cookie and applied on every page. ?lang=en|bn overrides it. */
(function () {
  'use strict';
  var KEY = 'ml_lang', dict = null, lang = 'en', busy = false, mo = null, loading = false, pending = null;
  function get() {
    try { var v = localStorage.getItem(KEY); if (v === 'en' || v === 'bn') return v; } catch (e) {}
    var m = /(?:^|; )ml_lang=(en|bn)/.exec(document.cookie || ''); return m ? m[1] : null;
  }
  function put(v) {
    try { localStorage.setItem(KEY, v); } catch (e) {}
    try { document.cookie = 'ml_lang=' + v + '; path=/; max-age=31536000; SameSite=Lax'; } catch (e) {}
  }
  var q = /[?&]lang=(en|bn)\b/.exec(location.search);
  lang = q ? q[1] : (get() === 'bn' ? 'bn' : 'en');
  if (q) put(lang);
  window.__mlLang = lang;
  var BN = /[ঀ-৿]/;
  function ready() { document.documentElement.classList.remove('ml-wait'); }
  function tr(s) {
    var t = s.replace(/\s+/g, ' ').trim(); if (!t) return null;
    if (dict[t]) return dict[t];
    var m = /^(\d+)টি সার্ভিস দেখানো হচ্ছে(?: · ফিল্টার: (.*))?$/.exec(t);
    if (m) return m[1] + (m[1] === '1' ? ' service' : ' services') + ' shown' + (m[2] ? ' · Filter: ' + m[2].split(', ').map(function (x) { return dict[x] || x; }).join(', ') : '');
    return null;
  }
  function trText(v) {
    if (v.indexOf('\n') >= 0) { var any = false, out = v.split('\n').map(function (l) { var r = tr(l); if (r) { any = true; return l.replace(l.trim(), r); } return l; }); return any ? out.join('\n') : null; }
    var r = tr(v); return r ? v.replace(v.trim(), r) : null;
  }
  function walk() {
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) {
      var p = n.parentNode; if (!p || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(p.tagName)) continue;
      if (n.__bn === undefined) { if (!BN.test(n.nodeValue)) continue; n.__bn = n.nodeValue; }
      if (lang === 'en') { var r = trText(n.__bn); if (r && n.nodeValue !== r) n.nodeValue = r; }
      else if (n.nodeValue !== n.__bn) n.nodeValue = n.__bn;
    }
    ['placeholder', 'aria-label', 'title', 'alt', 'value'].forEach(function (a) {
      [].forEach.call(document.querySelectorAll('[' + a + ']'), function (e) {
        if (a === 'value' && !/^(INPUT|BUTTON|OPTION)$/.test(e.tagName)) return;
        var k = '__bn_' + a; if (e[k] === undefined) { var v = e.getAttribute(a); if (!v || !BN.test(v)) return; e[k] = v; }
        var r = lang === 'en' ? tr(e[k]) : e[k]; if (r && e.getAttribute(a) !== r) e.setAttribute(a, r);
      });
    });
  }
  function mark() {
    document.documentElement.lang = lang;
    [].forEach.call(document.querySelectorAll('[data-lang]'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-lang') === lang ? 'true' : 'false'); });
    if (document.__bnTitle === undefined) document.__bnTitle = document.title;
    var md = document.querySelector('meta[name="description"]');
    if (md && md.__bn === undefined) md.__bn = md.getAttribute('content') || '';
    if (lang === 'en') {
      var t = dict && dict[document.__bnTitle.replace(/\s+/g, ' ').trim()];
      document.title = t || (BN.test(document.__bnTitle) ? 'ModinaLink IT Solution' : document.__bnTitle);
      if (md) { var d = dict && dict[md.__bn.replace(/\s+/g, ' ').trim()]; if (d) md.setAttribute('content', d); }
    } else { document.title = document.__bnTitle; if (md) md.setAttribute('content', md.__bn); }
  }
  function note() {
    var m = document.getElementById('main'), n = document.getElementById('ml-lang-note'); if (!m) return;
    var left = 0, w = document.createTreeWalker(m, NodeFilter.SHOW_TEXT, null), t;
    while ((t = w.nextNode())) { if (!/^(SCRIPT|STYLE)$/.test(t.parentNode.tagName) && BN.test(t.nodeValue)) left++; }
    if (lang === 'en' && left > 5) {
      if (!n) { n = document.createElement('div'); n.id = 'ml-lang-note'; n.setAttribute('role', 'status'); n.style.cssText = 'background:#FEF3C7;color:#0F172A;font-size:15px;line-height:24px;padding:12px 24px;text-align:center;border-bottom:1px solid #E2E8F0'; m.insertBefore(n, m.firstChild); }
      n.textContent = 'Parts of this page are not translated yet and are shown in Bengali.';
    } else if (n) n.parentNode.removeChild(n);
  }
  function apply() {
    if (busy) return; busy = true; if (mo) mo.disconnect();
    try { if (lang === 'en' && !dict) { mark(); } else { walk(); mark(); note(); } }
    finally { busy = false; ready(); if (mo) mo.observe(document.body, { childList: true, subtree: true, characterData: true }); }
  }
  function load(cb) {
    if (dict) return cb(); if (loading) { pending = cb; return; } loading = true;
    var x = new XMLHttpRequest(); x.open('GET', '/lang-en.json'); x.onload = function () { try { dict = JSON.parse(x.responseText); } catch (e) { dict = null; } loading = false; cb(); if (pending) { var p = pending; pending = null; p(); } };
    x.onerror = function () { loading = false; ready(); }; x.send();
  }
  function set(l) { lang = l; window.__mlLang = l; put(l); if (l === 'en') load(apply); else apply(); }
  function init() {
    document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-lang]'); if (b) { e.preventDefault(); set(b.getAttribute('data-lang')); } });
    mo = window.MutationObserver ? new MutationObserver(function () { if (lang === 'en' && dict) apply(); }) : null;
    if (lang === 'en') load(apply); else { mark(); ready(); }
  }
  setTimeout(ready, 3000); /* never leave the page hidden */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
