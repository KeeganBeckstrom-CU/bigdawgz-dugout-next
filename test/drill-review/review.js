/* Review page for the drill clips. Votes and notes stay on this device until "Copy my review". */
(function () {
  var D = window.DR, KEY = 'bp-drill-review', R = {}, cur = null, P, cat = '', $ = function (i) { return document.getElementById(i); };
  try { R = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}
  var by = {}; D.clips.forEach(function (c) { by[c.id] = c; });
  function save() { try { localStorage.setItem(KEY, JSON.stringify(R)); } catch (e) {} count(); }
  function st(c) { var r = R[c.id]; return r && r.s ? r.s : ''; }
  function stale(c) { var r = R[c.id]; return r && r.s && r.v !== c.v; }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function count() { var ok = 0, fx = 0; D.clips.forEach(function (c) { var s = st(c); if (s === 'ok') ok++; else if (s === 'fix') fx++; }); $('count').textContent = ok + ' of ' + D.clips.length + ' approved' + (fx ? ', ' + fx + ' need changes' : ''); }
  function word(c) { var s = st(c); return stale(c) ? 'Updated since your review' : s === 'ok' ? 'Approved' : s === 'fix' ? 'Needs changes' : Math.round(c.l) + ' seconds'; }
  var shown = [], left = false; try { left = localStorage.getItem('bp-drill-hand') === 'L'; } catch (e) {}
  function list() {
    var q = $('q').value.trim().toLowerCase(), f = $('show').value, g = $('grid'), last = ''; g.textContent = ''; shown = [];
    D.clips.forEach(function (c) {
      if (cat && c.c !== cat) return; var s = st(c); if (f === 'new' && s && !stale(c)) return; if ((f === 'ok' || f === 'fix') && s !== f) return; if (f === 'flag' && !c.note) return;
      if (q && (c.n + ' ' + D.drills[c.d].n).toLowerCase().indexOf(q) < 0) return;
      if (c.c !== last) { g.appendChild(el('h3', '', D.cat[c.c])); last = c.c; }
      var b = el('button', 'c' + (cur === c ? ' on' : '')), w = el('span'), i = el('img'); b.type = 'button'; b.dataset.id = c.id; i.src = 'img/' + c.id + '.webp?' + c.v; i.alt = ''; i.loading = 'lazy'; i.width = 320; i.height = 240; w.appendChild(i); b.appendChild(w); var d = el('div', '', c.n); d.appendChild(el('small', stale(c) ? '' : s, word(c))); b.appendChild(d); b.onclick = function () { $('done').textContent = ''; open(c, true); }; g.appendChild(b); shown.push(c);
    });
    if (!shown.length) g.appendChild(el('p', 'none', 'No clips match. Clear the search or pick “All clips”.'));
  }
  function after() { var L = shown.length ? shown : D.clips, i = L.indexOf(cur); return i < 0 ? L[0] : L[i + 1]; }
  /* Approve goes straight on to the next clip. "Needs changes" stays, so there's time to write why */
  function vote(s) { var r = R[cur.id] || (R[cur.id] = {}), was = r.s, to = after(), n = cur.n; r.s = was === s && r.v === cur.v ? '' : s; r.v = cur.v; save(); marks(); list(); if (s === 'fix' && r.s) $('note').focus(); if (s === 'ok' && r.s && to) { open(to, $('stage').getBoundingClientRect().top < -40); $('done').textContent = 'Approved “' + n + '”. Here’s the next one.'; } else $('done').textContent = s === 'ok' && r.s ? 'Approved “' + n + '”. That’s the last clip in this list.' : ''; }
  function marks() { var s = st(cur); $('ok').setAttribute('aria-pressed', s === 'ok'); $('fix').setAttribute('aria-pressed', s === 'fix'); $('ok').textContent = s === 'ok' ? 'Approved' : 'Approve'; $('notebox').hidden = s !== 'fix'; $('note').value = (R[cur.id] || {}).n || ''; }
  function open(c, go) {
    cur = c; var d = D.drills[c.d]; $('crumb').textContent = D.cat[c.c] + (d.n !== c.n ? ' · from “' + d.n + '”' : ''); $('name').textContent = c.n; $('flag').hidden = !c.note; $('flag').textContent = c.note || '';
    var o = $('steps'); o.textContent = ''; (c.steps || d.steps).forEach(function (x) { o.appendChild(el('li', '', c.steps && left && !c.r ? window.DrillClip.words(x, true) : x)); }); $('cues').textContent = d.cues.length ? 'Cues: ' + d.cues.join('. ') + '.' : '';
    $('old').textContent = ''; if (d.v) { var a = el('a', '', 'See the old video'); a.href = d.v; a.target = '_blank'; a.rel = 'noopener'; $('old').appendChild(a); } else $('old').textContent = 'New: this drill never had a video.';
    marks(); document.querySelectorAll('.c').forEach(function (b) { b.classList.toggle('on', b.dataset.id === c.id); });
    history.replaceState(null, '', '#' + c.id); if (go) $('stage').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
    hands(); if (!P) return; $('load').hidden = false; $('load').textContent = 'Loading…'; $('load').style.backgroundImage = 'url("img/' + c.id + '.webp?' + c.v + '")'; $('cam').hidden = true; $('hint').hidden = false;
    P.load(c.id).then(function () { if (cur !== c) return; $('load').hidden = true; ticks(); P.play(); var n = after(); if (n && n !== c) P.warm(n.id); }).catch(function () { $('load').textContent = 'This clip didn’t load. Check your connection and tap it again.'; });
  }
  function ticks() { var t = $('ticks'); t.textContent = ''; t.appendChild(el('em')); P.info.steps.forEach(function (s) { if (s[0] > .1) { var i = el('i'); i.style.left = s[0] / P.info.len * 100 + '%'; t.appendChild(i); } }); lastSay = -1; time(P.time()); }
  var lastSay = -1;
  function time(t) {
    var I = P.info; if (!I) return; $('seek').value = t / I.len * 1000; $('ticks').firstChild.style.width = t / I.len * 100 + '%'; $('time').textContent = '0:' + ('0' + Math.floor(t)).slice(-2);
    var k = 0; I.steps.forEach(function (s, i) { if (t >= s[0]) k = i; }); if (k !== lastSay && I.steps[k]) { lastSay = k; $('say').firstChild.textContent = I.steps[k][3]; $('say').lastChild.textContent = window.DrillClip.words(I.steps[k][2], P.lefty()); }
  }
  var PL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z"/></svg>', PA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4.5h4.2v15H6zM13.8 4.5H18v15h-4.2z"/></svg>';
  function btn(on) { $('play').innerHTML = on ? PA : PL; $('play').setAttribute('aria-label', on ? 'Pause' : 'Play'); }
  btn(false); $('play').onclick = function () { if (P && P.info) P.playing() ? P.pause() : P.play(); };
  $('seek').oninput = function () { if (P && P.info) { P.pause(); P.time(this.value / 1000 * P.info.len); } };
  document.querySelectorAll('[data-r]').forEach(function (b) { b.onclick = function () { document.querySelectorAll('[data-r]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); if (P) P.rate(+b.dataset.r); }; });
  /* left-handed: the same clip in a mirror. Plays tied to the bases stay right-handed */
  function hands() { var on = left && !(cur && cur.r); if (P) P.lefty(on); $('hand').hidden = !!(cur && cur.r); document.querySelectorAll('[data-h]').forEach(function (b) { b.setAttribute('aria-pressed', (b.dataset.h === '1') === on); }); }
  document.querySelectorAll('[data-h]').forEach(function (b) { b.onclick = function () { left = b.dataset.h === '1'; try { localStorage.setItem('bp-drill-hand', left ? 'L' : 'R'); } catch (e) {} hands(); var o = $('steps'); if (cur.steps) cur.steps.forEach(function (x, i) { o.children[i].textContent = window.DrillClip.words(x, left); }); lastSay = -1; if (P && P.info) time(P.time()); }; });
  var SND = window.DrillSound, loud = true; try { loud = localStorage.getItem('bp-drill-sound') !== 'off'; } catch (e) {}
  function snd() { SND.on(loud); $('snd').textContent = loud ? 'Sound on' : 'Sound off'; $('snd').setAttribute('aria-pressed', loud); } if (SND) { snd(); $('snd').onclick = function () { loud = !loud; try { localStorage.setItem('bp-drill-sound', loud ? 'on' : 'off'); } catch (e) {} snd(); }; } else $('snd').hidden = true;
  $('cam').onclick = function () { P.turn(0, 0); this.hidden = true; $('hint').hidden = false; };
  function step(n) { var L = shown.length ? shown : D.clips, i = L.indexOf(cur); open(L[((i < 0 ? 0 : i + n) + L.length) % L.length]); }
  $('next').onclick = function () { $('done').textContent = ''; step(1); }; $('prev').onclick = function () { $('done').textContent = ''; step(-1); }; $('ok').onclick = function () { vote('ok'); }; $('fix').onclick = function () { vote('fix'); };
  $('note').oninput = function () { (R[cur.id] || (R[cur.id] = {})).n = this.value; save(); };
  $('q').oninput = list; $('show').onchange = list;
  $('send').onclick = function () {
    var ok = [], fx = [], no = 0; D.clips.forEach(function (c) { var s = st(c); if (s === 'ok') ok.push(c.id); else if (s === 'fix') fx.push(c.id + ' ' + c.n + ': ' + ((R[c.id].n || '').trim() || 'needs changes')); else no++; });
    var t = 'Drill clip review\n\nApproved (' + ok.length + '): ' + (ok.join(', ') || 'none') + '\n\nNeeds changes (' + fx.length + '):\n' + (fx.map(function (x) { return '- ' + x; }).join('\n') || 'none') + '\n\nNot reviewed: ' + no; $('dtext').value = t;
    var say = function (y) { $('dmsg').textContent = y ? 'Copied. Paste it into the project chat and I’ll take it from there.' : 'Select the text below, copy it, and paste it into the project chat.'; $('dlg').showModal(); }; if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { say(true); }, function () { say(false); }); else say(false);
  };
  var N = $('cats'); [['', 'All']].concat(Object.keys(D.cat).map(function (k) { return [k, D.cat[k]]; })).forEach(function (c) { var b = el('button', '', c[1]); b.type = 'button'; b.setAttribute('aria-pressed', !c[0]); b.onclick = function () { cat = c[0]; N.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); list(); }; N.appendChild(b); });
  D.left.forEach(function (x) { $('left').appendChild(el('li', '', x.n)); });
  count(); list();
  try { P = new window.DrillClip($('stage'), { progress: function (k) { if (!$('load').hidden) $('load').textContent = k < 1 ? 'Loading… ' + Math.round(k * 100) + '%' : 'Loading…'; }, on: function (e, x) { if (e === 'time') time(x); else if (e === 'play') btn(true); else if (e === 'pause') btn(false); else if (e === 'turn') { $('cam').hidden = false; $('hint').hidden = true; } } }); window.__clip = P; P.ready.catch(function () { $('load').textContent = 'This browser can’t draw the clips. Try Safari or Chrome, updated to the latest version.'; }); } catch (e) { P = null; $('load').textContent = 'This browser can’t draw the clips. Try Safari or Chrome, updated to the latest version.'; }
  open(by[location.hash.slice(1)] || D.clips.filter(function (c) { return !st(c) || stale(c); })[0] || D.clips[0]);
  document.addEventListener('keydown', function (e) {
    var t = e.target; if (e.ctrlKey || e.metaKey || e.altKey || $('dlg').open || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return; var k = e.key.toLowerCase();
    if (k === ' ' && t.tagName !== 'BUTTON' && t.tagName !== 'SUMMARY') $('play').click(); else if (k === 'arrowright') $('next').click(); else if (k === 'arrowleft') $('prev').click(); else if (k === 'a') $('ok').click(); else if (k === 'n') $('fix').click(); else return; e.preventDefault();
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden && P) P.pause(); });
})();
