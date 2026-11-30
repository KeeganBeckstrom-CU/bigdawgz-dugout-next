/* Quick date picks for every date box in the app.
   Under each <input type="date"> it adds a row of tap-to-pick chips:
   - upcoming fields (due dates, events, payments, seasons): Today, Tmrw, the next five days, then +1 wk / +2 wk / +1 mo
   - "what day did it happen" fields (pitch logs, payments received): Today, Yesterday and the five days before
   Chips respect the box's min/max. Tapping one sets the box and fires input + change, so every screen's own
   handlers run exactly as if the date had been picked from the calendar. The calendar box stays for anything else. */
(function () {
  var PAST = { pd: 1, pld: 1, pyD: 1 };                        /* ids of "when did it happen" boxes */
  var SKIP = '[data-zf="pto"], [data-zh="due"], .zc-duep input, #hpTrip, [data-zl="trip"]'; /* + far-off dates (Cooperstown) */ /* boxes that already have their own picker */

  function iso(d) { var z = new Date(d.getTime() - d.getTimezoneOffset() * 6e4); return z.toISOString().slice(0, 10); }
  function D(s) { return new Date(s + 'T12:00:00'); }
  function today() { return iso(new Date()); }
  function add(s, n) { var d = D(s); d.setDate(d.getDate() + n); return iso(d); }
  function addM(s, n) { var d = D(s); d.setMonth(d.getMonth() + n); return iso(d); }
  function wd(s) { return D(s).toLocaleDateString('en-US', { weekday: 'short' }); }
  function md(s) { return D(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); }

  function picks(inp) {
    var t = today(), mn = inp.min || '', mx = inp.max || '', out = [], i, x;
    var ok = function (d) { return (!mn || d >= mn) && (!mx || d <= mx); };
    if (PAST[inp.id]) {
      for (i = 0; i < 7; i++) { x = add(t, -i); if (ok(x)) out.push([x, i === 0 ? 'Today' : i === 1 ? 'Yesterday' : wd(x) + ' ' + (+x.slice(8))]); }
      return out;
    }
    var base = mn && mn > t ? mn : t;
    for (i = 0; i < 7; i++) {
      x = add(base, i); if (!ok(x)) continue;
      out.push([x, x === t ? 'Today' : x === add(t, 1) ? 'Tmrw' : wd(x) + ' ' + (+x.slice(8))]);
    }
    [[add(base, 7), '+1 wk'], [add(base, 14), '+2 wk'], [addM(base, 1), '+1 mo']].forEach(function (o) { if (ok(o[0])) out.push([o[0], o[1], md(o[0])]); });
    return out;
  }

  function row(inp) {
    var v = inp.value;
    return picks(inp).map(function (p) {
      return '<button type="button" class="' + (p[0] === v ? 'on' : '') + '" data-zqd="' + p[0] + '">' + p[1] + (p[2] ? '<small>' + p[2] + '</small>' : '') + '</button>';
    }).join('');
  }

  /* label text for a box that shares a two-column row with another date box ("Starts", "Ends") */
  function name(inp) {
    var l = inp.closest('label'); if (!l) return '';
    var s = l.querySelector('span, small'); var t = (s ? s.textContent : l.firstChild && l.firstChild.nodeType === 3 ? l.firstChild.textContent : '') || '';
    return t.trim().replace(/[:·].*$/, '');
  }

  var n = 0;
  function deco(inp) {
    if (inp.dataset.zq || inp.matches(SKIP) || inp.disabled || inp.readOnly) return;
    inp.dataset.zq = 'q' + (++n);
    var pair = inp.closest('.two, .zc-two'), many = pair && pair.querySelectorAll('input[type="date"]').length > 1;
    var anchor = pair || inp.closest('label') || inp;
    var box = document.createElement('div');
    box.className = 'zq'; box.dataset.for = inp.dataset.zq; box.setAttribute('role', 'group');
    var nm = many ? name(inp) : '';
    box.setAttribute('aria-label', (nm || 'Date') + ' quick picks');
    box.innerHTML = (nm ? '<i>' + nm + '</i>' : '') + '<div class="zqr">' + row(inp) + '</div>';
    /* keep several rows for the same pair in order */
    var after = anchor; while (after.nextElementSibling && after.nextElementSibling.classList.contains('zq')) after = after.nextElementSibling;
    after.insertAdjacentElement('afterend', box);
    var on = box.querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  function sync(inp) {
    var box = document.querySelector('.zq[data-for="' + inp.dataset.zq + '"] .zqr'); if (!box) return;
    box.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.dataset.zqd === inp.value); });
  }

  function scan() {
    document.querySelectorAll('input[type="date"]').forEach(deco);
    /* drop rows whose box re-rendered away */
    document.querySelectorAll('.zq').forEach(function (b) { if (!document.querySelector('input[data-zq="' + b.dataset.for + '"]')) b.remove(); });
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-zqd]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var id = b.closest('.zq').dataset.for, inp = document.querySelector('input[data-zq="' + id + '"]'); if (!inp) return;
    inp.value = b.dataset.zqd;
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    inp.dispatchEvent(new Event('change', { bubbles: true }));
    if (document.body.contains(inp)) sync(inp);
  }, true);
  document.addEventListener('change', function (e) { var t = e.target; if (t && t.dataset && t.dataset.zq) sync(t); });

  var st = document.createElement('style');
  st.textContent =
    '.zq{margin:6px 0 10px;min-width:0}' +
    '.zq>i{display:block;margin:0 0 4px 2px;font:600 12px Fredoka,sans-serif;font-style:normal;color:#ffe27a}' +
    '.zqr{min-width:0;display:flex;-webkit-mask-image:linear-gradient(90deg,#000 88%,transparent);mask-image:linear-gradient(90deg,#000 88%,transparent);padding-right:24px!important;gap:6px;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;padding:2px 1px}' +
    '.zqr::-webkit-scrollbar{display:none}' +
    '.zqr button{flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:38px;padding:5px 12px!important;border:0;border-radius:12px;background:rgba(40,20,8,.45);box-shadow:inset 0 0 0 1.5px rgba(255,227,168,.25);color:#fff4dc;font:600 13.5px Fredoka,sans-serif;line-height:1.15;white-space:nowrap;cursor:pointer;width:auto!important;margin:0!important}' +
    '.zqr button small{font:500 10.5px Fredoka,sans-serif;color:#f3d9ae}' +
    '.zqr button.on{background:linear-gradient(180deg,#ffd35a,#e8a21c);color:#4a2a14;box-shadow:none}' +
    '.zqr button.on small{color:#6b3f1e}' +
    '.zc-two input[type="date"],.two input[type="date"]{min-width:0;max-width:100%;width:100%;box-sizing:border-box}';
  document.head.appendChild(st);

  var q = 0;
  new MutationObserver(function () { if (q) return; q = requestAnimationFrame(function () { q = 0; scan(); }); })
    .observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scan); else scan();
})();
