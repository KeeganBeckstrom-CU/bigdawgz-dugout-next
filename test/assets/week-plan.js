/* Plan the week (Dec 31, 2026): homework that builds into practice.
   The coach picks up to three things the next practice is about; the nights before it fill in with at-home drills that build
   those skills (PGD.HW in program-drills.js says which home drills go with which skill). One send covers the whole week.
     coach   full-screen planner (zWeekPlan.open) and the practice page (who did the work, what to run)
     player  "tonight" inside the Home screen's homework box   (zWeekPlan.player, called by app-screens.js)
     parent  the week at a glance on My Player
   Saved in the coach's calendar, which already travels with the team save:
     S.cal.plans = { mondayISO: { sk: [skill], mn: 10|15|20, tgt: dateISO, n: { dateISO: [{ id, k, v }] }, pr: { skill: [practiceDrillId] }, off: [playerId], sent: dateISO } }
   Homework it sends is ordinary homework (player.hw) with a few extra fields the rest of the app ignores:
     pw: practice date, pn / pt: its name and time, sk: skill, sc: color slot, pd: the practice drills it leads to
   Uses coach-cal.js (zCalApi) for who may edit and for saving. */
(function () {
  if (typeof homeHTML !== 'function' || typeof S === 'undefined' || !window.PGD || !window.zCalApi) return;
  var G = window.PGD, A = window.zCalApi, SLOT = ['#4FD68C', '#FF9A57', '#FF86BD'], REST = '#5FE0C6', MAX = 3;
  var IC = {
    back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', x: 'M6 6l12 12M18 6L6 18', plus: 'M12 5v14M5 12h14', swap: 'M7 4L3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7', play: 'M8 5l11 7-11 7z', check: 'M5 12.5l4.500 4.500L19 7.500', bag: 'M6 8h12l1 12H5zM9 8V6a3 3 0 0 1 6 0v2',
    hit: 'M5 19l3-3M7 17L18 4.500a2 2 0 0 1 3 2.700L8.500 18.500M3.500 17.500l3 3', field: 'M3 6c3 0 4 11 6 11s2-6 4-6 2 6 3 6M19 14a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z', pitch: 'M6 3h12v18H6zM6 9h12M6 15h12M10 3v18M14 3v18', run: 'M5 6l6 6-6 6M13 6l6 6-6 6',
    team: 'M4 19L12 11l8-7M12 11a2 2 0 1 0 .1 0M20 4h-5M20 4v5', iq: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.500c1 1 1 1.500 1 2.500h6c0-1 0-1.500 1-2.500A6 6 0 0 0 12 3z', ball: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM6 5.500c3 3.500 3 9.500 0 13M18 5.500c-3 3.500-3 9.500 0 13', film: 'M4 5h16v14H4zM10 9l5 3-5 3z'
  };
  var V = { m: '', day: '', sh: '', at: -1, k: '', pi: 0, q: '', page: 'plan', open: '', vid: '' }, last = null;

  /* ---------- small helpers ---------- */
  function safe(f, d) { try { return f(); } catch (e) { return d; } }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var add = A.add, mon = A.mon;
  function D0(s) { return new Date(s + 'T12:00:00'); }
  function wd(s, l) { return D0(s).toLocaleDateString('en-US', { weekday: l || 'short' }); }
  function md(s) { return D0(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); }
  function pl(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function list(L) { return L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1]; }
  function svg(k, s) { return '<svg viewBox="0 0 24 24" aria-hidden="true"' + (s ? ' style="width:' + s + 'px;height:' + s + 'px"' : '') + '><path d="' + IC[k] + '"/></svg>'; }
  function tile(c, k) { return '<span class="wp-t" style="background:' + c + '">' + svg(k) + '</span>'; }
  function team() { return (S.players || []).filter(function (p) { return !p.tmp; }); }
  var SHORT = { leads: 'Leads', turns: 'First base and turns', dirt: 'Balls in the dirt', trick: 'First-and-third plays', hard: 'Backhands and slow rollers' };
  function skN(k) { return SHORT[k] || (G.SK[k] || [])[1] || 'Extra'; }
  function dr(id) { return DR[id] || null; }
  function mins(L) { return L.reduce(function (a, x) { return a + ((dr(x.id) || {}).t || 0); }, 0); }
  function prac(id) { return G.D.filter(function (d) { return d.id === id; })[0] || null; }
  function look(P, k, id) { var i = P.sk.indexOf(k), c = (G.SK[k] || [])[0], x = dr(id) || {}; return { c: i >= 0 ? SLOT[i] : REST, i: c || (x.film ? 'film' : x.c === 'iq' ? 'iq' : 'ball') }; }
  function gear(x) { return !x.eq || /^none$/i.test(x.eq) ? (x.film ? 'Film Room video' : x.gk ? 'App game' : 'Nothing needed') : x.eq; }
  function evs(d) { return A.events()[d] || []; }

  /* ---------- the plan ---------- */
  function plans() { var c = A.C(); return c.plans || (c.plans = {}); }
  function peek(m) { return ((S.cal || {}).plans || {})[m] || null; }
  function targets(m) { var out = []; for (var i = 0; i < 7; i++) evs(add(m, i)).forEach(function (e) { if (!/speed|agility|class/i.test(e.t)) out.push(e); }); return out; }
  function bestTarget(m) { var L = targets(m), P = L.filter(function (e) { return /baseball practice|team practice|^practice/i.test(e.t); }), g = P.length ? P : L; return g.length ? g[g.length - 1].d : add(m, 5); }
  function tgtEv(P) { var L = evs(P.tgt).filter(function (e) { return !/speed|agility|class/i.test(e.t); }); return L.filter(function (e) { return /practice/i.test(e.t); })[0] || L[0] || null; }
  function tgtName(P) { var e = tgtEv(P); return !e || /baseball practice/i.test(e.t) ? wd(P.tgt, 'long') + '’s practice' : wd(P.tgt, 'long') + '’s ' + (/^(batting practice|game|tournament)/i.test(e.t) ? e.t.charAt(0).toLowerCase() + e.t.slice(1) : e.t); }
  function nightsOf(P, m) { var t = today(), a = P.tgt >= add(m, 3) ? m : add(P.tgt, -5), o = []; if (a < add(P.tgt, -6)) a = add(P.tgt, -6); if (a < t) a = t; for (var d = a; d < P.tgt; d = add(d, 1)) o.push(d); return o; }
  /* the drills for a skill, the ones not used lately first */
  function homeFor(k, m) {
    var use = {}, ps = (S.cal || {}).plans || {};
    Object.keys(ps).forEach(function (w) { if (w < m && w >= add(m, -42)) Object.keys(ps[w].n || {}).forEach(function (d) { ps[w].n[d].forEach(function (x) { if (!use[x.id] || use[x.id] < d) use[x.id] = d; }); }); });
    return (G.HW[k] || []).filter(dr).map(function (id, i) { return [use[id] || '', i, id]; }).sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]; }).map(function (x) { return x[2]; });
  }
  function fill(P, m) {
    var N = nightsOf(P, m), at = {}, H = {}, iq = G.IQHW.filter(dr), wk = Math.round((D0(m) - D0('2026-01-05')) / 6048e5), turn = 0; P.n = {};
    P.sk.forEach(function (k) { H[k] = homeFor(k, m); });
    N.forEach(function (d, n) {
      var L = P.n[d] = [], seen = {}; if (!P.sk.length) return;
      if (n === N.length - 1 && N.length > 2) {   /* the night before: easy on the body, two thinking drills */
        var left0 = Math.min(P.mn, 10); for (var z = 0; z < iq.length && L.length < 2; z++) { var q = iq[(wk * 2 + z) % iq.length]; if (dr(q).t <= left0) { L.push({ id: q, k: '' }); left0 -= dr(q).t; } } return;
      }
      var busy = evs(d).length, left = busy ? Math.min(5, P.mn) : P.mn;   /* already at the field that night: one short drill */
      for (var r = 0; r < P.sk.length * 3 && !(busy && L.length); r++) {
        var k = P.sk[(turn + r) % P.sk.length], h = H[k], j = -1;
        for (var i = 0; i < h.length; i++) { var c = h[((at[k] || 0) + i) % h.length]; if (!seen[c] && dr(c).t <= left) { j = ((at[k] || 0) + i) % h.length; break; } }
        if (j < 0) continue; seen[h[j]] = 1; left -= dr(h[j]).t; at[k] = j + 1; L.push({ id: h[j], k: k });
      }
      turn++;
    });
  }
  function pracFor(k) { return G.D.filter(function (d) { return d.sk === k; }); }
  function setPrac(P) { P.pr = P.pr || {}; P.sk.forEach(function (k) { if (!P.pr[k]) P.pr[k] = pracFor(k).slice().sort(function (a, b) { return a.st - b.st || b.pl.length - a.pl.length; }).slice(0, 2).map(function (d) { return d.id; }); }); Object.keys(P.pr).forEach(function (k) { if (P.sk.indexOf(k) < 0) delete P.pr[k]; }); }
  function blank(m) { var ps = (S.cal || {}).plans || {}, w = Object.keys(ps).filter(function (x) { return x < m; }).sort().pop(); return { sk: [], mn: (w && ps[w].mn) || 15, tgt: bestTarget(m), n: {}, pr: {}, off: [], sent: '' }; }
  /* reading never saves anything; the first change does */
  function cur() { return peek(V.m) || (last && last.m === V.m ? last.P : (last = { m: V.m, P: blank(V.m) }).P); }
  function change(f) { if (!A.canEdit()) return; var P = cur(); if (P.sent) return; f(P); setPrac(P); plans()[V.m] = P; A.commit(); }
  /* a practice moved or was taken off the schedule before the week was sent: aim at the new one */
  function retarget() { var P = peek(V.m); if (!P || P.sent || evs(P.tgt).length || !targets(V.m).length) return; change(function (P) { P.tgt = bestTarget(V.m); fill(P, V.m); }); }

  function mine(p, P) { return (p.hw || []).filter(function (h) { return h.pw === P.tgt; }); }
  function results(P) {
    var t = today(), by = {}, up = 0, got = 0, R = team().filter(function (p) { return mine(p, P).length; });
    P.sk.forEach(function (k) { by[k] = { yes: [], no: [] }; });
    R.forEach(function (p) {
      var L = mine(p, P), o = L.filter(function (h) { return !h.on || h.on <= t || h.done; }), d = o.filter(function (h) { return h.done; }).length; if (d) got++;
      if (o.length && d * 2 >= o.length) up++;
      P.sk.forEach(function (k) { var a = L.filter(function (h) { return h.sk === k; }); if (!a.length) return; (a.filter(function (h) { return h.done; }).length * 2 >= a.length ? by[k].yes : by[k].no).push(p.n); });
    });
    return { n: R.length, up: up, started: got, by: by };
  }

  /* ---------- sending ---------- */
  function send() {
    var P = cur(), t = today(); if (P.sent || !A.canEdit()) return;
    var kids = team().filter(function (p) { return P.off.indexOf(p.id) < 0; }), e = tgtEv(P), n = 0;
    var N = Object.keys(P.n).filter(function (d) { return d >= t && d < P.tgt && P.n[d].length; }).sort();
    if (!kids.length || !N.length) return;
    kids.forEach(function (p) {
      p.hw = p.hw || [];
      var had = {}; mine(p, P).forEach(function (h) { had[h.id + '|' + (h.on || h.at)] = 1; });   /* finished before a take-back: don't send it twice */
      N.forEach(function (d) {
        P.n[d].forEach(function (x) {
          var y = dr(x.id); if (!y || had[x.id + '|' + d]) return; n++;
          var h = { id: x.id, reps: y.film ? 'Film Room video' : '', note: '', due: P.tgt, on: d > t ? d : '', at: t, done: '', mode: y.film ? 'watch' : x.v ? 'video' : 'do', pw: P.tgt, pn: tgtName(P), pt: (e && e.time) || '' };
          if (x.k) { h.sk = x.k; h.sc = P.sk.indexOf(x.k); h.pd = (P.pr[x.k] || []).slice(0, 2); }
          p.hw.push(h);
        });
      });
    });
    P.sent = t; plans()[V.m] = P; A.commit();
    var tot = N.reduce(function (a, d) { return a + P.n[d].length; }, 0);
    if (window.zPush) zPush.send('hw', { kids: kids.map(function (p) { return p.id; }), text: 'The week’s homework is up: ' + pl(tot, 'drill') + ', due ' + wd(P.tgt) + ', ' + md(P.tgt) });
    V.sh = ''; draw(); say('Sent to ' + pl(kids.length, 'player')); safe(function () { render(); });
  }
  function takeBack() {
    var P = cur(); if (!P.sent || !A.canEdit()) return;
    team().forEach(function (p) { var ks = mine(p, P).filter(function (h) { return !h.done; }).map(function (h) { return hwKey(h); }); if (ks.length) safe(function () { hwRemove(p.id, ks); }); });
    P.sent = ''; A.commit(); draw(); say('Taken back. Finished drills stay finished.');
  }
  function say(t) { safe(function () { toast(t); }); }

  /* ================= coach: the planner ================= */
  function box() { var b = document.getElementById('wkp'); if (!b) { b = document.createElement('div'); b.id = 'wkp'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true'); b.setAttribute('aria-label', 'Plan the week'); document.body.appendChild(b); } return b; }
  function defWeek() { var m = mon(today()), P = peek(m); if (P && P.sent && P.tgt >= today()) return m; var B = P || blank(m); return B.tgt > add(today(), 1) && evs(B.tgt).length ? m : add(m, 7); }
  function open(m, page) { if (!safe(function () { return isCoach(); }, false)) return; V.m = m || defWeek(); V.page = page || 'plan'; V.sh = ''; V.day = ''; V.open = ''; last = null; retarget(); draw(true); document.documentElement.classList.add('wkp-on'); var b = box().querySelector('button'); if (b) b.focus({ preventScroll: true }); }
  function close() { var b = document.getElementById('wkp'); if (b) { b.className = ''; b.innerHTML = ''; } document.documentElement.classList.remove('wkp-on'); V.sh = ''; }
  function draw(top) {
    var b = box(), s = b.querySelector('.wp-body'), y = s ? s.scrollTop : 0, s2 = b.querySelector('.wp-sb'), y2 = s2 && b.dataset.sh === V.sh ? s2.scrollTop : 0;
    b.className = 'on'; b.innerHTML = (V.page === 'practice' ? practice() : planner()) + sheet(); b.dataset.sh = V.sh;
    s = b.querySelector('.wp-body'); if (s) s.scrollTop = top ? 0 : y; s2 = b.querySelector('.wp-sb'); if (s2) s2.scrollTop = y2;
  }
  function btn(a, t, cls, x) { return '<button type="button" class="' + (cls == null ? 'wp-b' : cls) + '" data-wp="' + a + '"' + (x || '') + '>' + t + '</button>'; }
  function round(a, k, lab, x) { return btn(a, svg(k, 20), 'wp-r', ' aria-label="' + E(lab) + '"' + (x || '')); }

  function planner() {
    var P = cur(), ed = A.canEdit() && !P.sent, t = today(), N = nightsOf(P, V.m), one = A.canEdit() ? btn('one', 'Just send one drill instead', 'wp-l mid') : '', all = Object.keys(P.n).sort();
    if (P.sent || !ed) N = all.length ? all : N;
    var days = N.concat(P.tgt); if (days.indexOf(V.day) < 0) V.day = days.filter(function (d) { return d >= t; })[0] || P.tgt;
    var h = '<header class="wp-h' + (window.BP_TEST ? ' t' : '') + '">' + round('close', 'back', 'Back') + '<div><h1>Plan the week</h1><p>' + md(V.m) + ' to ' + (V.m.slice(0, 7) === add(V.m, 6).slice(0, 7) ? +add(V.m, 6).slice(8) : md(add(V.m, 6))) + '</p></div>' + round('wk:-7', 'back', 'Week before', V.m <= mon(t) && !peek(add(V.m, -7)) ? ' disabled' : '') + round('wk:7', 'next', 'Week after') + '</header><div class="wp-body">';
    if (!A.canEdit()) h += '<p class="wp-note">' + E((S.cal && S.cal.ownerName) || 'The head coach') + ' plans the week. You can look at it here.</p>';
    h += '<section><div class="wp-row"><h2>' + E(tgtName(P)) + ' works on</h2>' + (ed && targets(V.m).length > 1 ? btn('sh:tgt', 'Change day', 'wp-l') : '') + '</div><div class="wp-chips">' + P.sk.map(function (k, i) {
      return ed ? btn('sk:' + k, E(skN(k)) + svg('x', 14), 'wp-chip', ' style="background:' + SLOT[i] + '" aria-label="Take off ' + E(skN(k)) + '"') : '<span class="wp-chip" style="background:' + SLOT[i] + '">' + E(skN(k)) + '</span>'; }).join('') + (ed ? btn('sh:skills', svg('plus', 17) + (P.sk.length ? 'Add' : 'Pick what to work on'), P.sk.length ? 'wp-chip add' : 'wp-chip add big') : '') + '</div></section>';
    if (!N.length) return h + '<p class="wp-note">There are no nights left before ' + E(tgtName(P)) + '. Tap the arrow for next week.</p>' + one + '</div>';
    if (!P.sk.length && !all.length) return h + '<div class="wp-empty">' + tile('var(--wg)', 'ball') + '<h2>Start with practice</h2><p>Pick up to three things for ' + E(tgtName(P)) + '. The nights before it fill in with drills from your library that build those skills.</p>' + '</div>' + one + '</div>';
    var big = Math.max.apply(null, N.map(function (d) { return mins(P.n[d] || []); }).concat(P.mn));
    h += '<section class="wp-week">' + (ed ? '<div class="wp-row"><span>Minutes a night</span><div class="wp-seg">' + [10, 15, 20].map(function (v) { return btn('mn:' + v, v, '', ' aria-pressed="' + (P.mn === v) + '"'); }).join('') + '</div></div>' : '') +
      '<div class="wp-cols" style="grid-template-columns:repeat(' + days.length + ',minmax(0,1fr))">' + days.map(function (d) {
        var end = d === P.tgt, L = P.n[d] || [], bars = end ? P.sk.map(function (k, i) { return '<i style="height:' + Math.floor(90 / P.sk.length) + 'px;background:' + SLOT[i] + '"></i>'; }) : L.map(function (x) { return '<i style="height:' + Math.max(6, Math.round(((dr(x.id) || {}).t || 0) / big * 82)) + 'px;background:' + look(P, x.k, x.id).c + '"></i>'; });
        return btn('day:' + d, '<span>' + bars.join('') + '</span><b>' + wd(d) + '</b>', end ? 'end' : '', ' aria-pressed="' + (V.day === d) + '" aria-label="' + wd(d, 'long') + (end ? ', ' + E(tgtName(P)) : ', ' + mins(L) + ' minutes') + '"'); }).join('') + '</div></section>';
    if (V.day === P.tgt) h += leads(P); else {
      var L = P.n[V.day] || [], ev = evs(V.day), le = V.day === N[N.length - 1] && N.length > 2;
      h += '<section class="wp-list"><div class="wp-row"><h2 class="wlg">' + wd(V.day, 'long') + ', ' + md(V.day) + '</h2><span class="mu">' + mins(L) + ' min</span></div>' +
        (ev.length ? '<p class="wp-why">' + E(ev.map(function (e) { return e.t + (e.time ? ' at ' + e.time : ''); }).join(', ')) + ', so homework is light.</p>' : le ? '<p class="wp-why">The night before, so it’s easy on the body.</p>' : '') +
        L.map(function (x, i) { return drillCard(P, x, i, ed); }).join('') + (!L.length ? '<p class="wp-note">No homework this night.</p>' : '') + (ed ? btn('sh:add', svg('plus', 18) + 'Add a drill or video', 'wp-b line') : '') + '</section>';
    }
    h += one + '</div>';
    var tot = N.reduce(function (a, d) { return a + (P.n[d] || []).length; }, 0);
    if (P.sent) { var r = results(P); h += '<footer class="wp-f sent"><span class="wp-ok">' + svg('check') + '</span><span><b>Sent to ' + pl(r.n, 'player') + '</b><small>' + (r.started ? r.started + ' started so far' : 'Nobody has started yet') + '</small></span>' + (A.canEdit() ? btn('back', 'Take it back', 'wp-b line sm') : '') + '</footer>'; }
    else if (ed) h += '<footer class="wp-f">' + btn('sh:review', 'Read it over and send', 'wp-b go', tot ? '' : ' disabled') + '</footer>';
    return h;
  }
  function drillCard(P, x, i, ed) {
    var y = dr(x.id), l = look(P, x.k, x.id); if (!y) return '';
    return '<article class="wp-c"><button type="button" class="wp-cm" data-wp="drill:' + i + '">' + tile(l.c, l.i) + '<span><b>' + E(y.n) + '</b><small>' + E(y.why || '') + '</small></span><em>' + (y.t ? y.t + ' min' : '') + '</em></button><div class="wp-ca"><small>' + E(gear(y)) + (x.v ? ' · asks for a video' : '') + '</small>' + (ed ? btn('swap:' + i, svg('swap', 17) + 'Swap', 'wp-l') + btn('rm:' + i, svg('x', 17), 'wp-l q', ' aria-label="Remove ' + E(y.n) + '"') : '') + '</div></article>';
  }
  function pdNames(ids) { return (ids || []).map(function (id) { return (prac(id) || {}).n; }).filter(Boolean); }
  function leads(P) {
    var e = tgtEv(P);
    return '<section class="wp-list"><div><h2 class="wlg">' + E(tgtName(P)) + '</h2><p class="mu">' + (e ? E([e.time, e.at].filter(Boolean).join(' · ')) : 'Not on the team schedule yet') + '</p></div>' + P.sk.map(function (k, i) {
      var n = 0; Object.keys(P.n).forEach(function (d) { P.n[d].forEach(function (x) { if (x.k === k) n++; }); });
      return '<article class="wp-c pad">' + tile(SLOT[i], G.SK[k][0]) + '<div><b>' + E(skN(k)) + '</b><small>At home: ' + pl(n, 'drill') + ' this week</small><p>At practice: ' + E(pdNames(P.pr[k]).join(', then ')) + '</p></div></article>'; }).join('') + btn('page:practice', 'Open the practice plan', 'wp-b line') + '</section>';
  }

  /* ---------- coach: the practice page ---------- */
  function clockAt(P, plus) { var e = tgtEv(P), t = e && A.to24(e.time); return t ? A.clock(A.shift(t, plus)) : plus + ' min'; }
  function practice() {
    var P = cur(), r = results(P), at = 0, ed = A.canEdit(), e = tgtEv(P);
    var h = '<header class="wp-h' + (window.BP_TEST ? ' t' : '') + '">' + round('page:plan', 'back', 'Back to the week') + '<div><h1>' + E(tgtName(P)) + '</h1><p>' + E([md(P.tgt), e && e.time, e && e.at].filter(Boolean).join(' · ')) + '</p></div></header><div class="wp-body">';
    if (!P.sk.length) return h + '<p class="wp-note">Pick what this practice works on first.</p>' + btn('page:plan', 'Plan the week', 'wp-b go') + '</div>';
    h += r.n ? '<section class="wp-res"><p><b>' + r.up + ' of ' + r.n + '</b> <span>keeping up with homework</span></p>' + P.sk.map(function (k, i) { var y = r.by[k].yes.length, n = y + r.by[k].no.length; return '<div><span>' + E(skN(k)) + '</span><u><i style="width:' + (n ? Math.round(y / n * 100) : 0) + '%;background:' + SLOT[i] + '"></i></u><b>' + y + '</b></div>'; }).join('') + '<small>A player counts once at least half of that work is done.</small></section>'
      : '<p class="wp-note">Send the week’s homework and you’ll see here who did it.</p>';
    h += '<section class="wp-list"><h2 class="wlg">What to run</h2><article class="wp-c blk"><div class="wp-bh"><em>' + clockAt(P, 0) + '</em><span><b>Moving warm-up</b><small>10 min, everyone</small></span></div></article>'; at = 10;
    P.sk.forEach(function (k, i) {
      (P.pr[k] || []).forEach(function (id, j) {
        var d = prac(id), key = k + ':' + j, on = V.open === key; if (!d) return;
        h += '<article class="wp-c blk"><button type="button" class="wp-bh" data-wp="blk:' + key + '" aria-expanded="' + on + '"><em>' + clockAt(P, at) + '</em><span><b>' + E(d.n) + '</b><small>15 min, ' + E(skN(k).toLowerCase()) + '</small></span>' + tile(SLOT[i], G.SK[k][0]) + '</button>' + (on ? '<div class="wp-bb">' +
          (r.n ? '<p><b>Ready to go:</b> ' + (E(list(r.by[k].yes)) || 'nobody yet') + '</p><p><b>Start slower:</b> ' + (E(list(r.by[k].no)) || 'nobody') + '</p>' : '') + (d.set ? '<p>' + E(d.set) + '</p>' : '') + '<ol>' + d.steps.map(function (s) { return '<li>' + E(s) + '</li>'; }).join('') + '</ol>' + (d.game ? '<p><b>Make it a game:</b> ' + E(d.game) + '</p>' : '') + (ed && pracFor(k).length > 1 ? btn('psw:' + key, svg('swap', 17) + 'Swap this drill', 'wp-b line sm') : '') + '</div>' : '') + '</article>'; at += 15;
      });
    });
    return h + '</section></div>';
  }

  /* ---------- sheets ---------- */
  function wrap(t, s, body, foot) { return '<div class="wp-sh"><div class="wp-bg" data-wp="shut"></div><section role="dialog" aria-modal="true" aria-label="' + E(t) + '"><header><div><h2>' + E(t) + '</h2>' + (s ? '<p>' + E(s) + '</p>' : '') + '</div>' + round('shut', 'x', 'Close') + '</header><div class="wp-sb">' + body + '</div>' + (foot ? '<footer class="wp-f">' + foot + '</footer>' : '') + '</section></div>'; }
  function pickRow(P, id, k, act) { var y = dr(id), l = look(P, k, id); return '<button type="button" class="wp-pick" data-wp="' + act + '">' + tile(l.c, l.i) + '<span><b>' + E(y.n) + '</b><small>' + E(y.why || '') + '</small><small>' + E(gear(y)) + '</small></span><em>' + (y.t ? y.t + ' min' : y.len || '') + '</em></button>'; }
  function hits(P) {
    var q = V.q.trim().toLowerCase(), L = P.n[V.day] || []; if (!q) return '';
    var w = q.split(/\s+/), pool = D.concat(typeof GD !== 'undefined' ? GD : [], window.zFilms ? zFilms() : []);
    var R = pool.filter(function (x) { var s = (x.n + ' ' + (x.aka || '') + ' ' + (x.why || '') + ' ' + ((CAT[x.c] || {}).n || '') + (x.film ? ' film room video' : '')).toLowerCase(); return !L.some(function (y) { return y.id === x.id; }) && w.every(function (y) { return s.indexOf(y) >= 0; }); }).slice(0, 12);
    return R.length ? R.map(function (x) { return pickRow(P, x.id, P.sk.filter(function (k) { return (G.HW[k] || []).indexOf(x.id) >= 0; })[0] || '', 'pick:' + x.id + ':' + (P.sk.filter(function (k) { return (G.HW[k] || []).indexOf(x.id) >= 0; })[0] || '')); }).join('') : '<p class="wp-note">Nothing matches “' + E(V.q) + '”.</p>';
  }
  function sugg(P) {
    var L = P.n[V.day] || [], c = V.sh === 'swap' ? L[V.at] : null, ks = c && c.k ? [c.k] : c ? [''] : P.sk, o = [], seen = {}; L.forEach(function (x) { seen[x.id] = 1; });
    ks.forEach(function (k) { (k ? homeFor(k, V.m) : G.IQHW.filter(dr)).forEach(function (id) { if (!seen[id]) { seen[id] = 1; o.push(pickRow(P, id, k, 'pick:' + id + ':' + k)); } }); }); return o.join('');
  }
  function sheet() {
    var P = cur(), L = P.n[V.day] || [], x = L[V.at], ed = A.canEdit() && !P.sent;
    if (V.sh === 'skills') return wrap('What’s practice about?', 'Pick up to three. The week fills itself in.', Object.keys(G.CATS).map(function (c) {
      return '<h3>' + E(G.CATS[c]) + '</h3><div class="wp-sks">' + Object.keys(G.SK).filter(function (k) { return G.SK[k][0] === c && homeFor(k, V.m).length; }).map(function (k) { var i = P.sk.indexOf(k); return btn('sk:' + k, E(skN(k)), '', ' aria-pressed="' + (i >= 0) + '"' + (i >= 0 ? ' style="background:' + SLOT[i] + ';color:#1C1430"' : P.sk.length >= MAX ? ' disabled' : '')); }).join('') + '</div>'; }).join(''), btn('shut', P.sk.length ? 'Done' : 'Close', 'wp-b go'));
    if (V.sh === 'tgt') return wrap('What does the week build to?', 'The nights before it get the homework.', '<div class="wp-list">' + targets(V.m).map(function (e) { return btn('tgt:' + e.d, '<span><b>' + E(e.t) + '</b><small>' + wd(e.d, 'long') + ', ' + md(e.d) + (e.time ? ' at ' + E(e.time) : '') + '</small></span>' + (e.d === P.tgt ? svg('check') : ''), 'wp-pick'); }).join('') + '</div>');
    if (V.sh === 'swap' && x) return wrap('Swap it for', x.k ? 'Other drills that build ' + skN(x.k).toLowerCase() : 'Other drills for the mind', '<div class="wp-list">' + sugg(P) + '</div>');
    if (V.sh === 'add') return wrap('Add to ' + wd(V.day, 'long'), '', '<label class="wp-find"><span>Search every drill, game and video</span><input type="search" id="wpq" value="' + E(V.q) + '" autocomplete="off" enterkeyhint="search"></label><div class="wp-list" id="wphits">' + (hits(P) || sugg(P)) + '</div>');
    if (V.sh === 'psw') { var k = V.k; return wrap('Swap it for', 'Other ways to practice ' + skN(k).toLowerCase(), '<div class="wp-list">' + pracFor(k).filter(function (d) { return P.pr[k].indexOf(d.id) < 0; }).map(function (d) { return btn('ppick:' + d.id, tile(SLOT[P.sk.indexOf(k)], G.SK[k][0]) + '<span><b>' + E(d.n) + '</b><small>' + E(d.set) + '</small></span>', 'wp-pick'); }).join('') + '</div>'); }
    if (V.sh === 'drill' && x) {
      var y = dr(x.id), id = safe(function () { return ytId(vid(y) || y.v || ''); }, ''), pd = pdNames(P.pr[x.k]);
      return wrap(y.n, (x.k ? skN(x.k) : (CAT[y.c] || {}).n || '') + (y.t ? ', ' + y.t + ' minutes' : ''), '<div class="wp-det">' + (id ? V.vid === id ? '<iframe title="' + E(y.n) + '" src="https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&playsinline=1&rel=0' + (y.s ? '&start=' + y.s : '') + (y.e ? '&end=' + y.e : '') + '" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>' : btn('vid:' + id, '<span>' + svg('play', 28) + '</span>Watch the clip', 'wp-vid') : '') +
        ((y.steps || []).length ? '<div><h3>What they do</h3><ol>' + y.steps.map(function (s) { return '<li>' + E(s) + '</li>'; }).join('') + '</ol></div>' : y.why ? '<p>' + E(y.why) + '</p>' : '') + (y.game ? '<div><h3>Make it a game</h3><p>' + E(y.game) + '</p></div>' : '') + '<div><h3>They need</h3><p>' + E(gear(y)) + '</p></div>' + (pd.length ? '<div><h3>Shows up at practice in</h3><p>' + E(pd.join(', then ')) + '</p></div>' : '') +
        (ed && !y.film && !y.gk ? '<button type="button" class="wp-tog" data-wp="ask" aria-pressed="' + !!x.v + '">Ask for a video of it<i></i></button>' : '') + '</div>');
    }
    if (V.sh === 'review') {
      var g = {}, N = Object.keys(P.n).filter(function (d) { return d >= today() && d < P.tgt; }).sort(), kids = team(), on = kids.filter(function (p) { return P.off.indexOf(p.id) < 0; });
      N.forEach(function (d) { P.n[d].forEach(function (z) { var q = dr(z.id) || {}; if (q.gk || q.film) return; String(q.eq || '').replace(/\(.*?\)/g, '').split(/,\s*/).forEach(function (s) { s = s.trim().toLowerCase(); if (s && !/^(none|a quiet spot|open space|floor( space)?|helper|a helper|a parent)$/.test(s)) g[s] = 1; }); }); });
      var gl = Object.keys(g).join(', ');
      return wrap('The whole week', 'What families will see', '<div class="wp-rev">' + N.map(function (d) { return '<div><b>' + wd(d) + '</b><ul>' + (P.n[d].map(function (z) { var q = dr(z.id); return q ? '<li><i style="background:' + look(P, z.k, z.id).c + '"></i><span>' + E(q.n) + (z.v ? ' (send a video)' : '') + '</span><em>' + (q.t ? q.t + ' min' : '') + '</em></li>' : ''; }).join('') || '<li><span class="mu">No homework</span></li>') + '</ul></div>'; }).join('') + '</div>' +
        (gl ? '<h3>Have ready at home</h3><p>' + E(gl.charAt(0).toUpperCase() + gl.slice(1)) + '</p>' : '') + '<h3>Who gets it</h3><div class="wp-chips">' + kids.map(function (p) { return btn('kid:' + p.id, E(p.n), 'wp-kid', ' aria-pressed="' + (P.off.indexOf(p.id) < 0) + '"'); }).join('') + '</div><p class="mu">Each night opens that morning. It’s all due by ' + E(tgtName(P)) + ', so a missed night can be made up.</p>',
        btn('send', on.length ? 'Send to ' + (on.length === kids.length ? 'all ' : '') + pl(on.length, 'player') : 'Pick at least one player', 'wp-b go', on.length ? '' : ' disabled'));
    }
    return '';
  }

  /* ---------- taps ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-wp]'); if (!b || b.disabled) return;
    var a = b.dataset.wp.split(':'), k = a[0], v = a[1]; e.preventDefault(); e.stopPropagation();
    var L;
    if (k === 'open') return open(v || '', a[2]);
    if (k === 'close') { close(); safe(function () { render(); }); return; }
    if (k === 'wk') { V.m = add(V.m, +v); V.day = ''; last = null; retarget(); return draw(true); }
    if (k === 'page') { V.page = v; V.sh = ''; return draw(true); }
    if (k === 'day') { V.day = v; return draw(); }
    if (k === 'blk') { var key = v + ':' + a[2]; V.open = V.open === key ? '' : key; return draw(); }
    if (k === 'sh') { V.sh = v; V.q = ''; return draw(); }
    if (k === 'shut') { V.sh = ''; V.vid = ''; return draw(); }
    if (k === 'drill') { V.at = +v; V.sh = 'drill'; V.vid = ''; return draw(); }
    if (k === 'vid') { V.vid = v; return draw(); }
    if (k === 'swap') { V.at = +v; V.sh = 'swap'; return draw(); }
    if (k === 'sk') { change(function (P) { var i = P.sk.indexOf(v); if (i >= 0) P.sk.splice(i, 1); else if (P.sk.length < MAX) P.sk.push(v); fill(P, V.m); }); return draw(); }
    if (k === 'mn') { change(function (P) { P.mn = +v; fill(P, V.m); }); return draw(); }
    if (k === 'tgt') { change(function (P) { P.tgt = v; fill(P, V.m); }); V.sh = ''; V.day = ''; return draw(); }
    if (k === 'rm') { change(function (P) { P.n[V.day].splice(+v, 1); }); return draw(); }
    if (k === 'pick') { change(function (P) { L = P.n[V.day] || (P.n[V.day] = []); var z = { id: v, k: a[2] || '' }; if (V.sh === 'swap') L.splice(V.at, 1, z); else L.push(z); }); V.sh = ''; V.q = ''; return draw(); }
    if (k === 'ask') { change(function (P) { var z = P.n[V.day][V.at]; z.v = z.v ? 0 : 1; }); return draw(); }
    if (k === 'psw') { V.k = v; V.pi = +a[2]; V.sh = 'psw'; return draw(); }
    if (k === 'ppick') { if (A.canEdit()) { cur().pr[V.k][V.pi] = v; plans()[V.m] = cur(); A.commit(); } V.sh = ''; return draw(); }
    if (k === 'kid') { change(function (P) { var i = P.off.indexOf(v); if (i >= 0) P.off.splice(i, 1); else P.off.push(v); }); return draw(); }
    if (k === 'send') return send();
    if (k === 'back') return takeBack();
    if (k === 'one') { close(); zCalAssign([]); return; }
  }, true);
  document.addEventListener('input', function (e) { if (e.target.id !== 'wpq') return; V.q = e.target.value; var P = cur(), h = document.getElementById('wphits'); if (h) h.innerHTML = hits(P) || sugg(P); });
  document.addEventListener('keydown', function (e) { if (e.key !== 'Escape' || !document.documentElement.classList.contains('wkp-on')) return; if (V.sh) { V.sh = ''; draw(); } else { close(); safe(function () { render(); }); } });
  /* the big Assign homework button on the coach's Today opens the planner */
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-zx="assign"]'); if (!b || !isCoach()) return; e.preventDefault(); e.stopImmediatePropagation(); open(); }, true);
  /* signed out or switched to a player while it was open */
  safe(function () { var r0 = render; render = function () { var x = r0.apply(this, arguments); if (document.documentElement.classList.contains('wkp-on') && !isCoach()) close();
 return x; }; });
  /* the family screen is re-ordered by later scripts, so put the week back above today's list once they are all in */
  function famTop() { safe(function () { var f = document.querySelector('#app main .wp-fam'), b = document.querySelector('#app main .todo-box'); if (f && b && b.previousElementSibling !== f) b.before(f); }); }
  window.addEventListener('load', function () { var r1 = render; render = function () { var x = r1.apply(this, arguments); famTop(); return x; }; famTop(); });
  document.addEventListener('toggle', function (e) { if (e.target.classList && e.target.classList.contains('wp-late')) V.late = e.target.open; }, true);

  /* the card on top of the coach's calendar week */
  function calCard(m) {
    var P = peek(m), t = today(); if (add(m, 6) < t && !P) return ''; if (!P && !A.canEdit()) return '';
    var go = P && P.sk.length, r = go && P.sent ? results(P) : null;
    return '<div class="wp-cal"><button type="button" data-wp="open:' + m + '"><span class="wp-dots">' + (go ? P.sk.map(function (k, i) { return '<i style="background:' + SLOT[i] + '"></i>'; }).join('') : svg('plus', 20)) + '</span><span><b>' + (go ? E(list(P.sk.map(function (k, i) { return i ? skN(k).toLowerCase() : skN(k); }))) : 'Plan this week’s homework') + '</b><small>' + (r ? 'Homework sent. ' + r.up + ' of ' + r.n + ' keeping up' : go ? 'Homework not sent yet' : 'Pick what practice is about and it fills in') + '</small></span>' + svg('next', 20) + '</button>' + (go ? '<button type="button" data-wp="open:' + m + ':practice"><span><b>' + E(tgtName(P)) + '</b><small>What to run and who’s ready</small></span>' + svg('next', 20) + '</button>' : '') + '</div>';
  }

  /* ================= players and parents ================= */
  function owns(h) { return !!(h && h.pw && dr(h.id)); }
  function hcol(h) { return h.sk && h.sc >= 0 && SLOT[h.sc] || REST; }
  function hic(h) { var x = dr(h.id) || {}; return h.sk && G.SK[h.sk] ? G.SK[h.sk][0] : x.film ? 'film' : x.c === 'iq' ? 'iq' : 'ball'; }
  function nightOf(h) { return h.on || h.at || ''; }
  function live(p) { var t = today(); return (p.hw || []).filter(function (h) { return owns(h) && h.pw >= t; }); }
  /* tonight: today's drills, plus anything missed earlier this week that can still be made up. null when no week is on */
  function player(p) {
    var t = today(), all = live(p); if (!all.length) return null;
    var L = all.filter(function (h) { return nightOf(h) === t || h.done === t; }), late = all.filter(function (h) { return !h.done && nightOf(h) < t; });
    if (!L.length) { L = late; late = []; }
    var left = L.filter(function (h) { return !h.done; }).length, nx = all.map(nightOf).filter(function (d) { return d > t; }).sort()[0];
    var h0 = all[0], pd = []; L.forEach(function (h) { (h.pd || []).slice(0, 1).forEach(function (id) { var n = (prac(id) || {}).n; if (n && pd.indexOf(n) < 0) pd.push(n); }); });
    var html = '<div class="wp-me">' + (L.length ? '<div class="wp-prog" role="img" aria-label="' + (L.length - left) + ' of ' + L.length + ' done">' + L.map(function (h, i) { return '<i class="' + (i < L.length - left ? 'on' : '') + '"></i>'; }).join('') + '</div>' : '') + L.map(card).join('') +
      (late.length ? '<details class="wp-late"' + (V.late ? ' open' : '') + '><summary><span><b>Catch up</b><small>' + pl(late.length, 'drill') + ' from earlier nights, due before ' + E(h0.pn) + '</small></span>' + svg('next', 20) + '</summary>' + late.map(card).join('') + '</details>' : '') +
      (!L.length && nx ? '<p class="wp-soon">Homework for ' + E(h0.pn) + ' starts ' + (nx === add(t, 1) ? 'tomorrow' : wd(nx, 'long')) + '.</p>' : '') +
      (pd.length ? '<div class="wp-use"><b>You’ll use this at ' + E(h0.pn) + '</b><span>' + E(list(pd)) + '.' + (h0.pt ? ' It starts at ' + E(h0.pt) + '.' : '') + '</span></div>' : '') + '</div>';
    return { html: html, n: L.length, left: left };
    function card(h) {
      var x = dr(h.id), i = p.hw.indexOf(h), m = h.mode || 'do', miss = !h.done && nightOf(h) < t, sent = h.vid && h.vid.st === 'sent';
      return '<article class="' + (h.done ? 'dn' : '') + '"><div>' + tile(hcol(h), hic(h)) + '<span><b>' + E(x.n) + '</b><small>' + (miss ? 'From ' + wd(nightOf(h), 'long') + '. ' : '') + (x.t ? x.t + ' min. ' : '') + E(gear(x)) + '</small></span></div>' + (h.done ? '<p class="wp-dn">' + svg('check', 18) + 'Done</p>' : '<div class="wp-two"><button type="button" class="see" data-a="drill:' + x.id + '">' + svg('play', 18) + (x.film ? 'Watch' : 'How to') + '</button>' + (x.gk ? '<button type="button" class="did" data-a="game:' + x.gk + '">Play</button>' : '<button type="button" class="did" data-a="did:' + x.id + ':' + i + '">' + svg('check', 20) + (m === 'video' ? (sent ? 'Sent to Coach' : 'Send a video') : m === 'watch' ? 'I watched it' : 'I did it') + '</button>') + '</div>') + '</article>';
    }
  }
  function parent(p) {
    var t = today(), all = live(p); if (!all.length) return '';
    var N = {}, h0 = all[0], g = {}; all.forEach(function (h) { var d = nightOf(h); (N[d] = N[d] || []).push(h); });
    var ds = Object.keys(N).sort(), sk = []; all.forEach(function (h) { if (h.sk && sk.indexOf(skN(h.sk)) < 0) sk.push(skN(h.sk)); });
    var nxt = ds.filter(function (d) { return d >= t; })[0]; (N[nxt] || []).forEach(function (h) { var x = dr(h.id); if (x.film || x.gk) return; String(x.eq || '').split(/,\s*(?![^(]*\))/).forEach(function (s) { s = s.trim().toLowerCase(); if (s && !/^(none|a quiet spot|open space|floor( space)?)$/.test(s)) g[s] = 1; }); });
    var gl = Object.keys(g).join(', ');
    return '<section class="wp-fam"><h2>' + E(p.n) + '’s homework week</h2><p>' + (sk.length ? E(list(sk.map(function (n, i) { return i ? n.toLowerCase() : n; }))) + ', all for ' : 'All for ') + E(h0.pn) + (h0.pt ? ' at ' + E(h0.pt) : '') + '.</p><ul>' + ds.map(function (d) {
      var L = N[d], dn = L.filter(function (h) { return h.done; }).length, now = d === t, names = [];
      if (now || dn < L.length && d < t) names = L.filter(function (h) { return now || !h.done; }).map(function (h) { return dr(h.id).n.replace(/ \(.*\)$/, ''); }); else L.forEach(function (h) { var s = h.sk ? skN(h.sk) : 'Get ready'; if (names.indexOf(s) < 0) names.push(s); });
      return '<li class="' + (now ? 'now' : '') + '"><b>' + wd(d) + '</b><span>' + names.map(function (s) { return '<em>' + E(s) + '</em>'; }).join('') + '<small>' + mins(L) + ' min</small></span>' + (dn === L.length ? '<i class="ok" role="img" aria-label="Done">' + svg('check', 18) + '</i>' : now ? '<i class="tn">' + (dn ? dn + ' of ' + L.length : 'Today') + '</i>' : d < t ? '<i class="mk">' + dn + ' of ' + L.length + '</i>' : '') + '</li>'; }).join('') + '</ul>' +
      (gl ? '<div class="wp-bag">' + svg('bag', 22) + '<span><b>Have ready for ' + (nxt === t ? 'today' : wd(nxt, 'long')) + '</b>' + E(gl.charAt(0).toUpperCase() + gl.slice(1)) + '</span></div>' : '') + '<p class="mu">Missed a night? It can be made up any time before ' + E(h0.pn) + '.</p></section>';
  }
  safe(function () {
    var f0 = famHTML; famHTML = function () {
      var h = f0.apply(this, arguments); return safe(function () { var K = kidsOf(), p = K.filter(function (x) { return x.id === window._kid; })[0] || K[0], c = p ? parent(p) : ''; return c ? h.replace(/(<div class="todo-box">)/, c + '$1') : h; }, h);
    };
  });
  window.zWeekPlan = { open: open, close: close, owns: owns, player: player, calCard: calCard, _: { cur: cur, V: V, fill: fill, results: results } };
})();
