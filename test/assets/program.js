/* Training program, part 3: the screens. Shows whatever PGM.build gives back and saves only two things: the setup and what the coach changed.
   To put it in the app: PGUI.mount(element, { get, set, players, coach }) with get/set reading and writing S.program. */
(function () {
  'use strict';
  var M = window.PGM, G = window.PGD, LIB = (window.DRL || {}).D || [], U = M.util, LS = 'bp-program';
  var box, st, plan, V = { tab: 'season', i: -1, w: 0, cat: '', pl: '', q: '', have: true, setup: false, who: '', hwho: '', sheet: null }, opt = {}, back = null, draft = null;
  var MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], DW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var KIDS = ['Avery', 'Blake', 'Cam', 'Drew', 'Eli', 'Finn', 'Gabe', 'Hank', 'Ike', 'Jace', 'Kai', 'Leo', 'Max', 'Nate'];
  var PC = { build: 'color-mix(in srgb,var(--tp) 60%,#fff)', connect: 'color-mix(in srgb,var(--tp) 35%,#fff)', compete: 'color-mix(in srgb,var(--ta) 65%,#fff)', ready: 'var(--ta)' };
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function sd(s) { return MO[+s.slice(5, 7) - 1] + ' ' + (+s.slice(8)); }
  function dd(s) { return DW[U.dow(s)].slice(0, 3) + ', ' + sd(s); }
  function hm(t, plus) { if (!t) return ''; var a = t.split(':'), m = +a[0] * 60 + +a[1] + (plus || 0), h = Math.floor(m / 60) % 24; return (h % 12 || 12) + ':' + ('0' + m % 60).slice(-2) + (plus == null ? (h < 12 ? ' AM' : ' PM') : ''); }
  function pl(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function list(L) { return L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1]; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  var EK = { speed: 'Speed and agility', pitch: 'Pitching lessons', hit: 'Hitting lessons', strong: 'Strength', class: 'Classroom', other: 'Something else' };
  var IC = { back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', set: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>', pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>', ppl: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c.6-3.600 3.200-5.500 6.500-5.500s5.900 1.900 6.500 5.500M16 5a3.300 3.300 0 0 1 0 6.300M18 14.800c2 .8 3.200 2.600 3.500 5.200"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>' };
  function ic(k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + IC[k] + '</svg>'; }
  function btn(a, t, cls, x) { return '<button type="button" class="pg-b ' + (cls || '') + '" data-pg="' + a + '"' + (x || '') + '>' + t + '</button>'; }
  function icb(a, k, lab, x) { return '<button type="button" class="pg-ic" data-pg="' + a + '" aria-label="' + E(lab) + '"' + (x || '') + '>' + ic(k) + '</button>'; }
  function o1(v, t, cur) { return '<option value="' + E(v) + '"' + (String(v) === String(cur) ? ' selected' : '') + '>' + E(t) + '</option>'; }
  function chip(a, t, on, cls) { return '<button type="button" data-pg="' + a + '" aria-pressed="' + !!on + '" class="' + (cls || '') + '">' + E(t) + '</button>'; }
  function stepper(a, v, lo, hi, lab) { return '<div class="pg-st">' + icb(a + ':-1', 'minus', 'Fewer ' + lab, v <= lo ? ' disabled' : '') + '<b aria-live="polite">' + v + '</b>' + icb(a + ':1', 'plus', 'More ' + lab, v >= hi ? ' disabled' : '') + '</div>'; }

  /* ---------- saved things ---------- */
  function example() {
    var s = U.monday(today()); while (U.diff(today(), s) < 5) s = U.add(s, 7);
    var y = +s.slice(0, 4), g = y + '-04-10'; if (U.diff(s, g) < 28) g = U.add(s, 7 * 13 + 5);
    return { v: 2, sample: 1, age: 12, start: s, kind: 'date', first: g, weeks: 12, days: [{ d: 2, min: 90, time: '18:00', place: 'pl1' }, { d: 0, min: 90, time: '13:00', place: 'pl2' }],
      places: [{ id: 'pl1', n: 'Batting cage', k: 'C', cages: 1, mound: 0 }, { id: 'pl2', n: 'Turf, high ceiling', k: 'H', cages: 0, mound: 0 }], focus: 'balanced', gear: clone(G.PRESETS.team.q), preset: 'team', home: ['helper', 'wall'], coaches: 3, players: kids(12), skip: [], extra: [{ id: 'ex1', kind: 'speed', n: 'Speed and agility', d: 5, min: 60, time: '18:00', thr: 0 }] };
  }
  function kids(n) { var P = opt.players && opt.players.length ? opt.players : KIDS.map(function (x, i) { return { id: 'k' + i, n: x }; }), L = P.slice(0, n).map(function (p) { return { id: p.id, n: p.n }; }); while (L.length < n) L.push({ id: 'k' + L.length, n: 'Player ' + (L.length + 1) }); return L; }
  function load() { var o = null; try { o = opt.get ? opt.get() : JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) {} st = o && o.cfg && o.cfg.days ? o : { cfg: example(), over: {} }; st.over = st.over || {}; var c = st.cfg;
    if (c.sample && c.v !== 2) st = { cfg: example(), over: {} };
    else if (c.v !== 2) { c.v = 2; c.places.forEach(function (p) { if (p.k === 'C') { if (p.cages === 2) p.cages = 1; if (p.n === 'Batting cages') p.n = 'Batting cage'; } }); }   /* Dec 27: a cage is one cage unless the coach says more */
    st.cfg.extra = st.cfg.extra || []; }
  function save() { try { if (opt.set) opt.set(st); else localStorage.setItem(LS, JSON.stringify(st)); } catch (e) {} }
  function calc() { plan = M.build(st.cfg, st.over, LIB); if (V.i < 0 || V.i >= plan.practices.length) { var t = today(), j = plan.practices.findIndex(function (p) { return p.d >= t; }); V.i = Math.max(0, j); } if (V.w >= plan.weeks.length) V.w = 0; }
  function ov(d) { return st.over[d] || (st.over[d] = {}); }
  function done() { save(); calc(); draw(); }
  function name(id) { var d = plan.lib && plan.lib[id]; return d ? d.n : ((plan.app || {})[id] || {}).n || id; }
  function say(t) { var e = document.getElementById('pgt'); if (!e) { e = document.createElement('div'); e.id = 'pgt'; e.className = 'pg-toast'; e.setAttribute('role', 'status'); document.body.appendChild(e); } e.textContent = t; e.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(function () { e.classList.remove('on'); }, 3200); }

  /* ---------- season ---------- */
  function season() {
    var c = st.cfg, p = plan, h = '';
    if (c.sample) h += '<section class="pg-card pg-tip"><h3>This is an example</h3><p class="pg-m">It has your cage on Tuesdays and speed and agility on Fridays. The times, the other practice, the first game and the kids\u2019 names are made up.</p>' + btn('setup', 'Set up my team', 'go') + '</section>';
    if (p.empty) return h + '<section class="pg-card"><h3>No practices fit</h3><p class="pg-m">' + E(p.notes[0]) + '</p></section>';
    var runs = []; p.weeks.forEach(function (w) { var l = runs[runs.length - 1]; if (l && l.k === w.ph && !p.open) l.n++; else if (p.open && l) l.n++; else runs.push({ k: w.ph, n: 1 }); });
    h += '<section class="pg-card"><div class="pg-big"><b>' + p.W + '</b><span>' + (p.W === 1 ? 'week' : 'weeks') + (p.open ? ' in 4-week blocks' : ' to your first game') + '</span></div><p class="pg-m" style="margin-top:6px">' + pl(p.total, 'practice') + ', ' + p.hours + ' hours. ' + (p.open ? 'Add a first game any time and the plan refits.' : 'First game ' + dd(p.end) + '.') + '</p>';
    if (p.open) h += '<p class="pg-m" style="margin-top:12px">Each block is three weeks of building and one week of competing. The next block goes deeper.</p>';
    else h += '<div class="pg-ph">' + runs.map(function (r) { return '<div style="flex:' + r.n + ' 1 0;--c:' + PC[r.k] + '"><i></i><b>' + M.PH[r.k][0] + '</b><small>' + pl(r.n, 'wk') + '</small></div>'; }).join('') + '</div>';
    h += '</section>';
    if (p.notes.length) h += '<ul class="pg-note">' + p.notes.map(function (n) { return '<li>' + E(n) + '</li>'; }).join('') + '</ul>';
    h += '<h2>Where your time goes</h2><section class="pg-card"><div class="pg-mix">' + M.CK.map(function (k) { return '<span>' + G.CATS[k] + '</span><div class="pg-bar" role="img" aria-label="' + p.got[k] + ' percent, goal ' + p.want[k] + ' percent"><i style="width:' + Math.min(100, p.got[k] * 2) + '%"></i><u style="left:' + Math.min(100, p.want[k] * 2) + '%"></u></div><b>' + p.got[k] + '%</b>'; }).join('') + '</div><p class="pg-m" style="margin-top:14px">The colored line is the goal for ' + E(M.FOCUS[c.focus].n.toLowerCase()) + '. Your places decide how close you get.</p></section>';
    h += '<h2>Week by week</h2>';
    var t = today(), cur = Math.max(0, p.weeks.findIndex(function (w) { return U.add(w.from, 7) > t; }));
    h += p.weeks.map(function (w) {
      return '<details class="pg-wk"' + (w.w === cur ? ' open' : '') + '><summary><div><b>Week ' + (w.w + 1) + '</b><small>' + sd(w.from) + ' to ' + sd(U.add(w.from, 6)) + ', ' + M.PH[w.ph][0] + (w.easy ? ', easier week' : '') + '</small></div></summary><div class="bd">' +
        (w.ps.length ? '' : '<p class="pg-m" style="padding:6px 4px">No practices this week.</p>') + w.ps.map(function (x) { return [x.d, dayRow('open:' + x.i, x.d, x.place.n + (x.moved ? ' (moved)' : ''), headline(x), x.min + ' min')]; }).concat(w.hw.map(function (x) { return [x.d, dayRow('hw:' + w.w, x.d, 'Homework', x.ids.slice(0, 2).map(name).join(', '), x.min + ' min')]; })).concat(w.ex.map(function (e) { return [e.d, '<div class="pg-row pg-ex"><span class="d">' + DW[U.dow(e.d)].slice(0, 3) + '<b>' + (+e.d.slice(8)) + '</b></span><span class="t"><b>' + E(e.x.n) + '</b><small>' + (e.x.time ? hm(e.x.time) : 'Any time') + '</small></span><span class="r">' + e.x.min + ' min</span></div>']; })).sort(function (a, b) { return a[0] < b[0] ? -1 : 1; }).map(function (r) { return r[1]; }).join('') + (w.off ? '<p class="pg-m" style="padding:6px 4px 2px">Day off: ' + DW[U.dow(w.off)] + '</p>' : '') + '</div></details>';
    }).join('');
    return h;
  }
  function dayRow(a, d, t, s, r) { return '<button type="button" class="pg-row" data-pg="' + a + '"><span class="d">' + DW[U.dow(d)].slice(0, 3) + '<b>' + (+d.slice(8)) + '</b></span><span class="t"><b>' + E(t) + '</b><small>' + E(s) + '</small></span><span class="r">' + r + '</span></button>'; }
  function skn(s) { return G.SK[s][1]; }
  function goals(x) { return x.goals.filter(function (s) { return s !== 'play'; }); }
  function headline(x) { var L = goals(x).slice(0, 3).map(function (s, i) { var n = skn(s); return i ? n.charAt(0).toLowerCase() + n.slice(1) : n; }); return L.join(', '); }

  /* ---------- one practice ---------- */
  function practice() {
    if (plan.empty) return season();
    var x = plan.practices[V.i], o = st.over[x.d] || {}, at = 0, h = '';
    h += '<div class="pg-nav">' + icb('nav:-1', 'back', 'Practice before', V.i ? '' : ' disabled') + '<div><h1>' + dd(x.d) + '</h1><p class="pg-m">' + (x.time ? hm(x.time) + ', ' : '') + x.min + ' min, ' + E(x.place.n) + '</p></div>' + icb('nav:1', 'next', 'Next practice', V.i < plan.practices.length - 1 ? '' : ' disabled') + '</div>';
    h += '<div class="pg-two">' + btn('move', ic('pin') + 'We moved', 'go') + btn('who', ic('ppl') + 'Who\u2019s here: ' + x.kids) + '</div>';
    if (x.moved) {
      h += '<section class="pg-card pg-tip"><h3>Changed for today</h3><p class="pg-m">' + (x.place.k !== x.base.k ? 'Rebuilt for ' + E(say2(x.place)) + ' instead of ' + E(say2(x.base)) + '.' : 'Rebuilt for ' + x.min + ' minutes.') + (x.place.k !== 'O' && G.PLACES.some(function (q) { return q.k === x.place.k && q.soft; }) ? ' Use soft balls here.' : '') + '</p>' + laterHTML(x, x.missed) + btn('unmove', 'Undo', 'sm') + '</section>';
    }
    h += '<section class="pg-card"><h3>Week ' + (x.w + 1) + ', ' + M.PH[x.ph][0] + (x.easy ? ' (easier week)' : '') + '</h3><p class="pg-m">' + (x.quiet ? 'Arms are still building up, so there\u2019s no hard throwing outside of catch.' : x.easyArm ? 'Arms get a rest today, so there\u2019s no hard throwing.' : M.PH[x.ph][1] + '.') + '</p>' + cageNote(x) + '<div class="pg-goal">' + goals(x).map(function (s) { return '<span>' + E(skn(s)) + '</span>'; }).join('') + '</div></section>';
    h += '<div class="pg-line">' + x.blocks.map(function (b) { var s = '<time>' + (x.time ? hm(x.time, at) : at + ' min') + '</time>' + block(b, x); at += b.min; return s; }).join('') + '</div>';
    if (x.out.length) h += '<h2>For kids who missed it</h2><section class="pg-card"><h3>' + E(list(x.out.map(kidName))) + '</h3><p class="pg-m">About ' + x.catchUp.min + ' minutes at home on what you worked on, plus the question of the day. No throwing.</p>' + x.catchUp.ids.map(function (id) { return drow(id, 'dr:' + id, ''); }).join('<div style="height:6px"></div>').replace(/^/, '<div style="height:10px"></div>') + '</section>';
    h += feedback(x, o.marks || {});
    return h;
  }
  function say2(p) { var k = kindOf(p.k); return p.n === k.n ? k.w : p.n; }
  function each(m) { var s = Math.max(15, Math.round(m * 4) * 15); return 'about ' + (s < 60 ? s + ' seconds' : s % 60 ? Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2) + ' minutes' : pl(s / 60, 'minute')); }
  function cageNote(x) {
    if (x.place.k !== 'C' || x.place.cages > 1) return '';
    var m = 0; x.blocks.forEach(function (b) { if ((b.k === 'cage' && !b.dr[0].pen) || b.k === 'game') m += b.min; });
    return '<p class="pg-m" style="margin-top:8px">One cage, so no stations. Each kid hits for ' + each(m / x.kids) + ' in all.' + (x.kids > 7 ? ' Splitting into two groups that come at different times would cut the waiting in half.' : '') + '</p>';
  }
  /* how it went: the whole team, or one kid at a time. Only shows who was there */
  function feedback(x, m) {
    var here = st.cfg.players.filter(function (k) { return x.out.indexOf(k.id) < 0; }), kid = here.filter(function (k) { return k.id === V.who; })[0], K = m.kid || {}, T = m.team || {}, mine = kid ? K[kid.id] || {} : T, L = [];
    x.blocks.forEach(function (b) { (b.dr || []).forEach(function (d) { L.push(d); }); });
    var h = '<h2 id="pghow">How did it go?</h2><section class="pg-card"><div class="pg-ch" role="group" aria-label="Who are you marking?">' + chip('fb:', 'Whole team', !kid) + here.map(function (k) { return chip('fb:' + k.id, k.n + (Object.keys(K[k.id] || {}).length ? ' \u2713' : ''), kid && kid.id === k.id); }).join('') + '</div><p class="pg-m" style="margin:12px 0 4px">' + (kid ? '\u201cNeeds more\u201d puts it in ' + E(kid.n) + '\u2019s homework.' : '\u201cNeeds more\u201d brings it back soon. \u201cGot it\u201d moves up a step.') + (x.out.length ? ' ' + E(list(x.out.map(kidName))) + (x.out.length === 1 ? ' wasn\u2019t' : ' weren\u2019t') + ' here.' : '') + '</p>';
    h += L.filter(function (d) { return !(kid && T[d.id] === 0); }).map(function (d) {
      var r = mine[d.id], n = E(name(d.id)), low = here.filter(function (k) { return (K[k.id] || {})[d.id] === -1; }), s = E(skn(d.sk)), nt = '';
      if (r === 0) return '<div class="pg-rate off"><div><b>' + n + '</b><small>' + (kid ? 'Didn\u2019t do it' : 'Didn\u2019t do it. ' + (x.skipped.indexOf(d.sk) >= 0 ? (x.later[d.sk] ? s + ' moves to ' + dd(x.later[d.sk]) : 'No later practice fits it') : s + ' was still covered')) + '</small></div><div class="pg-sg"><button type="button" data-pg="mk:' + d.id + ':0" aria-label="Put back ' + n + '">Put back</button></div></div>';
      if (!kid) nt = x.rate[d.sk] === -1 && r !== 1 ? (x.later[d.sk] ? s + ' is back on ' + dd(x.later[d.sk]) : 'No later practice fits it') : r === 1 ? 'Harder next time' : ''; else if (r === -1) nt = 'Goes in ' + E(kid.n) + '\u2019s homework';
      if (!kid && low.length) nt += (nt ? '. ' : '') + E(list(low.map(function (k) { return k.n; }))) + (low.length === 1 ? ' needs' : ' need') + ' more';
      return '<div class="pg-rate"><div><b>' + n + '</b>' + (nt ? '<small>' + nt + '</small>' : '') + '</div><div class="pg-sg">' + [[1, 'Got it'], [-1, 'Needs more']].map(function (q) { return '<button type="button" data-pg="mk:' + d.id + ':' + q[0] + '" aria-pressed="' + (r === q[0]) + '" aria-label="' + n + ': ' + q[1].toLowerCase() + '">' + q[1] + '</button>'; }).join('') + '<button type="button" class="no" data-pg="mk:' + d.id + ':0" aria-label="' + n + ': didn\u2019t do it">Didn\u2019t do it</button></div></div>';
    }).join('');
    return h + '</section>';
  }
  function kidName(id) { var p = st.cfg.players.filter(function (k) { return k.id === id; })[0]; return p ? p.n : 'Player'; }
  function laterHTML(x, L) { if (!L || !L.length) return '<p class="pg-m" style="margin-top:8px">Everything you planned still fits.</p>'; return '<ul class="pg-ol">' + L.map(function (s) { return '<li>' + E(skn(s)) + (x.later[s] ? ' moves to ' + dd(x.later[s]) : ' doesn\u2019t fit a later practice') + '</li>'; }).join('') + '</ul>'; }
  function block(b, x) {
    var h = '<section class="pg-bl"><header><h3>' + E(b.t) + '</h3><span>' + b.min + ' min</span></header>', soft = G.PLACES.filter(function (q) { return q.k === x.place.k; })[0].soft;
    if (b.k === 'iq') h += '<p style="margin-top:6px;font-size:15px;line-height:1.42">' + E(b.ask[1]) + '</p><details><summary>Show the answer</summary><p>' + E(b.ask[2]) + '</p></details>';
    var one = x.place.k === 'C';
    if (b.k === 'warm') h += '<p class="pg-m">' + (one ? 'Next to the cage. Skip the sprints if there\u2019s no room.' : 'Legs first, arms second, then fast feet.') + '</p><details><summary>What to do</summary><ol class="pg-ol"><li>Jog, skip and shuffle for two minutes.</li><li>Stretch the back of the shoulder, chest, hips and hamstrings.</li><li>Open up your upper back: hands and knees, reach one arm to the sky.</li><li>Balance on one leg, then reach. Both sides.</li><li>Squeeze your shoulder blades together ten times.</li><li>Finish with four short sprints and five jumps. Land softly.' + (one ? ' Only if you have the space.' : '') + '</li></ol><p class="pg-src">The idea comes from a <a href="' + G.SRC.sak[1] + '" target="_blank" rel="noopener">warm-up study</a> of players 9 to 11. This isn\u2019t the exact routine they used.</p></details>';
    if (b.k === 'throw') h += '<p class="pg-m">' + b.far + (soft ? ', soft balls' : '') + '. ' + (b.quiet ? 'Easy and on target. Stop when your arm gets tired.' : 'Start close, move back, then finish close and quick.') + '</p>';
    if (b.k === 'water') h += '<p class="pg-m">Helpers set up what\u2019s next.</p>';
    if (b.k === 'wrap') h += '<p class="pg-m">One good thing you saw a teammate do. Then tell them the homework.</p>';
    if (b.k === 'st') { var g = b.dr.length; h += '<p class="pg-m">' + (g > 1 ? pl(g, 'group') + ' of ' + size(x.kids, g) + '. Switch every ' + b.rot + ' minutes.' : 'Everyone together.') + '</p>'; }
    if (b.k === 'cage') h += b.dr[0].pen ? '<p class="pg-m">One pitcher at a time. There\u2019s time for about ' + Math.max(1, Math.floor(b.min / (b.dr[0].pen * .45))) + '.</p>' : '<p class="pg-m">One hitter at a time, ' + each(b.min / x.kids) + ' each. Only the hitter swings.</p><details><summary>Jobs while you wait</summary><ol class="pg-ol"><li>On deck: helmet on, watching the pitch.</li><li>Umpire: call balls and strikes out loud.</li><li>Scorekeeper: count the hard hits.</li><li>Everyone else: load balls and pick up between hitters.</li></ol></details>';
    if (b.k === 'game' && x.place.k === 'C' && x.place.cages > 1) h += '<p class="pg-m">Split up so each cage has its own game.</p>';
    if (b.dr) h += b.dr.map(function (d, i) { return d.skip ? '<p class="pg-m pg-no">' + E(name(d.id)) + '. Didn\u2019t do it.</p>' : drow(d.id, 'dr:' + d.id + ':' + d.was, (b.k === 'st' ? (d.pen ? '<em>' + d.pen + ' pitches at most.</em> ' : '') + (d.coach ? 'Coach runs it' : 'Kids can run it') : b.dr.length > 1 ? d.min + ' min' : E(skn(d.sk))) , b.k === 'st' && b.dr.length > 1 ? i + 1 : 0); }).join('');
    return h + '</section>';
  }
  function size(n, g) { var a = Math.floor(n / g); return n % g ? a + ' or ' + (a + 1) : a; }
  function drow(id, a, s, no) { return '<button type="button" class="pg-row" data-pg="' + a + '">' + (no ? '<span class="no">' + no + '</span>' : '') + '<span class="t"><b>' + E(name(id)) + '</b>' + (s ? '<small>' + s + '</small>' : '') + '</span></button>'; }

  /* ---------- homework ---------- */
  function homework() {
    if (plan.empty) return season();
    var w = plan.weeks[V.w], kid = st.cfg.players.filter(function (p) { return p.id === V.hwho; })[0], ball = V.hwho === 'ball' || (kid && kid.hoops), L = M.homeworkFor(plan, V.w, V.hwho === 'ball' ? { id: '', hoops: 1 } : kid), hp = st.cfg.players.filter(function (p) { return p.hoops; });
    var h = '<div class="pg-nav">' + icb('wk:-1', 'back', 'Week before', V.w ? '' : ' disabled') + '<div><h1>Week ' + (V.w + 1) + '</h1><p class="pg-m">' + sd(w.from) + ' to ' + sd(U.add(w.from, 6)) + '</p></div>' + icb('wk:1', 'next', 'Next week', V.w < plan.weeks.length - 1 ? '' : ' disabled') + '</div>';
    h += '<label class="pg-f">Whose homework?<select data-ch="hwho">' + o1('', 'The whole team', V.hwho) + o1('ball', 'Kids playing basketball too', V.hwho) + st.cfg.players.map(function (p) { return o1(p.id, p.n, V.hwho); }).join('') + '</select></label>';
    if (ball) h += '<p class="pg-m" style="margin:0 2px 12px">One short day of hands and thinking. No running or jumping, since they get plenty of that.</p>';
    h += L.length ? L.map(function (x) { return '<section class="pg-card"><h3>' + DW[U.dow(x.d)] + ', ' + sd(x.d) + '</h3><p class="pg-m" style="margin-bottom:10px">About ' + x.min + ' minutes. No throwing.</p><div style="display:grid;gap:6px">' + x.ids.map(function (id) { return drow(id, 'dr:' + id, x.why && x.why[id] ? '<em>For ' + E(skn(x.why[id]).toLowerCase()) + '</em>' : ''); }).join('') + '</div></section>'; }).join('') : '<section class="pg-card"><p class="pg-m">No homework this week.</p></section>';
    if (w.off) h += '<p class="pg-m" style="margin:2px 2px 0">' + DW[U.dow(w.off)] + ' is a day off from baseball.</p>';
    h += '<h2>Who\u2019s playing basketball?</h2><section class="pg-card"><p class="pg-m" style="margin-bottom:10px">They get the lighter plan on their own. ' + (hp.length ? E(list(hp.map(function (p) { return p.n; }))) + (hp.length === 1 ? ' is' : ' are') + ' on it now.' : 'Nobody is on it yet.') + '</p><div class="pg-ch">' + st.cfg.players.map(function (p) { return chip('hoop:' + p.id, p.n, p.hoops); }).join('') + '</div></section>';
    h += '<h2>What kids have at home</h2><section class="pg-card"><div class="pg-ch">' + G.HOMEGEAR.map(function (g) { return chip('home:' + g[0], g[1], st.cfg.home.indexOf(g[0]) >= 0); }).join('') + '</div><p class="pg-m" style="margin-top:12px">In the app, each family would set their own.</p></section>';
    return h;
  }

  /* ---------- drills ---------- */
  function drills() {
    return '<div class="pg-g2" style="margin-bottom:8px"><select data-ch="cat" aria-label="Skill">' + o1('', 'All skills', V.cat) + M.CK.map(function (k) { return o1(k, G.CATS[k], V.cat); }).join('') + '</select><select data-ch="pl" aria-label="Place">' + o1('', 'Any place', V.pl) + G.PLACES.map(function (p) { return o1(p.k, p.n, V.pl); }).join('') + '</select></div><input type="search" data-in="q" value="' + E(V.q) + '" placeholder="Search drills" aria-label="Search drills"><div class="pg-li" style="margin-bottom:4px"><span>Only what our equipment can do</span>' + sw('have', V.have, 'Only what our equipment can do') + '</div><div id="pgd">' + drillList() + '</div>';
  }
  function sw(a, on, lab) { return '<button type="button" class="pg-sw" role="switch" data-pg="' + a + '" aria-checked="' + !!on + '" aria-label="' + E(lab) + '"></button>'; }
  function can(d) { var g = st.cfg.gear; return d.need.every(function (n) { return n.split('|').some(function (o) { var a = o.split(':'); return /^(cones|mound|O)$/.test(a[0]) || (+g[a[0]] || 0) >= (+a[1] || 1); }); }); }
  function drillList() {
    var q = V.q.trim().toLowerCase(), L = Object.keys(plan.lib || {}).map(function (k) { return plan.lib[k]; }).filter(function (d) { return (!V.cat || d.c === V.cat) && (!V.pl || d.pl.indexOf(V.pl) >= 0) && (!V.have || can(d)) && (!q || (d.n + ' ' + skn(d.sk)).toLowerCase().indexOf(q) >= 0); });
    return '<p class="pg-m" role="status" style="margin:0 2px 10px">' + pl(L.length, 'practice drill') + '</p><div style="display:grid;gap:6px">' + L.map(function (d) { return drow(d.id, 'dr:' + d.id, E(skn(d.sk)) + ', ' + (d.k[0] > 1 ? d.k[0] + '+ kids' : 'any number') + (d.app ? '' : '. New')); }).join('') + '</div>';
  }

  /* ---------- setup ---------- */
  function placeName(p) { return p.n; }
  function setup() {
    var c = draft, h = '<div class="pg-top">' + icb('setx', 'back', 'Back without saving') + '<div><h1>Set up your plan</h1><p class="pg-m">Change it any time. The plan refits itself.</p></div></div>';
    h += '<h2>Your team</h2><section class="pg-card"><div class="pg-li"><span>Ages</span><div class="pg-ch">' + chip('age:10', '9 to 10', c.age === 10) + chip('age:12', '11 to 12', c.age !== 10) + '</div></div><div class="pg-li"><span>Players</span>' + stepper('np', c.players.length, 4, 14, 'players') + '</div><div class="pg-li"><span>Coaches at a normal practice</span>' + stepper('nc', c.coaches, 1, 6, 'coaches') + '</div></section>';
    h += '<h2>When</h2><section class="pg-card"><label class="pg-f">First practice<input type="date" data-ch="start" value="' + c.start + '"></label><p style="font-size:14px;font-weight:620;margin-bottom:8px">First game</p><div class="pg-ch" style="margin-bottom:12px">' + [['date', 'We have a date'], ['rough', 'Rough idea'], ['tour', 'Pick a tournament'], ['scrim', 'Our own scrimmage'], ['none', 'Not yet']].map(function (k) { return chip('kind:' + k[0], k[1], c.kind === k[0]); }).join('') + '</div>' + kindHTML(c) + '</section>';
    h += '<h2>Practices</h2>' + c.days.map(function (d, i) {
      return '<section class="pg-card pg-day"><div class="pg-g2"><label class="pg-f">Day<select data-ch="d:' + i + '">' + [1, 2, 3, 4, 5, 6, 0].map(function (n) { return o1(n, DW[n], d.d); }).join('') + '</select></label><label class="pg-f">Start<input type="time" data-ch="t:' + i + '" value="' + E(d.time) + '"></label></div><div class="pg-g2"><label class="pg-f">Length<select data-ch="m:' + i + '">' + [30, 45, 60, 75, 90, 105, 120, 150].map(function (n) { return o1(n, n < 60 ? n + ' min' : Math.floor(n / 60) + ' hr' + (n % 60 ? ' ' + n % 60 + ' min' : ''), d.min); }).join('') + '</select></label><label class="pg-f">Place<select data-ch="p:' + i + '">' + c.places.map(function (p) { return o1(p.id, placeName(p), d.place); }).join('') + o1('new', 'Add a place\u2026', '') + '</select></label></div>' + (c.days.length > 1 ? '<button type="button" class="x" data-pg="ddel:' + i + '">Remove this day</button>' : '') + '</section>';
    }).join('') + (c.days.length < 5 ? btn('dadd', 'Add a practice day', 'w') : '');
    h += '<h2>Other weekly practices</h2><p class="pg-m" style="margin:-4px 2px 10px">Things like speed and agility or pitching lessons. They go on the plan, and homework stays off those days.</p>' + c.extra.map(function (x, i) {
      return '<section class="pg-card pg-day"><div class="pg-g2"><label class="pg-f">What<select data-ch="xk:' + i + '">' + Object.keys(EK).map(function (k) { return o1(k, EK[k], x.kind); }).join('') + '</select></label><label class="pg-f">Day<select data-ch="xd:' + i + '">' + [1, 2, 3, 4, 5, 6, 0].map(function (n) { return o1(n, DW[n], x.d); }).join('') + '</select></label></div>' + (x.kind === 'other' ? '<label class="pg-f" style="margin-top:9px">Name<input type="text" data-in="xn:' + i + '" maxlength="40" value="' + E(x.n) + '" placeholder="Like Yoga"></label>' : '') + '<div class="pg-g2" style="margin-top:9px"><label class="pg-f">Start<input type="time" data-ch="xt:' + i + '" value="' + E(x.time) + '"></label><label class="pg-f">Length<select data-ch="xm:' + i + '">' + [30, 45, 60, 75, 90, 120].map(function (n) { return o1(n, n < 60 ? n + ' min' : Math.floor(n / 60) + ' hr' + (n % 60 ? ' ' + n % 60 + ' min' : ''), x.min); }).join('') + '</select></label></div><div class="pg-li" style="margin-top:4px"><span>Kids throw hard there</span>' + sw('xthr:' + i, x.thr, 'Kids throw hard there') + '</div><button type="button" class="x" style="margin-top:0" data-pg="xdel:' + i + '">Remove this</button></section>';
    }).join('') + (c.extra.length < 5 ? btn('xadd', 'Add another practice', 'w') : '');
    h += '<h2>Your places</h2><section class="pg-card">' + c.places.map(function (p, i) { return '<div class="pg-li"><span>' + E(p.n) + '<small class="pg-m" style="display:block;font-weight:500">' + E([p.n === kindOf(p.k).n ? kindOf(p.k).s : kindOf(p.k).n, p.cages ? pl(p.cages, 'cage') : '', p.mound ? 'has a mound' : ''].filter(Boolean).join(', ')) + '</small></span>' + btn('pedit:' + i, 'Change', 'sm') + '</div>'; }).join('') + '<div style="height:8px"></div>' + btn('pedit:new', 'Add a place', 'w') + '</section>';
    h += '<h2>Focus</h2><p class="pg-m" style="margin:-4px 2px 10px">Every plan covers everything. This gives one part more time.</p><div class="pg-pl">' + Object.keys(M.FOCUS).map(function (k) { return '<button type="button" data-pg="focus:' + k + '" aria-pressed="' + (c.focus === k) + '"><b>' + M.FOCUS[k].n + '</b><small>' + M.FOCUS[k].s + '</small></button>'; }).join('') + '</div>';
    h += '<h2>Equipment</h2><p class="pg-m" style="margin:-4px 2px 10px">Pick the closest one, then fix the list. Everyone is expected to have balls, gloves, bats, helmets and cones.</p><div class="pg-pl" style="margin-bottom:10px">' + Object.keys(G.PRESETS).map(function (k) { return '<button type="button" data-pg="preset:' + k + '" aria-pressed="' + (c.preset === k) + '"><b>' + G.PRESETS[k].n + '</b><small>' + G.PRESETS[k].s + '</small></button>'; }).join('') + '</div>' + G.GEAR.map(function (g) {
      return '<details class="pg-wk"><summary><div><b>' + E(g.g) + '</b><small>' + E(g.L.filter(function (x) { return c.gear[x[0]]; }).length + ' of ' + g.L.length) + '</small></div></summary><div class="bd" style="padding:0 14px 8px;gap:0">' + g.L.map(function (x) { return '<div class="pg-li"><span>' + E(x[1]) + '</span>' + (x[2] ? stepper('gq.' + x[0], +c.gear[x[0]] || 0, 0, 8, x[1].toLowerCase()) : sw('gear:' + x[0], c.gear[x[0]], x[1])) + '</div>'; }).join('') + '</div></details>';
    }).join('');
    return h + '<div class="pg-stick">' + btn('build', 'Build my plan', 'go') + '</div>';
  }
  function kindOf(k) { return G.PLACES.filter(function (p) { return p.k === k; })[0]; }
  function kindHTML(c) {
    if (c.kind === 'none') return '<p class="pg-m">You\u2019ll get 4-week blocks that keep going deeper. Add a game later and the last few weeks turn into game prep.</p><label class="pg-f" style="margin:12px 0 0">Plan ahead<select data-ch="weeks">' + [4, 8, 12, 16, 20].map(function (n) { return o1(n, n + ' weeks', c.weeks); }).join('') + '</select></label>';
    if (c.kind === 'rough') { var L = [], m = +c.start.slice(5, 7), y = +c.start.slice(0, 4); for (var i = 1; i < 8; i++) { var mm = (m - 1 + i) % 12, yy = y + (m - 1 + i >= 12 ? 1 : 0); ['05', '15', '25'].forEach(function (d, j) { L.push([yy + '-' + ('0' + (mm + 1)).slice(-2) + '-' + d, ['Early ', 'Middle of ', 'Late '][j] + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][mm]]); }); } if (!L.some(function (r) { return r[0] === c.first; })) c.first = (L.filter(function (r) { return U.diff(c.start, r[0]) >= 84; })[0] || L[L.length - 1])[0]; return '<label class="pg-f" style="margin:0">About when?<select data-ch="first">' + L.map(function (r) { return o1(r[0], r[1], c.first); }).join('') + '</select></label>'; }
    if (c.kind === 'tour') {
      if (!window.FD) { if (!kindHTML.busy) { kindHTML.busy = 1; var s = document.createElement('script'); s.src = (opt.root || '../') + 'assets/find-data.js'; s.onload = s.onerror = function () { kindHTML.busy = 0; if (!window.FD) window.FD = { t: [] }; if (V.setup) draw(); }; document.head.appendChild(s); } return '<p class="pg-m">Loading tournaments\u2026</p>'; }
      var T = FD.t.filter(function (r) { return r[4].indexOf(c.age === 10 ? 10 : 12) >= 0 && U.diff(c.start, r[2]) >= 21 && U.diff(c.start, r[2]) < 280; }).sort(function (a, b) { return a[2] < b[2] ? -1 : 1; });
      if (!T.length) return '<p class="pg-m">No tournaments on our list after that start date. Try a date instead.</p>';
      if (!T.some(function (r) { return r[2] === c.first; })) c.first = (T.filter(function (r) { return U.diff(c.start, r[2]) >= 84; })[0] || T[0])[2];
      var seen = 0; return '<label class="pg-f" style="margin:0">Michigan tournaments for ' + (c.age === 10 ? '10U' : '12U') + '<select data-ch="tour">' + T.map(function (r) { var on = !seen && (c.tn ? r[0] === c.tn && r[2] === c.first : r[2] === c.first); if (on) seen = 1; return '<option value="' + E(r[2] + '|' + r[0]) + '"' + (on ? ' selected' : '') + '>' + E(sd(r[2]) + ': ' + r[0] + ', ' + r[1]) + '</option>'; }).join('') + '</select></label><p class="pg-m" style="margin-top:8px">From Find near you. Check with the organizer before you sign up.</p>';
    }
    return '<label class="pg-f" style="margin:0">' + (c.kind === 'scrim' ? 'Scrimmage day' : 'Date') + '<input type="date" data-ch="first" value="' + E(c.first) + '" min="' + c.start + '"></label>';
  }

  /* ---------- sheets ---------- */
  function sheet() {
    var s = V.sheet, h = '', t = ''; if (!s) return '';
    if (s.k === 'dr') {
      var d = plan.lib[s.id] || (plan.app || {})[s.id]; if (!d) return ''; var full = plan.lib[s.id], x = s.was && plan.practices[V.i], cur = null; if (x) x.blocks.forEach(function (b) { (b.dr || []).forEach(function (e) { if (e.was === s.was) cur = e; }); });
      t = d.n;
      if (full) h += '<p class="pg-m">' + E(skn(full.sk)) + '. ' + (full.k[0] > 1 ? full.k[0] + ' kids or more. ' : '') + (full.co ? (full.co > 1 ? full.co + ' coaches' : 'One coach') : 'Kids can run it') + '.</p>';
      if (cur && cur.pen) h += '<p style="margin-top:10px;font-weight:650;color:var(--ta)">Stop at ' + cur.pen + ' pitches. Only fastballs and changeups.</p>';
      if (d.set || d.why) h += '<h3>' + (full && !full.app ? 'Set it up' : 'Why it helps') + '</h3><p style="font-size:15px;line-height:1.48">' + E(d.set || d.why) + '</p>';
      if (cur && cur.sub.length) h += '<p class="pg-m" style="margin-top:6px">' + E(cur.sub.join(' ')) + '</p>';
      h += '<h3>How to do it</h3><ol class="pg-ol">' + (d.steps || []).map(function (e) { return '<li>' + E(e) + '</li>'; }).join('') + '</ol>';
      if ((d.cues || []).length) h += '<h3>Say this</h3><div class="pg-cue">' + d.cues.map(function (e) { return '<span>' + E(e) + '</span>'; }).join('') + '</div>';
      if (d.game) h += '<h3>Keep score</h3><p style="font-size:15px;line-height:1.48">' + E(d.game) + '</p>';
      if (d.v) h += '<div style="margin-top:16px"><a class="pg-b w" href="' + E(d.v) + '" target="_blank" rel="noopener">Watch the video</a></div>';
      if (cur && cur.alts.length) h += '<h3>Swap it for</h3><div style="display:grid;gap:6px">' + cur.alts.map(function (id) { return drow(id, 'swap:' + s.was + ':' + id, E(skn(plan.lib[id].sk))); }).join('') + '</div>';
      if (cur && cur.id !== cur.was) h += '<div style="margin-top:10px">' + btn('swap:' + s.was + ':', 'Put back ' + E(name(cur.was)), 'w') + '</div>';
      if (d.src && G.SRC[d.src]) h += '<p class="pg-src">Written for this app. Idea from <a href="' + G.SRC[d.src][1] + '" target="_blank" rel="noopener">' + E(G.SRC[d.src][0]) + '</a>.</p>';
    }
    if (s.k === 'move') {
      t = 'Where are you now?'; var p = plan.practices[V.i], here = s.place || p.place.id, hm2 = s.min || p.min, full2 = st.cfg.days.filter(function (q) { return q.d === U.dow(p.d); })[0], mx = full2 ? full2.min : p.min;
      h += '<div class="pg-pl">' + st.cfg.places.map(function (q) { return pbtn(q.id, q.n, q.id === p.base.id ? 'Where you planned to be' : 'Saved place', here); }).join('') + G.PLACES.filter(function (q) { return !st.cfg.places.some(function (r) { return r.k === q.k; }); }).map(function (q) { return pbtn('kind:' + q.k, q.n, q.s, here); }).join('') + '</div><h3>How much time do you have?</h3><div class="pg-ch">' + [mx].concat([90, 75, 60, 45, 30].filter(function (n) { return n < mx; })).map(function (n) { return chip('mvm:' + n, n === mx ? 'All ' + n + ' min' : n + ' min', hm2 === n); }).join('') + '</div><div style="margin-top:18px">' + btn('mvgo', 'Fix my practice', 'go w') + '</div><p class="pg-m" style="margin-top:10px">Same goals, new drills. Anything that can\u2019t be done there moves to a later practice.</p>';
    }
    if (s.k === 'moved') {
      t = 'Practice is ready'; var y = plan.practices[V.i];
      h += '<p style="font-size:15px;line-height:1.48">' + y.min + ' minutes ' + (y.place.k === 'V' ? 'on ' : 'at ') + E(say2(y.place)) + '.</p>' + laterHTML(y, y.missed) + '<h3>Tell families</h3><p class="pg-in" style="padding:13px 14px;font-size:15px;line-height:1.45">' + E(DW[U.dow(y.d)] + '\u2019s practice' + (y.time ? ' at ' + hm(y.time) : '') + (y.place.id !== y.base.id ? ' is now ' : ' is still ') + (y.place.k === 'V' ? '' : 'at ') + say2(y.place) + ', for ' + y.min + ' minutes.') + '</p><p class="pg-m" style="margin-top:8px">In the app, you\u2019d choose whether to send this. Nothing goes out from this page.</p><div style="margin-top:16px">' + btn('close', 'Done', 'go w') + '</div>';
    }
    if (s.k === 'who') {
      t = 'Who\u2019s here?'; var z = plan.practices[V.i];
      h += '<p class="pg-m">Tap anyone who can\u2019t make it. Groups and stations change to fit.</p><div class="pg-ch" style="margin:12px 0 6px">' + st.cfg.players.map(function (k) { var o = z.out.indexOf(k.id) >= 0; return chip('out:' + k.id, k.n, !o, o ? 'off' : ''); }).join('') + '</div><div class="pg-li" style="margin-top:8px"><span>Coaches today</span>' + stepper('co', z.coaches, 1, 6, 'coaches') + '</div><p class="pg-m" style="margin-top:6px">' + pl(z.kids, 'kid') + ' coming. In the app, \u201cCan\u2019t make it\u201d answers would fill this in.</p><div style="margin-top:16px">' + btn('close', 'Done', 'go w') + '</div>';
    }
    if (s.k === 'place') {
      t = s.i === 'new' ? 'Add a place' : 'Change this place'; var a = s.p;
      h += '<h3 style="margin-top:0">What\u2019s it like?</h3><div class="pg-pl">' + G.PLACES.map(function (q) { return '<button type="button" data-pg="pk:' + q.k + '" aria-pressed="' + (a.k === q.k) + '"><b>' + q.n + '</b><small>' + q.s + '</small></button>'; }).join('') + '</div><label class="pg-f" style="margin:16px 0 4px">Name<input type="text" data-in="pn" maxlength="40" value="' + E(a.n) + '" placeholder="Like School gym"></label>' + (/[CHOL]/.test(a.k) ? '<div class="pg-li"><span>How many cages?</span>' + stepper('pc', +a.cages || 0, a.k === 'C' ? 1 : 0, 8, 'cages') + '</div><div class="pg-li"><span>Has a mound</span>' + sw('pm', a.mound, 'Has a mound') + '</div>' : '') + '<div style="margin-top:16px">' + btn('psave', 'Save place', 'go w') + '</div>' + (s.i !== 'new' && draft.places.length > 1 && !draft.days.some(function (q) { return q.place === a.id; }) ? '<div style="margin-top:8px">' + btn('prem', 'Remove this place', 'w') + '</div>' : '');
    }
    return '<div class="pg-scrim' + (s.still ? ' still' : '') + '" data-pg="scrim"><div class="pg-sheet" role="dialog" aria-modal="true" aria-label="' + E(t) + '" tabindex="-1"><div class="pg-hd"><h2>' + E(t) + '</h2>' + icb('close', 'x', 'Close') + '</div>' + h + '</div></div>';
  }
  function pbtn(id, n, s, cur) { return '<button type="button" data-pg="mvp:' + id + '" aria-pressed="' + (cur === id) + '"><b>' + E(n) + '</b><small>' + E(s) + '</small></button>'; }

  /* ---------- draw ---------- */
  var TABS = { season: ['Season', season], practice: ['Practice', practice], homework: ['Homework', homework], drills: ['Drills', drills] };
  function draw(focusSel) {
    var sh = box.querySelector('.pg-sheet'), sc = sh ? sh.scrollTop : 0, op = {}; box.querySelectorAll('details.pg-wk').forEach(function (d, i) { op[i] = d.open; }); var key = V.setup ? 'setup' : V.tab, same = draw.key === key; draw.key = key;
    if (V.setup) box.innerHTML = setup();
    else {
      var f = M.FOCUS[st.cfg.focus] || M.FOCUS.balanced;
      box.innerHTML = '<div class="pg-top"><div><h1>Training program</h1><p class="pg-m">' + f.n + ' plan, ages ' + (st.cfg.age === 10 ? '9 to 10' : '11 to 12') + '</p></div>' + icb('setup', 'set', 'Change the setup') + '</div><div class="pg-tabs" role="tablist">' + Object.keys(TABS).map(function (k) { return '<button type="button" role="tab" data-pg="tab:' + k + '" aria-selected="' + (V.tab === k) + '">' + TABS[k][0] + '</button>'; }).join('') + '</div><main>' + TABS[V.tab][1]() + '</main>';
    }
    if (same) box.querySelectorAll('details.pg-wk').forEach(function (d, i) { if (op[i] != null) d.open = op[i]; });
    if (V.sheet) { V.sheet.still = !!sh; box.insertAdjacentHTML('beforeend', sheet()); var n = box.querySelector('.pg-sheet'); if (n) { n.scrollTop = sh ? sc : 0; if (!sh) n.focus({ preventScroll: true }); } }
    document.documentElement.style.overflow = V.sheet ? 'hidden' : '';
    var fe = focusSel && box.querySelector(focusSel); if (fe && !fe.disabled) fe.focus({ preventScroll: true });
  }
  function openS(s, from) { back = from ? '[data-pg="' + from + '"]' : null; V.sheet = s; draw(); }
  function closeS() { V.sheet = null; draw(back); back = null; }
  function go(tab) { V.tab = tab; V.sheet = null; draw(); window.scrollTo(0, 0); }
  function bump(v, by, lo, hi) { return Math.max(lo, Math.min(hi, v + by)); }

  function click(e) {
    var b = e.target.closest('[data-pg]'); if (!b || !box.contains(b)) return; var raw = b.dataset.pg, a = raw.split(':'), k = a[0], me = '[data-pg="' + raw + '"]', x = plan.practices[V.i], c;
    if (k === 'scrim') { if (e.target === b) closeS(); return; }
    if (k === 'close') return closeS();
    if (k === 'tab') return go(a[1]);
    if (k === 'open') { V.i = +a[1]; V.who = ''; return go('practice'); }
    if (k === 'hw') { V.w = +a[1]; return go('homework'); }
    if (k === 'nav') { V.i = bump(V.i, +a[1], 0, plan.practices.length - 1); V.who = ''; return draw(me); }
    if (k === 'wk') { V.w = bump(V.w, +a[1], 0, plan.weeks.length - 1); return draw(me); }
    if (k === 'fb') { V.who = a[1]; return draw(me); }
    if (k === 'hoop') { c = st.cfg.players.filter(function (p) { return p.id === a[1]; })[0]; c.hoops = !c.hoops; save(); return draw(me); }
    if (k === 'home') { c = st.cfg.home; var j = c.indexOf(a[1]); if (j < 0) c.push(a[1]); else c.splice(j, 1); save(); calc(); return draw(me); }
    if (k === 'have') { V.have = !V.have; return draw(me); }
    if (k === 'dr') return openS({ k: 'dr', id: a[1], was: a[2] || '' }, raw);
    if (k === 'swap') { var o = ov(x.d); o.swap = o.swap || {}; if (a[2]) o.swap[a[1]] = a[2]; else delete o.swap[a[1]]; save(); calc(); V.sheet = null; draw(); say(a[2] ? 'Swapped in ' + name(a[2]) : 'Put back ' + name(a[1])); return; }
    if (k === 'rate') { var r = ov(x.d); r.rate = r.rate || {}; if (r.rate[a[1]] === +a[2]) delete r.rate[a[1]]; else r.rate[a[1]] = +a[2]; save(); calc(); return draw(me); }
    if (k === 'mk') {
      var mk = ov(x.d), v9 = +a[2], w9 = V.who && x.out.indexOf(V.who) < 0 ? V.who : '', box9; mk.marks = mk.marks || {}; mk.marks.team = mk.marks.team || {}; mk.marks.kid = mk.marks.kid || {};
      box9 = w9 ? (mk.marks.kid[w9] = mk.marks.kid[w9] || {}) : mk.marks.team; if (box9[a[1]] === v9) delete box9[a[1]]; else box9[a[1]] = v9;
      if (w9 && !Object.keys(box9).length) delete mk.marks.kid[w9]; save(); calc(); return draw(me);
    }
    if (k === 'move') return openS({ k: 'move' }, raw);
    if (k === 'mvp') { V.sheet.place = a.slice(1).join(':'); return draw(me); }
    if (k === 'mvm') { V.sheet.min = +a[1]; return draw(me); }
    if (k === 'mvgo') { var m = ov(x.d), pp = V.sheet.place || x.place.id, day = st.cfg.days.filter(function (q) { return q.d === U.dow(x.d); })[0]; if (pp === x.base.id) delete m.place; else m.place = pp; if (!V.sheet.min || V.sheet.min === day.min) { if (V.sheet.min) delete m.min; } else m.min = V.sheet.min; save(); calc(); if (!plan.practices[V.i].moved) { V.sheet = null; draw(); return say('Back to the original plan'); } V.sheet = { k: 'moved' }; return draw(); }
    if (k === 'unmove') { c = ov(x.d); delete c.place; delete c.min; done(); return say('Back to the original plan'); }
    if (k === 'who') return openS({ k: 'who' }, raw);
    if (k === 'out') { c = ov(x.d); c.out = c.out || []; var i = c.out.indexOf(a[1]); if (i < 0) { if (x.kids <= 1) return; c.out.push(a[1]); } else c.out.splice(i, 1); save(); calc(); return draw(me); }
    if (k === 'co') { ov(x.d).coaches = bump(x.coaches, +a[1], 1, 6); save(); calc(); return draw(me); }
    /* setup */
    if (k === 'setup') { draft = clone(st.cfg); V.setup = true; draw(); return window.scrollTo(0, 0); }
    if (k === 'setx') { V.setup = false; draft = null; draw(); return window.scrollTo(0, 0); }
    c = draft; if (!c) return;
    if (k === 'age') { c.age = +a[1]; return draw(me); }
    if (k === 'np') { var old = c.players, n = bump(old.length, +a[1], 4, 14); c.players = kids(n).map(function (p, q) { return old[q] || p; }); return draw(me); }
    if (k === 'nc') { c.coaches = bump(c.coaches, +a[1], 1, 6); return draw(me); }
    if (k === 'kind') { c.kind = a[1]; return draw(me); }
    if (k === 'dadd') { var used = c.days.map(function (d) { return d.d; }), nd = [4, 6, 0, 2, 1, 3, 5].filter(function (d) { return used.indexOf(d) < 0; })[0]; c.days.push({ d: nd, min: 90, time: '18:00', place: c.places[0].id }); return draw(me); }
    if (k === 'ddel') { c.days.splice(+a[1], 1); return draw(); }
    if (k === 'xadd') { var ud = c.days.concat(c.extra).map(function (d) { return d.d; }); c.extra.push({ id: 'ex' + Date.now().toString(36), kind: c.extra.length ? 'pitch' : 'speed', n: c.extra.length ? EK.pitch : EK.speed, d: [5, 3, 1, 4, 6, 2, 0].filter(function (d) { return ud.indexOf(d) < 0; })[0] || 5, min: 60, time: '18:00', thr: c.extra.length ? 1 : 0 }); return draw(me); }
    if (k === 'xdel') { c.extra.splice(+a[1], 1); return draw(); }
    if (k === 'xthr') { c.extra[+a[1]].thr = c.extra[+a[1]].thr ? 0 : 1; return draw(me); }
    if (k === 'focus') { c.focus = a[1]; return draw(me); }
    if (k === 'preset') { c.preset = a[1]; c.gear = clone(G.PRESETS[a[1]].q); return draw(me); }
    if (k === 'gear') { c.gear[a[1]] = c.gear[a[1]] ? 0 : 1; c.preset = ''; return draw(me); }
    if (k.slice(0, 3) === 'gq.') { var g = k.slice(3); c.gear[g] = bump(+c.gear[g] || 0, +a[1], 0, 8); c.preset = ''; return draw(me); }
    if (k === 'pedit') return openS({ k: 'place', i: a[1], p: a[1] === 'new' ? { id: 'pl' + Date.now().toString(36), n: '', k: 'G', cages: 0, mound: 0 } : clone(c.places[+a[1]]) }, raw);
    if (k === 'pk') { var q = V.sheet.p, was = kindOf(q.k); if (!q.n || q.n === was.n) q.n = kindOf(a[1]).n; q.k = a[1]; q.mound = kindOf(a[1]).mound; q.cages = a[1] === 'C' ? 1 : 0; return draw(me); }
    if (k === 'pc') { V.sheet.p.cages = bump(+V.sheet.p.cages || 0, +a[1], V.sheet.p.k === 'C' ? 1 : 0, 8); return draw(me); }
    if (k === 'pm') { V.sheet.p.mound = V.sheet.p.mound ? 0 : 1; return draw(me); }
    if (k === 'psave') { var s = V.sheet, np = s.p; np.n = np.n.trim() || kindOf(np.k).n; if (s.i === 'new') { c.places.push(np); if (s.day != null) c.days[s.day].place = np.id; } else c.places[+s.i] = np; return closeS(); }
    if (k === 'prem') { c.places.splice(+V.sheet.i, 1); back = null; return closeS(); }
    if (k === 'build') {
      var L = c.days.map(function (d) { return d.d; }); if (L.some(function (d, z) { return L.indexOf(d) !== z; })) return say('Two practices are on the same day. Change one of them.');
      if (!c.start) return say('Pick your first practice date.');
      if (c.kind === 'none') c.first = ''; else if (!c.first) return say('Pick a first game, or choose \u201cNot yet\u201d.'); else if (c.first <= c.start) return say('Your first game has to come after your first practice.');
      c.extra.forEach(function (x) { x.n = (x.n || '').trim() || 'Other practice'; });
      delete c.sample; st.cfg = c; draft = null; V.setup = false; V.i = -1; V.w = 0; save(); calc(); go('season'); say(plan.empty ? 'No practices fit those dates' : 'Your plan is ready');
    }
  }
  function change(e) {
    var k = e.target.dataset.ch; if (!k) return; var v = e.target.value, a = k.split(':'), me = '[data-ch="' + k + '"]';
    if (k === 'cat' || k === 'pl') { V[k] = v; return draw(me); }
    if (k === 'hwho') { V.hwho = v; return draw(me); }
    var c = draft; if (!c) return;
    if (k === 'start') { if (v) c.start = v; return draw(me); }
    if (k === 'first') { c.first = v; return; }
    if (k === 'tour') { var i = v.indexOf('|'); c.first = v.slice(0, i); c.tn = v.slice(i + 1); return; }
    if (k === 'weeks') { c.weeks = +v; return; }
    if (a[0].charAt(0) === 'x') { var x = c.extra[+a[1]]; if (!x) return; if (a[0] === 'xd') x.d = +v; if (a[0] === 'xt') x.time = v; if (a[0] === 'xm') x.min = +v; if (a[0] === 'xk') { x.kind = v; x.n = v === 'other' ? '' : EK[v]; x.thr = v === 'pitch' ? 1 : 0; draw(me); } return; }
    var d = c.days[+a[1]]; if (!d) return;
    if (a[0] === 'd') d.d = +v; if (a[0] === 't') d.time = v; if (a[0] === 'm') d.min = +v;
    if (a[0] === 'p') { if (v === 'new') { openS({ k: 'place', i: 'new', day: +a[1], p: { id: 'pl' + Date.now().toString(36), n: '', k: 'G', cages: 0, mound: 0 } }); } else d.place = v; }
  }
  function input(e) { var k = e.target.dataset.in; if (k === 'q') { V.q = e.target.value; document.getElementById('pgd').innerHTML = drillList(); } if (k === 'pn') V.sheet.p.n = e.target.value; if (/^xn:/.test(k || '')) draft.extra[+k.slice(3)].n = e.target.value; }
  function key(e) {
    if (!V.sheet) return; if (e.key === 'Escape') { e.preventDefault(); return closeS(); }
    if (e.key === 'Tab') { var s = box.querySelector('.pg-sheet'), L = [].filter.call(s.querySelectorAll('button,a,input,select'), function (n) { return !n.disabled; }), f = L[0], l = L[L.length - 1]; if (e.shiftKey && (document.activeElement === f || document.activeElement === s)) { e.preventDefault(); l.focus(); } else if (!e.shiftKey && document.activeElement === l) { e.preventDefault(); f.focus(); } }
  }
  function mount(el, o) { box = el; opt = o || {}; load(); calc(); box.addEventListener('click', click); box.addEventListener('change', change); box.addEventListener('input', input); document.addEventListener('keydown', key); draw(); }
  window.PGUI = { mount: mount, plan: function () { return plan; }, state: function () { return st; } };
  var here = document.getElementById('program'); if (here) mount(here);
})();
