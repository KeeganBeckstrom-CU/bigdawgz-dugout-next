/* TEST COPY ONLY. First script on every page. Do not copy this file to the live app.
   1. This site shares its web address with the live app (keeganbeckstrom-cu.github.io), and a browser keeps one
      storage per address. Everything saved here gets its own "test:" prefix, so testing can never
      change, read or sign out the real app on the same phone.
   2. Every request to the team database is blocked. This copy runs on sample data.
   3. Shows a small "Test copy" tag so nobody mistakes it for the real app. */
(function () {
  var PRE = 'test:', P = Storage.prototype, g = P.getItem, s = P.setItem, r = P.removeItem, r0 = r;
  P.getItem = function (k) { return g.call(this, PRE + k); };
  P.setItem = function (k, v) { return s.call(this, PRE + k, v); };
  P.removeItem = function (k) { return r.call(this, PRE + k); };
  window.BP_TEST = true;
  var live = /supabase\.(co|in)/i, f = window.fetch;
  window.fetch = function (u) {
    var url = typeof u === 'string' ? u : (u && u.url) || String(u);
    if (live.test(url)) return Promise.reject(new Error('Test copy: team database is off'));
    return f.apply(this, arguments);
  };
  var open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (m, u) { if (live.test(String(u))) throw new Error('Test copy: team database is off'); return open.apply(this, arguments); };
  if (navigator.sendBeacon) { var b = navigator.sendBeacon; navigator.sendBeacon = function (u) { return live.test(String(u)) ? false : b.apply(navigator, arguments); }; }
  var root = document.currentScript.src.replace(/assets\/test-mode\.js.*$/, '');
  /* the gold tag: compare the new and old design, and look through a player's, parent's or coach's eyes */
  document.addEventListener('DOMContentLoaded', function () {
    var old = localStorage.getItem('bp-simple') === '0', w = {}; try { w = JSON.parse(localStorage.getItem('dugout12u-v3') || '{}') || {}; } catch (e) {}
    var b = document.createElement('div'); b.id = 'ztest';
    var r = !w.who ? '' : w.who === 'coach' || w.who === 'parent' ? w.who : 'player';
    function o(k, t, on) { return '<button type="button" data-t="' + k + '"' + (on ? ' class="on" aria-pressed="true"' : '') + '>' + t + '</button>'; }
    b.innerHTML = '<button type="button" class="zt" aria-expanded="false">Test copy: ' + (old ? 'old' : 'new') + ' design</button><div hidden><p>Design</p><section>' + o('new', 'New', !old) + o('old', 'Old', old) + '</section><p>See it as</p><section>' + o('p3', 'Player', r === 'player') + o('parent', 'Parent', r === 'parent') + o('coach', 'Coach', r === 'coach') + '</section><section>' + o('reset', 'Start over with fresh sample data') + '</section></div>';
    var st = document.createElement('style');
    st.textContent = '#ztest{position:fixed;z-index:99999;left:50%;top:0;transform:translateX(-50%);font:600 13px/1.2 system-ui,sans-serif;text-align:center}#ztest .zt{background:#E0BE58;color:#1a1208;border:0;border-radius:0 0 9px 9px;padding:3px 10px 5px;font:700 11px/1.1 system-ui,sans-serif;cursor:pointer}#ztest>div{width:270px;margin-top:4px;padding:12px;border-radius:16px;background:#17131f;color:#fff;box-shadow:0 12px 30px rgba(0,0,0,.6);border:1px solid #E0BE58}#ztest p{margin:4px 0 6px;text-align:left;opacity:.8}#ztest section{display:flex;gap:6px;margin-bottom:8px}#ztest section button{flex:1;min-height:42px;border-radius:10px;border:1px solid #55506a;background:#262033;color:#fff;font:inherit;cursor:pointer}#ztest section .on{background:#E0BE58;color:#1a1208}';
    document.head.appendChild(st); document.body.appendChild(b);
    b.addEventListener('click', function (e) {
      e.stopPropagation(); var t = e.target, k = t.dataset && t.dataset.t;
      if (t.className === 'zt') { var d = b.lastChild; d.hidden = !d.hidden; t.setAttribute('aria-expanded', String(!d.hidden)); return; }
      if (!k) return;
      if (k === 'new' || k === 'old') { if (k === 'old') localStorage.setItem('bp-simple', '0'); else localStorage.removeItem('bp-simple'); location.href = root + (k === 'old' && r !== 'parent' && r ? '' : 'app/'); if (/\/app\/$/.test(location.pathname)) location.reload(); return; }
      if (k === 'reset') { for (var i = window.localStorage.length - 1; i >= 0; i--) { var x = window.localStorage.key(i); if (x && x.indexOf(PRE) === 0) r0.call(window.localStorage, x); } location.href = root + 'app/'; return; }
      location.href = root + 'app/?as=' + k + '#' + k;
    });
  });
})();
