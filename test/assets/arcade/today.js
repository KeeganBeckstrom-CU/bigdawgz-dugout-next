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
  var PLAN = { steal3: ['reads', 'reps', 'knowit', 'dirt', 'lob'], glove3: ['knowit', 'reads', 'reps'], bases3: ['reads', 'knowit', 'reps'], derby3: ['eye', 'real', 'knowit'] }, ON = new URLSearchParams(location.search).get('day') === '1', FIX = new URLSearchParams(location.search).get('fix') === '1', WORK = (/^[a-z0-9.]{1,12}$/.exec(new URLSearchParams(location.search).get('work') || '') || [''])[0], used = false, aimed = null, checked = false;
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
  /* one line for the end of a session. Under half right, going again is the main button and the next game waits */
  function line(g, r) {
    var C = sent(g); if (C) return went() + C;
    var W = went(), s = state(), k = s.n[g] || 0, left = GAMES.filter(function (x) { return (s.n[x] || 0) < NEED; });
    if (!left.length) return W + '<p class="tdl on"><b>Today’s reps are done.</b>' + days(s.run) + '</p>';
    if (k < NEED) return W + '<p class="tdl"><b>Today’s reps:</b> ' + k + ' of ' + NEED + ' ' + UNIT[g] + ' here.</p>';
    var low = r < .5; return W + '<p class="tdl' + (low ? '"><b>One more round will help.</b> ' : ' on"><b>Done here for today.</b> ') + (left.length === 1 ? low ? NAME[left[0]] + ' is the last one.' : 'Only ' + NAME[left[0]] + ' is left.' : left.length + ' games to go.') + '</p><a class="d3go tdn' + (low ? ' low' : '') + '" href="' + href(next(s)) + '">Next: ' + NAME[next(s)] + '</a>';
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
    var s = state(), bar = nav.querySelector('.tday'), coach = plan(read()); if (coach && !left(coach).length) coach = null;
    nav.querySelectorAll('.t3d').forEach(function (a) {
      var g = (a.getAttribute('href').match(/g=(\w+)/) || [])[1], k = Math.min(NEED, s.n[g] || 0), e = a.querySelector('em'); if (!e) return;
      e.textContent = k >= NEED ? 'Done' : k ? k + ' of ' + NEED : '3D'; a.classList.toggle('dn', k >= NEED);
    });
    var w = weak(), fix = nav.querySelector('.tfix'); if (!fix && w) { fix = document.createElement('a'); fix.className = 'tfix'; nav.appendChild(fix); }
    if (fix) { fix.hidden = !w; if (w) { fix.href = 'fx.html?g=' + w[0] + '&fix=1'; fix.innerHTML = '<span><b></b> is your toughest one lately, ' + w[2] + '% right.</span><u>Practice it in ' + NAME[w[0]] + '</u>'; fix.querySelector('b').textContent = w[1]; } }
    if (bar) bar.innerHTML = '<span>' + (s.done === GAMES.length ? '<b>Today’s reps are done.</b>' + (s.run > 1 ? ' ' + s.run + ' days in a row.' : ' Nice work.') + '</span>' : '<b>Today’s reps:</b> ' + (s.done ? s.done + ' of 4 games done' + (s.run ? ', ' + s.run + '-day run' : '') : s.run ? 'keep your ' + s.run + '-day run going' : NEED + ' in each game') + '.</span><a class="tgo" href="' + href(next(s)) + '">' + (s.done || Object.keys(s.n).length ? 'Keep going' : 'Start practice') + '</a>' + '<a class="tgo tdr" href="drills.html">' + (coach ? (coach.own ? 'Drills: ' : 'Coach: ') + (coach.ids.length - left(coach).length) + ' of ' + coach.ids.length : 'Drills') + '</a>');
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
    var tried = 0, got = 0, low = [], had = [], all = document.querySelectorAll('.drs a');
    all.forEach(function (a) {
      var q = new URLSearchParams(a.getAttribute('href').split('?')[1]), p = score(q.get('g'), q.get('work')), i; if (p < 0) return;
      tried++; had.push([p, name(a)]); if (p >= 80) got++; else low.push([p, a]); i = document.createElement('i'); i.className = p >= 80 ? 'top' : p < 60 ? 'low' : ''; i.textContent = p + '%'; i.setAttribute('aria-label', p + ' percent right lately'); a.insertBefore(i, a.firstChild);
    });
    if (tried) document.querySelector('.drt p').innerHTML = 'You’ve tried <b>' + tried + '</b> of ' + all.length + '. You get <b>' + got + '</b> right at least 80% of the time.';
    fromCoach(all); if (!plan(read())) mine(low); if (tried > 2) report(had, all.length);
    var b = box.querySelector('button'), m = box.querySelector('p'), on = false, picks = [], go = document.createElement('button'); go.type = 'button'; go.className = 'drgo'; go.hidden = true; b.after(go);
    function say(t) { m.textContent = t; m.hidden = !t; }
    function draw() {
      all.forEach(function (a) { var k = picks.indexOf(a); a.classList.toggle('pk', k >= 0); if (k >= 0) a.dataset.k = k + 1; else delete a.dataset.k; });
      go.hidden = !picks.length; go.textContent = 'Send ' + (picks.length === 1 ? 'this drill' : picks.length + ' drills'); var old = box.querySelector('.bpurl'); if (old) old.remove();
    }
    b.onclick = function () {
      on = !on; picks = []; document.body.classList.toggle('drsend', on); b.setAttribute('aria-pressed', on); b.textContent = on ? 'Cancel' : 'Coaches: send drills'; draw();
      say(on ? 'Tap the drills you want, in order. Your players get one link.' : '');
    };
    go.onclick = function () {
      var n = picks.map(name), one = picks.length === 1, u = one ? picks[0].getAttribute('href').split('?') : ['drills.html', 'do=' + picks.map(idOf).join('-')];
      send({ page: u[0], q: u[1], title: one ? n[0] + ' drill' : picks.length + ' drills from your coach', text: one ? picks[0].querySelector('small').textContent : n.join(', '), box: box, done: function () { say('Link copied. Paste it in your team chat.'); } });
    };
    all.forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (!on) return; e.preventDefault(); var k = picks.indexOf(a);
        if (k >= 0) picks.splice(k, 1); else if (picks.length < 8) picks.push(a); else return say('Eight is the most you can send at once.');
        say('Tap the drills you want, in order. Your players get one link.'); draw();
      });
    });
  }
  function name(a) { var t = a.querySelector('b').textContent; return /work=know/.test(a.getAttribute('href')) ? t + ' questions' : t; }
  function idOf(a) { var q = new URLSearchParams(a.getAttribute('href').split('?')[1]); return q.get('g')[0] + q.get('work'); } // s, g, b or d for the game, then the drill
  function hrefOf(id) { return 'fx.html?g=' + { s: 'steal3', g: 'glove3', b: 'bases3', d: 'derby3' }[id[0]] + '&work=' + id.slice(1); }
  /* the drills a coach sent in one link (drills.html?do=g2.4-sr1p): kept until they're done, or for two weeks */
  function plan(s) { var p = s.plan; return p && p.ids && p.ids.length && Date.parse(s.day) - Date.parse(p.day) < 12096e5 && (left(p).length || p.end === s.day) ? p : null; }
  function left(p) { return p.ids.filter(function (x) { return !p.done[x[0]]; }); }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function fromCoach(all) {
    var s = read(), by = {}, want = new URLSearchParams(location.search).get('do'), ids = []; all.forEach(function (a) { by[idOf(a)] = a; });
    if (want) want.split('-').slice(0, 8).forEach(function (x) { if (by.hasOwnProperty(x) && !ids.some(function (y) { return y[0] === x; })) ids.push([x, name(by[x])]); });
    if (ids.length && JSON.stringify(ids) !== JSON.stringify((plan(s) || {}).ids)) { s.plan = { ids: ids, day: s.day, done: {} }; save(s); }
    var p = plan(s); if (!p) return; var L = left(p), d = document.createElement('section'); d.className = 'drs drp';
    d.innerHTML = '<h2>' + (p.own ? 'Your lowest skills' : 'From your coach') + '</h2><p>' + (L.length ? p.ids.length - L.length + ' of ' + p.ids.length + ' done' : 'All done. Nice work.') + '</p><div>' + p.ids.map(function (x) { return '<a href="' + hrefOf(x[0]).replace('&', '&amp;') + '"' + (p.done[x[0]] ? ' class="dn"' : '') + '><b></b><small></small></a>'; }).join('') + '</div>' + (L.length ? '<a class="tgo" href="' + hrefOf(L[0][0]).replace('&', '&amp;') + '">' + (L.length < p.ids.length ? 'Keep going' : 'Start') + '</a>' : '');
    d.querySelectorAll('div a').forEach(function (a, i) { var x = p.ids[i]; a.firstChild.textContent = x[1]; a.lastChild.textContent = p.done[x[0]] ? 'Done' : by[x[0]] ? by[x[0]].querySelector('small').textContent : ''; });
    document.querySelector('.drt').after(d);
  }
  /* his own three lowest, as one short practice. Two drills can share a score (covering first, covering your bag), so only one of those */
  function mine(low) {
    var had = {}, L = low.sort(function (x, y) { return x[0] - y[0]; }).filter(function (x) { var k = idOf(x[1]).split('.')[0]; if (had[k]) return false; return had[k] = true; }).slice(0, 3); if (L.length < 2) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'tgo drm'; b.innerHTML = 'Work on your lowest ' + (L.length === 2 ? 'two' : 'three') + '<small></small>'; b.lastChild.textContent = L.map(function (x) { return name(x[1]); }).join(', ');
    b.onclick = function () { var s = read(); s.plan = { ids: L.map(function (x) { return [idOf(x[1]), name(x[1])]; }), day: s.day, done: {}, own: 1 }; save(s); location.href = hrefOf(s.plan.ids[0][0]); };
    document.querySelector('.drt').after(b);
  }
  /* his scores as a plain message to send the coach: nothing leaves the phone unless he sends it, and his name isn't in it */
  function report(L, of) {
    L.sort(function (x, y) { return y[0] - x[0]; }); var good = L.filter(function (x) { return x[0] >= 80; }).slice(0, 4), low = L.filter(function (x) { return x[0] < 80; }).slice(-4).reverse();
    function list(a) { return a.map(function (x) { return x[1] + ' ' + x[0] + '%'; }).join('\n'); }
    var t = 'My practice scores on Basepaths\n' + L.length + ' of ' + of + ' drills tried' + (good.length ? '\n\nDoing well:\n' + list(good) : '') + (low.length ? '\n\nStill working on:\n' + list(low) : '');
    var b = document.createElement('button'), m = document.createElement('p'); b.type = 'button'; b.className = 'drrep'; b.textContent = 'Send my scores to my coach'; m.className = 'drrm'; m.setAttribute('role', 'status'); m.hidden = true;
    function show() { m.hidden = false; m.style.whiteSpace = 'pre-line'; m.textContent = t; }
    b.onclick = function () {
      if (navigator.share && matchMedia('(pointer:coarse)').matches) return navigator.share({ text: t }).catch(function (e) { if (e && e.name !== 'AbortError') show(); });
      if (navigator.clipboard) return navigator.clipboard.writeText(t).then(function () { m.hidden = false; m.textContent = 'Copied. Paste it in a message to your coach.'; }, show); show();
    };
    document.querySelector('.drt').appendChild(b); b.after(m);
  }
  /* the end of a drill from the coach's list: check it off and hand over to the next one */
  function sent(g) {
    if (!WORK || checked) return ''; checked = true; var s = read(), p = plan(s), id = g[0] + WORK; if (!p || !p.ids.some(function (x) { return x[0] === id; })) return '';
    p.done[id] = 1; var L = left(p); if (!L.length) p.end = s.day; save(s); var t = document.createElement('i'); t.textContent = L.length ? L[0][1] : '';
    return '<p class="tdl on"><b>' + (p.own ? 'Your lowest skills' : 'From your coach') + ':</b> ' + (L.length ? p.ids.length - L.length + ' of ' + p.ids.length + ' done.' : 'all ' + p.ids.length + ' done. Nice work.') + '</p>' + (L.length ? '<a class="d3go tdn" href="' + hrefOf(L[0][0]).replace('&', '&amp;') + '">Next: ' + t.innerHTML + '</a>' : '');
  }
  window.BPToday = { tally: tally, drills: drills, send: send, add: add, line: line, hub: hub, state: state, weak: weak, day: day, level: level, lv: function (g) { return Math.max(0, Math.min(3, +(read().lv || {})[g] || 0)); }, over: function () { return ''; }, title: function (t) { return t; }, leave: function () {}, club: function () { return Math.random() < .5 ? 'rac' : 'gee'; }, aim: aim, hit: hit };
})();

