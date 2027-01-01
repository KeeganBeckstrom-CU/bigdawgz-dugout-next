/* Five drills in the new look, each next to how it was before. */
(function () {
  var L = [['f1', 'Two-hand ground ball'], ['o3', 'Charge and throw home'], ['p8', 'Full pitch'], ['h2', 'Tee swing'], ['t5', 'Step-behind throw']], $ = function (i) { return document.getElementById(i); }, all = function (q) { return [].slice.call(document.querySelectorAll(q)); };
  var P = {}, look = 'new', cur = L[0], rate = 1, at = 0, lastSay = -1, turn = 0, bad = 'This browser can’t draw the clips. Try Safari or Chrome, updated to the latest version.';
  var PL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z"/></svg>', PA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4.5h4.2v15H6zM13.8 4.5H18v15h-4.2z"/></svg>';
  function btn(on) { $('play').innerHTML = on ? PA : PL; $('play').setAttribute('aria-label', on ? 'Pause' : 'Play'); }
  function press(q, k, v) { all(q).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset[k] === v); }); }
  function player(k) {
    if (P[k]) return P[k]; var C = k === 'new' ? window.ProClip : window.DrillClip;
    P[k] = new C($(k), { progress: function (n) { if (look === k && !$('load').hidden && n < 1) $('load').textContent = 'Loading… ' + Math.round(n * 100) + '%'; }, on: function (e, x) { if (look !== k) return; if (e === 'time') time(x); else if (e === 'play') btn(true); else if (e === 'pause') btn(false); else if (e === 'turn') $('cam').hidden = false; } });
    P[k].ready.catch(function () { $('load').textContent = bad; }); return P[k];
  }
  function time(t) {
    var I = P[look].info; if (!I) return; at = t / I.len; $('seek').value = at * 1000; $('ticks').firstChild.style.width = at * 100 + '%'; $('time').textContent = '0:' + ('0' + Math.floor(t)).slice(-2);
    var k = 0; I.steps.forEach(function (s, i) { if (t >= s[0]) k = i; }); if (k !== lastSay && I.steps[k]) { lastSay = k; $('say').firstChild.textContent = I.steps[k][3]; $('say').lastChild.textContent = I.steps[k][2]; }
  }
  function show(from) {
    var me = ++turn, p, o = P[look === 'new' ? 'was' : 'new']; if (o) o.pause(); $('new').hidden = look !== 'new'; $('was').hidden = look === 'new'; $('kit').hidden = look !== 'new'; $('name').textContent = cur[1]; $('cam').hidden = true; $('load').hidden = false; $('load').textContent = 'Loading…'; press('[data-id]', 'id', cur[0]); press('[data-l]', 'l', look); history.replaceState(null, '', '#' + cur[0]);
    try { p = player(look); } catch (e) { $('load').textContent = bad; return; }
    window.__clip = p; p.load(cur[0]).then(function () { if (me !== turn) return; $('load').hidden = true; lastSay = -1; p.turn(0, 0); p.rate(rate); p.time((from || 0) * p.info.len); time(p.time()); p.play(); }).catch(function () { if (me === turn) $('load').textContent = 'This clip didn’t load. Check your connection and tap it again.'; });
  }
  L.forEach(function (c) { var b = document.createElement('button'); b.type = 'button'; b.dataset.id = c[0]; b.textContent = c[1]; b.onclick = function () { cur = c; show(); }; $('pick').appendChild(b); });
  all('[data-l]').forEach(function (b) { b.onclick = function () { if (look !== b.dataset.l) { look = b.dataset.l; show(at); } }; });
  all('[data-r]').forEach(function (b) { b.onclick = function () { rate = +b.dataset.r; press('[data-r]', 'r', b.dataset.r); if (P[look]) P[look].rate(rate); }; });
  all('[data-k]').forEach(function (b) { b.onclick = function () { press('[data-k]', 'k', b.dataset.k); if (P['new']) P['new'].home(b.dataset.k === '1'); }; });
  btn(false); $('play').onclick = function () { var p = P[look]; if (p && p.info) p.playing() ? p.pause() : p.play(); };
  $('seek').oninput = function () { var p = P[look]; if (p && p.info) { p.pause(); p.time(this.value / 1000 * p.info.len); } };
  $('cam').onclick = function () { P[look].turn(0, 0); this.hidden = true; };
  document.addEventListener('visibilitychange', function () { if (document.hidden && P[look]) P[look].pause(); });
  L.forEach(function (c) { if (location.hash === '#' + c[0]) cur = c; }); show();
})();
