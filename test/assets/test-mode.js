/* TEST COPY ONLY. First script on every page. Do not copy this file to the live app.
   1. This site shares its web address with the live app (keeganbeckstrom-cu.github.io), and a browser keeps one
      storage per address. Everything saved here gets its own "test:" prefix, so testing can never
      change, read or sign out the real app on the same phone.
   2. Every request to the team database is blocked. This copy runs on sample data.
   3. Shows a small "Test copy" tag so nobody mistakes it for the real app.
   4. Dec 17: the tag can switch on REAL SIGN-IN. Then this copy talks to the real team database (real accounts,
      real teams), with its own separate storage ("testreal:"), so Keegan can try signing in, Forgot password,
      sign-in codes and creating accounts before families see them. A reset link for the test copy turns it on by itself. */
(function () {
  var P = Storage.prototype, g = P.getItem, s = P.setItem, r = P.removeItem, r0 = r;
  if (/reset=[0-9a-f]{64}/.test(location.hash)) try { s.call(localStorage, 'test:bp-real', '1'); } catch (e) {}
  /* a plain link that switches it: app/?real=1 (real sign-in) or app/?real=0 (sample data) */
  var q = (location.search.match(/[?&]real=([01])/) || [])[1];
  if (q) try { if (q === '1') s.call(localStorage, 'test:bp-real', '1'); else r.call(localStorage, 'test:bp-real'); history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
  var REAL = false; try { REAL = g.call(localStorage, 'test:bp-real') === '1'; } catch (e) {}
  var PRE = REAL ? 'testreal:' : 'test:';
  window.BP_REAL = REAL;
  if (REAL) window.BP_REALNET = { url: 'https://xyteghqsegpbywmylmdz.supabase.co', key: 'sb_publishable_pEL9sXmNbJ1fOln4-3qnRA_5gGxcnFV' };
  P.getItem = function (k) { return g.call(this, PRE + k); };
  P.setItem = function (k, v) { return s.call(this, PRE + k, v); };
  P.removeItem = function (k) { return r.call(this, PRE + k); };
  window.BP_TEST = true;
  var live = REAL ? /^$/ : /supabase\.(co|in)/i, f = window.fetch;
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
    b.innerHTML = '<button type="button" class="zt' + (REAL ? ' real' : '') + '" aria-expanded="false">Test copy: ' + (REAL ? 'REAL sign-in' : (old ? 'old' : 'new') + ' design') + '</button><div hidden><p>Design</p><section>' + o('new', 'New', !old) + o('old', 'Old', old) + '</section>' +
      '<p>Sign-in</p><section>' + o('sample', 'Sample data', !REAL) + o('real', 'Real sign-in', REAL) + '</section>' +
      (REAL ? '<p class="zw">Real accounts and real team data. Anything you change here really changes.</p><section>' + o('check', 'Sign-in check') + '</section>'
        : '<p>See it as</p><section>' + o('p3', 'Player', r === 'player') + o('parent', 'Parent', r === 'parent') + o('coach', 'Coach', r === 'coach') + '</section><section>' + o('reset', 'Start over with fresh sample data') + '</section><section>' + o('check', 'Sign-in check') + '</section>') + '</div>';
    var st = document.createElement('style');
    st.textContent = '#ztest{position:fixed;z-index:99999;left:50%;top:0;transform:translateX(-50%);font:600 13px/1.2 system-ui,sans-serif;text-align:center}#ztest .zt{background:#E0BE58;color:#1a1208;border:0;border-radius:0 0 9px 9px;padding:3px 10px 5px;font:700 11px/1.1 system-ui,sans-serif;cursor:pointer}#ztest>div{width:270px;margin-top:4px;padding:12px;border-radius:16px;background:#17131f;color:#fff;box-shadow:0 12px 30px rgba(0,0,0,.6);border:1px solid #E0BE58}#ztest p{margin:4px 0 6px;text-align:left;opacity:.8}#ztest section{display:flex;gap:6px;margin-bottom:8px}#ztest section button{flex:1;min-height:42px;border-radius:10px;border:1px solid #55506a;background:#262033;color:#fff;font:inherit;cursor:pointer}#ztest section .on{background:#E0BE58;color:#1a1208}#ztest .zt.real{background:#ff6b4a;color:#1a0804}#ztest .zw{color:#ffb3a3;opacity:1;font-weight:500}';
    document.head.appendChild(st); document.body.appendChild(b);
    b.addEventListener('click', function (e) {
      e.stopPropagation(); var t = e.target, k = t.dataset && t.dataset.t;
      if (t.className === 'zt') { var d = b.lastChild; d.hidden = !d.hidden; t.setAttribute('aria-expanded', String(!d.hidden)); return; }
      if (!k) return;
      if (k === 'real' || k === 'sample') { try { if (k === 'real') s.call(localStorage, 'test:bp-real', '1'); else r0.call(localStorage, 'test:bp-real'); } catch (x) {} location.href = root + 'app/'; return; }
      if (k === 'check') { location.href = root + 'check/'; return; }
      if (k === 'new' || k === 'old') { if (k === 'old') localStorage.setItem('bp-simple', '0'); else localStorage.removeItem('bp-simple'); location.href = root + (k === 'old' && r !== 'parent' && r ? '' : 'app/'); if (/\/app\/$/.test(location.pathname)) location.reload(); return; }
      if (k === 'reset') { for (var i = window.localStorage.length - 1; i >= 0; i--) { var x = window.localStorage.key(i); if (x && x.indexOf(PRE) === 0) r0.call(window.localStorage, x); } location.href = root + 'app/'; return; }
      location.href = root + 'app/?as=' + k + '#' + k;
    });
  });
})();