/* ---------- baseball words: tap one in the coaching to see what it means; the whole list is on the Drills page ---------- */
(function () {
  var W = [
    ["force|forced|force play", "force", "A runner has to run because the runner behind him needs his base. Touch the next base with the ball and he’s out. No tag needed."],
    ["tag up|tagged up|tags up|tagging up", "tag up", "On a fly ball, go back and touch your base. Once it’s caught, you can run."],
    ["cutoff man|cutoff|relay man|relay", "cutoff man", "The fielder who stands between the outfielder and the base. He can catch a long throw and send it on, or hold it."],
    ["rundown|pickle", "rundown", "A runner is caught between two bases and fielders chase him back and forth. Also called a pickle."],
    ["infield fly|infield fly rule", "infield fly", "With a force at third and less than two outs, an easy infield pop-up is an out even if it drops. Runners don’t have to go."],
    ["obstruction", "obstruction", "A fielder without the ball gets in a runner’s way. The umpire can give the runner the base."],
    ["interference", "interference", "Getting in the way of someone making a play. A runner who does it is usually out. A catcher who gets in the way of a swing gives the batter first base."],
    ["double plays|double play", "double play", "Two outs on one play."],
    ["balk", "balk", "An illegal move by the pitcher with runners on. Every runner moves up a base."],
    ["rubber", "rubber", "The white strip on the mound. The pitcher’s foot has to be touching it when he pitches."],
    ["gap", "gap", "The open grass between two outfielders."],
    ["in-between hop|short hop", "hop", "How the ball bounces to you. Just off the dirt or coming down is easy. On its way up is the hard one."],
    ["backhand", "backhand", "Reaching across your body to catch with the glove turned over."],
    ["changeup|changeups", "changeup", "A slow pitch thrown to look like a fastball."],
    ["hit and run", "hit and run", "The runner goes with the pitch and the batter has to swing, so the runner gets a head start."],
    ["sacrifice bunt|sacrifice fly|sacrifice", "sacrifice", "You make an out on purpose, or on a fly ball, to move a runner up."],
    ["the other way", "the other way", "Hitting to the side you don’t pull to. That’s right field for a righty and left field for a lefty."],
    ["appeal", "appeal", "The fielders tell the umpire a runner missed a base or left too soon. They touch the base with the ball, and he decides."],
    ["pump fake|pump fakes", "pump fake", "Pretending to throw and keeping the ball."],
    ["delayed steal", "delayed steal", "You wait a moment before you go, until nobody is watching you or the catcher lobs the ball back."],
    ["squeeze", "squeeze", "The runner on third runs home while the batter bunts, so the batter has to get the bat on it."],
    ["doubled off|doubled up|double him off", "doubled off", "A fly ball or line drive is caught and the ball gets to your base before you do, so you’re out too."],
    ["lead runner", "lead runner", "The runner who is closest to home."],
    ["pickoff throw|pickoff", "pickoff", "The pitcher throws to a base to get a runner who is leading off."],
    ["green light", "green light", "The coach says you can go, or swing, if you think it’s a good one."],
    ["crow hop", "crow hop", "A small hop toward your target before a long throw. It puts your legs into it."],
    ["wild pitch|passed ball", "wild pitch", "A pitch that gets away from the catcher, so runners can move up."],
    ["infield in|infield’s in|Infield’s in", "infield in", "The infielders stand closer so they can throw out a runner going home."],
    ["line drive|line drives", "line drive", "A ball hit hard and straight that hasn’t touched the ground."],
    ["pop-up|pop-ups", "pop-up", "A ball hit high in the air over the infield."],
    ["backs up|back up bases|back up a base|back up the throw|back up first|back up second|back up third|back up home", "back up", "Run behind the base or the fielder, so you can stop the ball if it gets by."]
  ];
  var all = [], at = {}; W.forEach(function (w, i) { w[0].split('|').forEach(function (t) { all.push(t); at[t.toLowerCase()] = i; }); });
  all.sort(function (a, b) { return b.length - a.length; }); var re = new RegExp('(^|[^a-z’-])(' + all.join('|') + ')(?![a-z-])', 'i');
  function mark(box) { // at most two in one box, each word once
    if (!box) return; var used = {}, n = 0, ps = box.querySelectorAll('p:not(.s3seq)');
    for (var k = 0; k < ps.length; k++) {
      var tw = document.createTreeWalker(ps[k], NodeFilter.SHOW_TEXT), t, L = []; while ((t = tw.nextNode())) L.push(t);
      for (var i = 0; i < L.length && n < 2; i++) { var m = re.exec(L[i].data); if (!m) continue; if (at[m[2].toLowerCase()] in used) { L.splice(i + 1, 0, L[i].splitText(m.index + m[0].length)); continue; }
        used[at[m[2].toLowerCase()]] = 1; n++; var r = L[i].splitText(m.index + m[1].length), b = document.createElement('span'); L.splice(i + 1, 0, r.splitText(m[2].length));
        b.tabIndex = 0; b.setAttribute('role', 'button'); b.className = 'bpw'; b.setAttribute('aria-expanded', 'false'); b.dataset.w = at[m[2].toLowerCase()]; r.parentNode.insertBefore(b, r); b.appendChild(r); }
    }
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('.bpw'); if (!b) return; ev.stopPropagation(); ev.preventDefault();
    var p = b.closest('p'), was = b.getAttribute('aria-expanded') === 'true', box = p.parentNode; box.querySelectorAll('.bpwd').forEach(function (d) { d.remove(); }); box.querySelectorAll('.bpw').forEach(function (x) { x.setAttribute('aria-expanded', 'false'); });
    if (was) return; var w = W[+b.dataset.w], d = document.createElement('p'); d.className = 'bpwd'; d.setAttribute('role', 'status'); d.innerHTML = '<b>' + w[1].charAt(0).toUpperCase() + w[1].slice(1) + ':</b> ' + w[2]; b.setAttribute('aria-expanded', 'true'); p.parentNode.insertBefore(d, p.nextSibling); b.blur();
  }, true);
  document.addEventListener('keydown', function (ev) { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.className === 'bpw') { ev.preventDefault(); ev.stopPropagation(); ev.target.click(); } }, true);
  BPToday.words = mark;
  var end = document.querySelector('.drn'); if (end) { var s = document.createElement('details'); s.className = 'bpwl'; s.innerHTML = '<summary>Baseball words</summary><dl>' + W.slice().sort(function (a, b) { return a[1] < b[1] ? -1 : 1; }).map(function (w) { return '<div><dt>' + w[1].charAt(0).toUpperCase() + w[1].slice(1) + '</dt><dd>' + w[2] + '</dd></div>'; }).join('') + '</dl>'; end.parentNode.insertBefore(s, end); }
})();

/* ---------- a question you missed comes back until you've had that kind right twice ---------- */
(function () {
  var KEY = 'bp-know'; function read() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  BPToday.again = {
    want: function (g, lately) { // the kind to ask now, or '' for any; about every other question while some are left
      var d = read()[g] || {}, L = Object.keys(d).filter(function (k) { return lately.indexOf(k) < 0; }); return L.length && Math.random() < .5 ? L[Math.floor(Math.random() * L.length)] : '';
    },
    rest: function (names, k) { return Object.keys(names).filter(function (x) { return x !== k; }); },
    mark: function (g, k, ok) { // true when this right answer clears it
      var s = read(), d = s[g] = s[g] || {}, was = d[k] || 0; if (!ok) d[k] = 2; else if (was > 1) d[k] = was - 1; else delete d[k];
      try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} return ok && was === 1;
    }
  };
})();
