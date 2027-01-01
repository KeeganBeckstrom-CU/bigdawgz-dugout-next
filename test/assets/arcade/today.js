/* Today's reps: ten in each of the four 3D games is a full day of mental work, about ten minutes.
   Kept on this phone for each player. The games call add() once per rep that counts; the Arcade and the
   end of every session show where the day stands. Missing a day only restarts the run of days.
   Today's practice (fx.html?g=...&day=1) opens each game straight into one drill, then hands over to the next game. */
(function () {
  var NEED = 10, GAMES = ['steal3', 'glove3', 'bases3', 'derby3'], UNIT = { steal3: 'reps', glove3: 'plays', bases3: 'plays', derby3: 'pitches' }, NAME = { steal3: 'Steal or Stay', glove3: 'Gold Glove', bases3: 'Run the Bases', derby3: 'Home Run Derby' };
  var P = window.Profile, KEY = 'bp-reps:' + (P && P.who || 'me');
  function yesterday(day) { var d = new Date(day + 'T12:00:00'); d.setDate(d.getDate() - 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function read() {
    var s; try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} if (!s || typeof s !== 'object') s = {};
    var t = P.today(); if (s.day !== t) { s.day = t; s.n = {}; } s.n = s.n || {};
    if (s.last !== t && s.last !== yesterday(t)) s.run = 0; s.run = s.run || 0; return s;
  }
  function count(s) { return GAMES.filter(function (g) { return (s.n[g] || 0) >= NEED; }).length; }
  function state() { var s = read(); return { n: s.n, done: count(s), run: s.run, need: NEED }; }
  /* one rep; the tenth in a game earns 10 XP, and finishing the fourth game earns 20 more and a day on the run */
  function add(g) {
    if (GAMES.indexOf(g) < 0) return; var s = read(), was = s.n[g] || 0; s.n[g] = was + 1;
    var hit = was + 1 === NEED, all = hit && count(s) === GAMES.length; if (all) { s.run++; s.last = s.day; }
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} if (hit) P.award(all ? 30 : 10);
  }
  /* today's practice: a different drill in each game from one day to the next */
  var PLAN = { steal3: ['reads', 'reps', 'knowit', 'dirt'], glove3: ['knowit', 'reads', 'reps'], bases3: ['reads', 'knowit', 'reps'], derby3: ['eye', 'real', 'knowit'] }, ON = new URLSearchParams(location.search).get('day') === '1', FIX = new URLSearchParams(location.search).get('fix') === '1', WORK = (/^[a-z0-9.]{1,12}$/.exec(new URLSearchParams(location.search).get('work') || '') || [''])[0], used = false, aimed = null;
  function next(s) { var left = GAMES.filter(function (g) { return (s.n[g] || 0) < NEED; }); return left.filter(function (g) { return s.n[g]; })[0] || left[0]; }
  function href(g) { return 'fx.html?g=' + g + '&day=1'; }
  /* what to open this game into, once: { drill, n, lv }, or null for the ordinary menu. peek leaves it for the game itself. */
  function day(g, peek) {
    if (FIX && !used && GAMES.indexOf(g) >= 0) { if (!peek) used = true; return { drill: 'fix', n: 10, lv: Math.max(0, Math.min(3, +(read().lv || {})[g] || 0)) }; }
    if (WORK && !used && GAMES.indexOf(g) >= 0) { if (!peek) used = true; return { drill: 'work', w: WORK, n: 10, lv: Math.max(0, Math.min(3, +(read().lv || {})[g] || 0)) }; } // one skill, picked on the drills page
    if (!ON || used || GAMES.indexOf(g) < 0) return null; var s = read(), k = s.n[g] || 0; if (k >= NEED) return null; if (!peek) used = true;
    return { drill: PLAN[g][Math.floor(Date.parse(s.day + 'T12:00:00Z') / 864e5) % PLAN[g].length], n: Math.max(5, NEED - k), lv: Math.max(0, Math.min(3, +(s.lv || {})[g] || 0)) };
  }
  function level(g, lv) { if (GAMES.indexOf(g) < 0) return; var s = read(); s.lv = s.lv || {}; s.lv[g] = lv; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  /* a session built around one read (fx.html?g=...&fix=1): the game names it, reports each time it comes up, and the end of the session says how it went */
  function aim(id, name) { aimed = { id: String(id), name: name, n: 0, ok: 0 }; }
  function hit(id, ok) { if (aimed && aimed.id === String(id)) { aimed.n++; if (ok) aimed.ok++; } }
  function went() {
    var a = aimed; if (!a || !a.n) return ''; var d = document.createElement('i'); d.textContent = a.name; aimed = { id: a.id, name: a.name, n: 0, ok: 0 };
    return '<p class="tdl on"><b>' + d.innerHTML + ':</b> ' + a.ok + ' of ' + a.n + ' right this time.</p>';
  }
  /* how each drill has gone lately: right and tries, older ones fading out. The field, the bases and the pitcher's moves keep their own */
  function tally(g, id, ok) { var s = read(), d = s.dr = s.dr || {}, a = d[g + '.' + id] = d[g + '.' + id] || [0, 0]; if (a[1] >= 24) { a[0] /= 2; a[1] /= 2; } a[1]++; if (ok) a[0]++; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function js(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  function score(g, w) { var a = (read().dr || {})[g + '.' + w] || (js({ steal3: 'bp-steal3d', glove3: 'bp-glove3d', bases3: 'bp-bases3d' }[g] || '-').sk || {})[g === 'steal3' ? w : w.split('.')[0]]; return a && a[1] >= 4 ? Math.round(100 * a[0] / a[1]) : -1; }
  function days(n) { return n > 1 ? ' That’s ' + n + ' days in a row.' : ''; }
  /* one line for the end of a session */
  function line(g) {
    var W = went(), s = state(), k = s.n[g] || 0, left = GAMES.filter(function (x) { return (s.n[x] || 0) < NEED; });
    if (!left.length) return W + '<p class="tdl on"><b>Today’s reps are done.</b>' + days(s.run) + '</p>';
    if (k < NEED) return W + '<p class="tdl"><b>Today’s reps:</b> ' + k + ' of ' + NEED + ' ' + UNIT[g] + ' here.</p>';
    return W + '<p class="tdl on"><b>Done here for today.</b> ' + (left.length === 1 ? 'Only ' + NAME[left[0]] + ' is left.' : left.length + ' games to go.') + '</p><a class="d3go tdn" href="' + href(next(s)) + '">Next: ' + NAME[next(s)] + '</a>';
  }
  /* the one thing worth practicing next, out of everything the four games have seen him do lately */
  function weak() {
    var L = [['steal3', 'bp-steal3d'], ['glove3', 'bp-glove3d'], ['bases3', 'bp-bases3d']].map(function (x) { var w = js(x[1]).weak; return w && w.length === 2 && [x[0], String(w[0]), +w[1] || 0]; });
    var r = js('bp-derby3d').rb || {}; // real at-bats: strikes seen and swung at, balls seen and swung at
    if (r.b >= 10 && r.bs / r.b > .25) L.push(['derby3', 'Letting balls go by', Math.round(100 - 100 * r.bs / r.b)]);
    if (r.s >= 10 && r.ss / r.s < .7) L.push(['derby3', 'Swinging at strikes', Math.round(100 * r.ss / r.s)]);
    return L.filter(Boolean).sort(function (a, b) { return a[2] - b[2]; })[0] || null;
  }
  /* the Arcade: how each card stands, and one line under them */
  function hub(nav) {
    var s = state(), bar = nav.querySelector('.tday');
    nav.querySelectorAll('.t3d').forEach(function (a) {
      var g = (a.getAttribute('href').match(/g=(\w+)/) || [])[1], k = Math.min(NEED, s.n[g] || 0), e = a.querySelector('em'); if (!e) return;
      e.textContent = k >= NEED ? 'Done' : k ? k + ' of ' + NEED : '3D'; a.classList.toggle('dn', k >= NEED);
    });
    var w = weak(), fix = nav.querySelector('.tfix'); if (!fix && w) { fix = document.createElement('a'); fix.className = 'tfix'; nav.appendChild(fix); }
    if (fix) { fix.hidden = !w; if (w) { fix.href = 'fx.html?g=' + w[0] + '&fix=1'; fix.innerHTML = '<span><b></b> is your toughest one lately, ' + w[2] + '% right.</span><u>Practice it in ' + NAME[w[0]] + '</u>'; fix.querySelector('b').textContent = w[1]; } }
    if (bar) bar.innerHTML = '<span>' + (s.done === GAMES.length ? '<b>Today’s reps are done.</b>' + (s.run > 1 ? ' ' + s.run + ' days in a row.' : ' Nice work.') + '</span>' : '<b>Today’s reps:</b> ' + (s.done ? s.done + ' of 4 games done' + (s.run ? ', ' + s.run + '-day run' : '') : s.run ? 'keep your ' + s.run + '-day run going' : NEED + ' in each game') + '.</span><a class="tgo" href="' + href(next(s)) + '">' + (s.done || Object.keys(s.n).length ? 'Keep going' : 'Start practice') + '</a>' + '<a class="tgo tdr" href="drills.html">Drills</a>');
  }
  /* hand a practice link to the phone's share sheet, or copy it. o: q (after the ?), page (if not this one), title, text, box to show the link in if neither works, done */
  function send(o) {
    var u = (o.page ? new URL(o.page, location.href).href : location.href.split(/[?#]/)[0]) + '?' + o.q;
    function show() { var i = document.createElement('input'); i.className = 'bpurl'; i.readOnly = true; i.value = u; i.setAttribute('aria-label', 'Practice link'); i.style.cssText = 'width:100%;margin-top:10px;height:44px;border:0;border-radius:8px;padding:0 12px;font-size:16px;background:#e9e5dc;color:#1c1030'; var old = o.box.querySelector('.bpurl'); if (old) old.remove(); o.box.appendChild(i); i.focus(); i.select(); }
    if (navigator.share && matchMedia('(pointer:coarse)').matches) return navigator.share({ title: o.title, text: o.title + ': ' + o.text, url: u }).catch(function () {});
    if (navigator.clipboard) return navigator.clipboard.writeText(u).then(o.done, show); show();
  }
  /* the Drills page: a coach turns on sending, then taps the drill to send */
  function drills(box) {
    var tried = 0, got = 0, all = document.querySelectorAll('.drs a');
    all.forEach(function (a) {
      var q = new URLSearchParams(a.getAttribute('href').split('?')[1]), p = score(q.get('g'), q.get('work')), i; if (p < 0) return;
      tried++; if (p >= 80) got++; i = document.createElement('i'); i.className = p >= 80 ? 'top' : p < 60 ? 'low' : ''; i.textContent = p + '%'; i.setAttribute('aria-label', p + ' percent right lately'); a.insertBefore(i, a.firstChild);
    });
    if (tried) document.querySelector('.drt p').innerHTML = 'You’ve tried <b>' + tried + '</b> of ' + all.length + '. You get <b>' + got + '</b> right at least 80% of the time.';
    var b = box.querySelector('button'), m = box.querySelector('p'), on = false;
    function say(t) { m.textContent = t; m.hidden = !t; }
    b.onclick = function () {
      on = !on; document.body.classList.toggle('drsend', on); b.setAttribute('aria-pressed', on); b.textContent = on ? 'Done sending' : 'Coaches: send a drill'; var old = box.querySelector('.bpurl'); if (old) old.remove();
      say(on ? 'Tap a drill below. Your players open the link and go right to it.' : '');
    };
    document.querySelectorAll('.drs a').forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (!on) return; e.preventDefault();
        var n = a.querySelector('b').textContent, u = a.getAttribute('href').split('?');
        send({ page: u[0], q: u[1], title: n + ' drill', text: a.querySelector('small').textContent, box: box, done: function () { say(n + ' link copied. Paste it in your team chat.'); } });
      });
    });
  }
  window.BPToday = { tally: tally, drills: drills, send: send, add: add, line: line, hub: hub, state: state, weak: weak, day: day, level: level, lv: function (g) { return Math.max(0, Math.min(3, +(read().lv || {})[g] || 0)); }, over: function () { return ''; }, title: function (t) { return t; }, leave: function () {}, club: function () { return Math.random() < .5 ? 'rac' : 'gee'; }, aim: aim, hit: hit };
})();
