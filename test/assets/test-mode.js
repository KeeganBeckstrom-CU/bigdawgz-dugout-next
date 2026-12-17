/* TEST COPY ONLY. First script on every page. Do not copy this file to the live app.
   1. This site shares its web address with the live app (keeganbeckstrom-cu.github.io), and a browser keeps one
      storage per address. Everything saved here gets its own "test:" prefix, so testing can never
      change, read or sign out the real app on the same phone.
   2. Every request to the team database is blocked. This copy runs on sample data.
   3. Shows a small "Test copy" tag so nobody mistakes it for the real app. */
(function () {
  var PRE = 'test:', P = Storage.prototype, g = P.getItem, s = P.setItem, r = P.removeItem;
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
  document.addEventListener('DOMContentLoaded', function () {
    var d = document.createElement('div'); d.textContent = 'Test copy'; d.setAttribute('aria-hidden', 'true');
    d.style.cssText = 'position:fixed;left:50%;top:0;transform:translateX(-50%);z-index:99999;background:#E0BE58;color:#1a1208;font:700 10px/1 system-ui,sans-serif;padding:3px 8px 4px;border-radius:0 0 7px 7px;pointer-events:none';
    document.body.appendChild(d);
  });
})();
