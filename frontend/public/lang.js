/* ModinaLink language switch: Bengali (default) / English.
   English text comes from /lang-en.json (exact-match dictionary). Untranslated text stays in Bengali. */
(function () {
  'use strict';
  var KEY = 'ml_lang', dict = null, lang = 'bn', busy = false, nodes = [], attrs = [];
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function put(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  var q = /[?&]lang=(en|bn)\b/.exec(location.search);
  lang = q ? q[1] : (get() === 'en' ? 'en' : 'bn');
  window.__mlLang = lang;
  var BN = /[ঀ-৿]/;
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
    ['placeholder', 'aria-label', 'title'].forEach(function (a) {
      [].forEach.call(document.querySelectorAll('[' + a + ']'), function (e) {
        var k = '__bn_' + a; if (e[k] === undefined) { var v = e.getAttribute(a); if (!BN.test(v)) return; e[k] = v; }
        var r = lang === 'en' ? tr(e[k]) : e[k]; if (r && e.getAttribute(a) !== r) e.setAttribute(a, r);
      });
    });
  }
  function mark() {
    document.documentElement.lang = lang;
    [].forEach.call(document.querySelectorAll('[data-lang]'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-lang') === lang ? 'true' : 'false'); });
    if (!document.__bnTitle) document.__bnTitle = document.title;
    if (lang === 'en') { var m = /^(.*?)\s*[—|-]/.exec(document.__bnTitle); document.title = 'ModinaLink IT Solution'; } else document.title = document.__bnTitle;
  }
  function note() {
    var m = document.getElementById('main'), n = document.getElementById('ml-lang-note'); if (!m) return;
    var left = 0, w = document.createTreeWalker(m, NodeFilter.SHOW_TEXT, null), t;
    while ((t = w.nextNode())) { if (!/^(SCRIPT|STYLE)$/.test(t.parentNode.tagName) && BN.test(t.nodeValue)) left++; }
    if (lang === 'en' && left > 5) {
      if (!n) { n = document.createElement('div'); n.id = 'ml-lang-note'; n.setAttribute('role', 'status'); n.style.cssText = 'background:#FEF3C7;color:#0F172A;font-size:15px;line-height:24px;padding:12px 24px;text-align:center;border-bottom:1px solid #E2E8F0'; m.insertBefore(n, m.firstChild); }
      n.textContent = 'The English version of this page is not available yet. This page is shown in Bengali.';
    } else if (n) n.parentNode.removeChild(n);
  }
  function apply() { if (!dict || busy) return; busy = true; if (mo) mo.disconnect(); try { walk(); mark(); note(); } finally { busy = false; if (mo) mo.observe(document.body, { childList: true, subtree: true, characterData: true }); } }
  var mo = null;
  function set(l) { lang = l; window.__mlLang = l; put(l); apply(); }
  function init() {
    document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-lang]'); if (b) { e.preventDefault(); set(b.getAttribute('data-lang')); } });
    mo = window.MutationObserver ? new MutationObserver(function () { if (lang === 'en') apply(); }) : null;
    if (lang === 'en') {
      var x = new XMLHttpRequest(); x.open('GET', '/lang-en.json'); x.onload = function () { try { dict = JSON.parse(x.responseText); } catch (e) { return; } apply(); }; x.send();
    } else { dict = null; }
    /* load dictionary lazily when switching to English the first time */
    var orig = set; set = function (l) { if (l === 'en' && !dict) { var y = new XMLHttpRequest(); y.open('GET', '/lang-en.json'); y.onload = function () { try { dict = JSON.parse(y.responseText); } catch (e) { return; } orig(l); }; y.send(); } else orig(l); };
    mark();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
