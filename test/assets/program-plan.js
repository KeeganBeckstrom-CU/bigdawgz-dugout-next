/* Training program, part 2: the formula. No page, no saving, no network: give it a setup, get a plan back.
   Same setup in, same plan out, so a plan never has to be stored, only the setup and what the coach changed.
     PGM.build(cfg, over, lib)   -> { weeks, practices, homework, notes, ... }
     PGM.toCalendar(plan)        -> S.cal.days in the shape assets/coach-cal.js already uses
     PGM.toHomework(plan, i, p)  -> rows in the shape p.hw already uses
   cfg  { age: 10|12, start, first (or ''), days: [{ d: 0-6 (Sun = 0), min, time, place }], places: [{ id, n, k, cages, mound }], focus, gear: { id: count }, home: [ids],
          coaches, players: [{ id, n, hoops }], skip: [iso],
          extra: [{ id, kind, n, d: 0-6, min, time, thr }] }   other things the team does every week, like speed and agility. thr: 1 = kids throw hard there
   over { dateISO: { place, min, coaches, out: [playerId], swap: { oldDrill: newDrill },
                       marks: { team: { drill: 1 got it | -1 needs more | 0 didn't do it }, kid: { playerId: { drill: 1 | -1 | 0 } } } } }
   lib  the app's drill library (window.DRL.D), for names, steps and videos */
(function (root) {
  'use strict';
  var G = typeof module !== 'undefined' && module.exports ? require('./program-drills.js') : root.PGD;
  var CK = ['hit', 'field', 'pitch', 'run', 'team', 'iq'];
  /* share of skill time by focus. A starting point, not science: see the project's training-program-plan.md */
  var FOCUS = {
    balanced: { n: 'Balanced', s: 'A little of everything', w: [30, 25, 15, 10, 15, 5] },
    hitting: { n: 'Hitting', s: 'More swings every week', w: [45, 18, 12, 8, 12, 5] },
    fielding: { n: 'Fielding', s: 'More ground balls and fly balls', w: [22, 40, 12, 6, 15, 5] },
    pitching: { n: 'Pitching', s: 'More strikes and fielding, not more pitches', w: [22, 18, 35, 6, 13, 6] },
    running: { n: 'Baserunning', s: 'Leads, reads and speed', w: [25, 18, 12, 25, 15, 5] }
  };
  var PH = { build: ['Build', 'Fundamentals, and getting arms ready', 2], connect: ['Connect', 'Skills turn into team plays', 3], compete: ['Compete', 'Live at-bats and pressure', 4], ready: ['Ready', 'Scrimmages, signs and fresh legs', 4] };
  /* arms, by age. Mound sessions and pitch counts stay inside MLB's preseason program; the steps in between are ours */
  var ARM = { 10: { pens: [15, 20, 25], day: 75, ramp: 4 }, 12: { pens: [15, 20, 25, 30, 35], day: 85, ramp: 4 } };

  /* what each place is good for (0 to 1), in CK order. Cage day is for hitting; a field day is for the plays you can't do anywhere else */
  var GOOD = { O: [.6, 1, .8, 1, 1, .8], H: [.6, 1, .8, 1, 1, .8], L: [.7, .9, .9, .6, .6, .9], G: [.5, .9, .5, .8, .7, .9], S: [.25, 1, .5, .6, .5, 1], C: [1, .12, .7, 0, 0, .5], 1: [1, .03, .12, 0, 0, .5], R: [.1, .6, .5, .5, .5, 1], V: [.2, .6, .5, .5, .4, 1] };
  /* split every practice between the skills so each day does what its place does best, and the whole plan still lands on the focus */
  function spread(rows, share) {
    var t = rows.map(function (x) { return CK.map(function (c, i) { return share[c] * GOOD[x.k][i] * GOOD[x.k][i] * x.B; }); }), all = rows.reduce(function (a, x) { return a + x.B; }, 0);
    for (var n = 0; n < 12; n++) {
      CK.forEach(function (c, i) { var sum = 0; t.forEach(function (x) { sum += x[i]; }); if (sum) t.forEach(function (x) { x[i] *= share[c] * all / sum; }); });
      t.forEach(function (x, j) { var sum = x.reduce(function (a, b) { return a + b; }, 0) || 1; for (var i = 0; i < x.length; i++) x[i] *= rows[j].B / sum; });
    }
    return t;
  }

  /* a single cage is its own kind of place: one thing at a time */
  function kd(p) { return p.k === 'C' && (+p.cages || 1) < 2 ? 1 : p.k; }

  function dt(s) { return new Date(s + 'T12:00:00Z'); }
  function iso(d) { return d.toISOString().slice(0, 10); }
  function add(s, n) { var d = dt(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); }
  function diff(a, b) { return Math.round((dt(b) - dt(a)) / 864e5); }
  function dow(s) { return dt(s).getUTCDay(); }
  function monday(s) { return add(s, -((dow(s) + 6) % 7)); }
  function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return ((h >>> 0) % 1000) / 1000; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function library(lib) {
    var by = {}, all = [];
    (lib || []).forEach(function (x) { by[x.id] = x; });
    G.D.forEach(function (d) { all.push(d); });
    Object.keys(G.TAG).forEach(function (id) {
      var t = G.TAG[id], x = by[id] || {};
      all.push({ id: id, sk: t[0], c: G.SK[t[0]][0], st: t[1], m: t[2], k: t[3], co: t[4], pl: t[5], arm: t[6], need: t[7], n: x.n || id, set: x.why || '', steps: x.steps || [], cues: x.cues || [], game: x.game || '', v: x.v || '', src: '', app: 1 });
    });
    var map = {}, low = {}; all.forEach(function (d) { map[d.id] = d; low[d.sk] = Math.min(low[d.sk] || 9, d.st); });
    return { all: all, map: map, app: by, low: low };
  }
  /* equipment: "a|b" = either one, "tee:2" = two of them. Returns null when it can't run, or the list of swaps to mention */
  function gearFor(d, gear, place, used) {
    var sub = [];
    for (var i = 0; i < d.need.length; i++) {
      var opts = d.need[i].split('|'), ok = -1;
      for (var j = 0; j < opts.length; j++) {
        var o = opts[j].split(':'), n = +o[1] || 1, k = o[0];
        var have = k === 'cones' ? 99 : k === 'mound' ? (place.mound ? 9 : 0) : k === 'O' ? (place.k === 'O' ? 9 : 0) : k === 'net' && place.k === 'C' ? Math.max(1, +place.cages || 1) + (+gear.net || 0) : +gear[k] || 0;
        if (have - ((used && used[k]) || 0) >= n) { ok = j; break; }
      }
      if (ok < 0) return null;
      if (ok > 0 && opts[ok] === 'cones') sub.push('No throw-down bases? Cones work.');
      if (ok > 0 && opts[ok] === 'cgear' && opts[0] === 'target') sub.push('No target? Use a catcher in gear.');
      if (ok > 0 && opts[ok] === 'tennis' && opts[0] === 'wiffle') sub.push('No plastic balls? Use tennis balls.');
    }
    return sub;
  }
  function useGear(d, used) { d.need.forEach(function (q) { var o = q.split('|')[0].split(':'); if (/^(tee|net|lscreen|machine|target|watch)$/.test(o[0])) used[o[0]] = (used[o[0]] || 0) + (+o[1] || 1); }); }

  function phasesFor(W, open) {
    if (open) { var L = []; for (var i = 0; i < W; i++) { var b = Math.floor(i / 4), r = i % 4; L.push(r === 3 ? 'compete' : b === 0 ? 'build' : r === 0 ? 'build' : 'connect'); } return L; }
    var s = W >= 10 ? [['build', .35], ['connect', .25], ['compete', .25], ['ready', .15]] : W >= 6 ? [['connect', .5], ['compete', .3], ['ready', .2]] : W >= 3 ? [['build', .6], ['ready', .4]] : [['ready', 1]];
    var out = [], cum = 0, at = 0;
    s.forEach(function (p, i) { cum += p[1]; var end = i === s.length - 1 ? W : Math.max(at + 1, Math.round(W * cum)); while (at < end && at < W) { out.push(p[0]); at++; } });
    return out;
  }

  function build(cfg, over, lib) {
    over = over || {};
    var L = library(lib), notes = [], open = !cfg.first, end = open ? add(monday(cfg.start), 7 * (+cfg.weeks || 12)) : cfg.first;
    var m0 = monday(cfg.start), W = Math.min(40, Math.max(1, Math.ceil(diff(m0, end) / 7)));
    var days = (cfg.days || []).slice().sort(function (a, b) { return (a.d + 6) % 7 - (b.d + 6) % 7; });
    var ph = phasesFor(W, open), focus = FOCUS[cfg.focus] || FOCUS.balanced, arm = ARM[cfg.age] || ARM[12], NP = (cfg.players || []).length || 12;
    var quiet = W >= 5 ? 2 : W >= 3 ? 1 : 0;      /* weeks of playing catch only before anyone throws hard */
    var penFrom = open ? 999 : W - arm.pens.length;   /* the mound comes in at the end, one session a week */
    var place = {}; (cfg.places || []).forEach(function (p) { place[p.id] = p; });
    function plOf(id) { var k = /^kind:(\w)$/.exec(id || ''), q; if (!k) return place[id]; q = G.PLACES.filter(function (x) { return x.k === k[1]; })[0]; return q && { id: id, n: q.n, k: q.k, cages: q.k === 'C' ? 1 : 0, mound: q.mound }; }
    var pr = [], dates = [];
    for (var w = 0; w < W; w++) days.forEach(function (x) {
      var d = add(m0, w * 7 + (x.d + 6) % 7);
      if (d < cfg.start || d >= end || (cfg.skip || []).indexOf(d) >= 0) return;
      dates.push({ d: d, w: w, x: x });
    });
    /* the other things on the calendar */
    var EX = [], exThrow = {}, exLegs = {}; for (var w9 = 0; w9 < W; w9++) (cfg.extra || []).forEach(function (x) { var d = add(m0, w9 * 7 + (x.d + 6) % 7); if (d < cfg.start || d >= end || (cfg.skip || []).indexOf(d) >= 0) return; EX.push({ d: d, w: w9, x: x }); if (x.thr) exThrow[d] = 1; if (x.kind === 'speed') exLegs[w9] = 1; });
    var total = dates.length;
    /* how deep to go: must always; should when there's room; bonus only in long programs */
    var tier = total >= 26 ? 3 : total >= 9 ? 2 : 1;
    if (!total) return { empty: true, weeks: [], practices: [], notes: ['Pick at least one practice day before your first game.'], W: W };
    if (!open && W < arm.ramp) notes.push('Pitchers need about ' + arm.ramp + ' weeks to build up, and you have ' + (W === 1 ? 'one' : W) + '. Keep their first outings short.');
    if (!open && W >= arm.ramp && W < arm.pens.length + 2) arm = { pens: arm.pens.slice(0, Math.max(1, W - quiet)), day: arm.day, ramp: arm.ramp };
    if (!open) penFrom = W - arm.pens.length;

    var st = { cat: {}, t: {}, lv: {}, last: {}, seen: {}, owed: {}, carry: {}, idx: 0, pen: 0, penWk: -1 };
    Object.keys(G.SK).forEach(function (k) { st.t[k] = 0; st.lv[k] = 0; st.last[k] = -9; }); CK.forEach(function (c) { st.owed[c] = 0; });
    var share = {}; CK.forEach(function (c, i) { share[c] = focus.w[i] / 100; });
    var tot = { hit: 0, field: 0, pitch: 0, run: 0, team: 0, iq: 0 }, lastThrow = '', thisWeekThrows = 0, wkNow = -1;

    var goal = spread(dates.map(function (q) { return { k: kd(place[q.x.place] || cfg.places[0]), B: q.x.min }; }), share);
    dates.forEach(function (q, i) {
      var o = over[q.d] || {}, base = place[q.x.place] || cfg.places[0];
      if (q.w !== wkNow) { wkNow = q.w; thisWeekThrows = EX.filter(function (e) { return e.w === q.w && e.x.thr; }).length; }
      var easyArm = (lastThrow && diff(lastThrow, q.d) < 2) || thisWeekThrows >= 3 || exThrow[q.d] || exThrow[add(q.d, -1)] || exThrow[add(q.d, 1)];
      var ctx = { i: i, d: q.d, w: q.w, ph: ph[q.w], easy: W >= 16 && q.w % 4 === 3 && ph[q.w] !== 'ready', easyArm: easyArm, base: base, min0: q.x.min, time: q.x.time || '', out: o.out || [], coaches: o.coaches || cfg.coaches || 2, swap: o.swap || {} };
      ctx.kids = Math.max(1, NP - ctx.out.length);
      var moved = (o.place && o.place !== base.id) || (o.min && o.min !== q.x.min), goals = null, p;
      if (moved) { goals = one(copy(st), Object.assign({}, ctx, { place: base, min: q.x.min, coaches: cfg.coaches || 2, kids: NP, swap: {}, goal: goal[i] })).skills; }
      var here = plOf(o.place) || base, mine = kd(here) === kd(base) ? goal[i] : spread([{ k: kd(here), B: q.x.min }], CK.reduce(function (a, c, j) { a[c] = (goal[i][j] + .5) * GOOD[kd(here)][j]; return a; }, {}))[0];
      p = one(st, Object.assign({}, ctx, { place: here, min: o.min || q.x.min, want: goals, goal: mine }));
      p.moved = !!moved; p.time = q.x.time || ''; mark(st, p, o.marks || {}, i);
      if (moved) { p.missed = goals.filter(function (s) { return p.skills.indexOf(s) < 0; }); p.missed.forEach(function (s) { st.carry[s] = 5; }); }
      Object.keys(p.rate).forEach(function (s) { if (p.rate[s] < 0) { st.carry[s] = 7; st.lv[s] = Math.max(0, st.lv[s] - 1); } else { st.lv[s] += 1; st.last[s] = i + 1; } });
      CK.forEach(function (c) { tot[c] += p.min4[c]; });
      if (p.arm >= 2) { lastThrow = q.d; thisWeekThrows++; }
      pr.push(p);
    });

    /* where did the missed or shaky things go? */
    pr.forEach(function (p, i) {
      var L2 = (p.missed || []).concat(p.skipped,Object.keys(p.rate).filter(function (s) { return p.rate[s] < 0; })), later = {};
      L2.forEach(function (s) { for (var j = i + 1; j < pr.length; j++) if (pr[j].skills.indexOf(s) >= 0) { later[s] = pr[j].d; return; } later[s] = ''; });
      p.later = later;
    });

    /* what the coach said afterward. Drills are marked for the team or for one kid; a drill nobody did gives its skill back to the plan */
    function mark(S, p, m, i) {
      var T = m.team || {}, K = m.kid || {}, there = (cfg.players || []).filter(function (k) { return p.out.indexOf(k.id) < 0; }), did = {}, all = {}, votes = {};
      p.rate = {}; p.skipped = []; p.goals = p.skills.slice();
      p.blocks.forEach(function (b) { (b.dr || []).forEach(function (d) {
        all[d.sk] = 1;
        if (T[d.id] === 0) { d.skip = 1; S.owed[d.c] = clamp(S.owed[d.c] + d.min, -22, 22); p.min4[d.c] -= d.min; if (d.pen) { S.pen--; S.penWk = -1; } return; }
        did[d.sk] = 1;
        var low = there.filter(function (k) { return (K[k.id] || {})[d.id] === -1; }).length;
        if (T[d.id] === -1 || (T[d.id] !== 1 && there.length > 1 && low * 2 >= there.length)) p.rate[d.sk] = -1;
        else if (T[d.id] === 1 && p.rate[d.sk] !== -1) p.rate[d.sk] = 1;
      }); });
      Object.keys(all).forEach(function (s) { if (did[s] || s === 'play') return; p.skipped.push(s); S.t[s]--; S.lv[s] = Math.max(0, S.lv[s] - 1); S.last[s] = -9; S.carry[s] = 5; });
      p.skills = p.skills.filter(function (s) { return p.skipped.indexOf(s) < 0; });
      p.low = {}; there.forEach(function (k) { var a = K[k.id] || {}, L2 = []; p.blocks.forEach(function (b) { (b.dr || []).forEach(function (d) { if (!d.skip && a[d.id] === -1 && L2.indexOf(d.sk) < 0) L2.push(d.sk); }); }); if (L2.length) p.low[k.id] = L2; });
    }

    function copy(s) { return JSON.parse(JSON.stringify(s)); }

    /* one practice */
    function one(S, x) {
      var T = x.min, pl = x.place, P = pl.k, n = x.kids, C = x.coaches, used = [], blocks = [], min4 = { hit: 0, field: 0, pitch: 0, run: 0, team: 0, iq: 0 }, maxArm = 0, skills = [];
      var small = P === 'R' || P === 'V', cg = P === 'C' ? Math.max(1, +pl.cages || 1) : 0, cap = PH[x.ph][2], early = x.w < quiet, armOK = x.easyArm || early ? 1 : 2, rowGear;
      var warm = T >= 120 ? 12 : T >= 75 ? 10 : T >= 45 ? 7 : 5, iq = small ? 8 : T >= 90 ? 5 : 3, wrap = T >= 60 ? 2 : 1, wat = T >= 90 && !small ? 3 : 0, thr = small || P === 'S' || (cg && cg * 4 < n) ? 0 : x.easyArm ? 0 : T >= 120 ? 12 : T >= 75 ? 9 : T >= 45 ? 6 : 0;
      var B = T - warm - wrap - wat, want = {}, tgt = {}, gsum = x.goal.reduce(function (a, b) { return a + b; }, 0) || 1; CK.forEach(function (c) { tgt[c] = x.goal[CK.indexOf(c)] / gsum * B; want[c] = tgt[c] + S.owed[c] * (.3 + .7 * GOOD[kd(pl)][CK.indexOf(c)]); });
      /* nothing gets skipped two good days in a row, whatever the focus */
      ['field', 'pitch', 'run', 'team'].forEach(function (c) { if (GOOD[kd(pl)][CK.indexOf(c)] >= .5 && x.i > 1 && x.i - (S.cat[c] == null ? -9 : S.cat[c]) >= 3) want[c] = Math.max(want[c], 24); });
      function lvl(sk) { return Math.min(cap, 1 + Math.floor((S.lv[sk] || 0) / (total < 14 || G.SK[sk][2] === 1 ? 1.4 : 2))); }
      function fits(d, use, grp) {
        if (d.m.indexOf(use) < 0 || d.pl.indexOf(P) < 0 || d.k[0] > grp || used.indexOf(d.id) >= 0) return false;
        if (cg && G.ONE.indexOf(d.id) < 0 && (cg < 2 || G.MANY.indexOf(d.id) < 0)) return false;
        if (d.arm > armOK || G.SK[d.sk][2] > tier) return false;
        if (d.id === 'tp38' || d.id === 'tp16') return false;                       /* bullpens are placed by the calendar below, never picked */
        if (d.st > Math.max(lvl(d.sk) + 1, L.low[d.sk]) || d.st > cap + 1) return false;
        return !!gearFor(d, cfg.gear || {}, pl, rowGear);
      }
      function score(d) {
        var s = d.sk, p = G.SK[s][2], v = [0, 3, 1.9, 1][p];
        v += Math.min(4, (x.i - S.last[s]) * .55) - S.t[s] * .3 - Math.abs(d.st - lvl(s)) * 1.1;
        if (S.seen[d.id] != null) v -= x.i - S.seen[d.id] < 2 ? 3 : x.i - S.seen[d.id] < 5 ? 1.4 : .5;
        if (S.carry[s]) v += S.carry[s];
        if (p === 1 && !S.t[s] && x.i > total * .3) v += 5;          /* must-haves can't wait forever */
        if (x.want && x.want.indexOf(s) >= 0) v += 4;
        if (skills.indexOf(s) >= 0) v -= 3.5;
        if (d.st === 1 && x.ph === 'ready') v -= 1.5;
        if (d.app && d.pl.indexOf('V') >= 0 && !small && P !== 'S') v -= 2.4;   /* save the living-room drills for the living room */
        return v + hash(d.id + x.d) * .6;
      }
      function best(use, cats, grp, coachLeft) {
        var top = null, tv = -1e9;
        L.all.forEach(function (d) { if (cats.indexOf(d.c) < 0 || (coachLeft != null && d.co > coachLeft) || !fits(d, use, grp)) return; var v = score(d); if (v > tv) { tv = v; top = d; } });
        return top;
      }
      function take(d, m, grp, use, coachLeft) {
        var alt = x.swap[d.id] && L.map[x.swap[d.id]], was = d.id; if (alt && alt.pl.indexOf(P) >= 0 && alt.arm <= armOK && used.indexOf(alt.id) < 0) d = alt;
        used.push(d.id); if (skills.indexOf(d.sk) < 0) skills.push(d.sk);
        if (d.arm > maxArm) maxArm = d.arm;
        min4[d.c] += m; S.seen[d.id] = x.i; S.cat[d.c] = x.i;
        var alts = L.all.filter(function (e) { return e.c === d.c && e.id !== d.id && (coachLeft == null || e.co <= coachLeft) && fits(e, use, grp); }).sort(function (a, b) { return (b.sk === d.sk) - (a.sk === d.sk) || score(b) - score(a); }).slice(0, 6).map(function (e) { return e.id; });
        return { id: d.id, was: was, n: d.n, sk: d.sk, c: d.c, min: m, coach: d.co, self: d.co === 0, sub: gearFor(d, cfg.gear || {}, pl) || [], alts: alts };
      }
      function push(k, t, m, more) { var b = { k: k, t: t, min: m }; for (var a in more) b[a] = more[a]; blocks.push(b); return b; }

      var ask = G.IQ[x.i % G.IQ.length];
      push('iq', small ? 'Question and talk' : 'Question of the day', iq, { ask: ask }); min4.iq += iq; skills.push('play');
      /* every fourth practice the question comes with a quick signs drill */
      if (x.i % 4 === 1 && T >= 45) { var sg = best('t', ['iq'], n, C); if (sg && sg.sk !== 'signs') { sg = ['tp76', 'q6'].map(function (k) { return L.map[k]; }).filter(function (d) { return fits(d, 't', n); })[0]; } if (sg) { blocks[0].min += 3; blocks[0].t = 'Question and signs'; blocks[0].dr = [take(sg, 3, n, 't', C)]; iq += 3; } }
      push('warm', 'Warm-up and speed', warm, {});
      if (thr) { push('throw', 'Playing catch', thr, { far: early ? (cfg.age === 10 ? '30 to 45 feet' : '30 to 60 feet') : (cfg.age === 10 ? '30 to 60 feet, then back in' : '40 to 90 feet, then back in'), quiet: early }); min4.pitch += Math.round(thr * .6); maxArm = 2; }
      var left = B - iq - thr, run = 0, team = 0, g = 0, gd = null;

      if (small) {
        /* one group, short turns, everyone doing the same thing */
        var tries = 0; while (left >= 4 && tries++ < 12) {
          var order = CK.slice().sort(function (a, b) { return want[b] - min4[b] - (want[a] - min4[a]); }), sd = null;
          for (var z = 0; z < order.length && !sd; z++) sd = best('s', [order[z]], n) || best('t', [order[z]], n);
          if (!sd) break; var sm = left < 12 ? left : 7; push('whole', G.SK[sd.sk][1], sm, { dr: [take(sd, sm, n, sd.m.indexOf('t') >= 0 ? 't' : 's')] }); left -= sm;
        }
        if (left > 0) { blocks[0].min += left; min4.iq += left; }
      } else {
        /* the game first (it's the fun part, so it always gets a spot), then running and team plays, then stations with what's left */
        var gm = T >= 45 ? clamp(Math.round(T * (x.easy || x.ph === 'compete' || x.ph === 'ready' ? .2 : .14)), 7, 26) : 0, cats = CK.slice().sort(function (a, b) { return want[b] - want[a]; });
        if (gm && x.easy) gd = L.map.tp78 && fits(L.map.tp78, 'g', n) ? L.map.tp78 : null;
        if (gm && !gd && x.ph === 'ready' && !early) gd = best('g', ['team'], n, C);
        if (gm && !gd && x.ph !== 'build' && 'OH'.indexOf(P) >= 0 && x.i % 2 === 0) gd = best('g', ['team'], n, C);
        for (var a = 0; a < cats.length && gm && !gd; a++) if (want[cats[a]] > 4) gd = best('g', [cats[a]], n, C);
        var saved = null; if (gd) { g = gm; saved = take(gd, g, n, 'g', C); want[gd.c] -= g; left -= g; }
        var tr = {}, room = Math.max(0, Math.min(Math.floor(left * .46), T >= 75 ? left - 24 : left - 12)), sum2 = 0;
        ['team', 'run'].forEach(function (c) { tr[c] = best('t', c === 'team' && want.iq > 5 ? ['team', 'iq'] : [c], n, C) ? Math.max(0, want[c]) : 0; sum2 += tr[c]; });
        if (sum2 > 0) { room = Math.min(room, Math.round(sum2)); run = clamp(Math.round(room * tr.run / sum2), 0, 20); team = Math.min(26, room - run); if (run < 5 && tr.run > 2 && room >= 12) { run = 6; team = Math.min(team, room - 6); } if (run < 5) run = 0; if (team < 5) team = 0; left -= run + team; }
        /* now and then the whole team fields together */
        var fc = want.pitch > want.field ? 'pitch' : 'field', fw0 = left >= 36 && want[fc] > 12 && n >= 6 && best('t', [fc], n, C), fld = 0; if (fw0) { fld = 10; left -= 10; want[fc] -= 10; }
        /* stations: as many as the coaches and kids allow. One extra can run itself */
        var slots = Math.max(1, Math.min(4, C + (C > 1 || n >= 6 ? 1 : 0), Math.floor(n / (n >= 9 ? 3 : 2)) || 1)); if (n < 5) slots = Math.min(slots, 2); if (left < 21) slots = Math.min(slots, 3); slots = Math.max(1, Math.min(slots, Math.floor(left / (T >= 75 ? 7.5 : 6))));
        if (cg) slots = Math.min(slots, cg);
        var rounds = Math.max(1, Math.round(left / slots / (cg === 1 ? clamp(n * 1.5, 10, 18) : 10))); if (left / slots / rounds < 6) rounds = Math.max(1, rounds - 1);
        var penNow = !early && !x.easyArm && x.w >= penFrom && S.penWk !== x.w && S.pen < arm.pens.length && diff(x.d, end) > 3 && !x.easy && n >= 4 && L.map.tp38.pl.indexOf(P) >= 0 && gearFor(L.map.tp38, cfg.gear || {}, pl);
        for (var r = 0; r < rounds && left > 0; r++) {
          var part = r === rounds - 1 ? left : Math.round(left / (rounds - r)), rot = Math.floor(part / slots), row = [], cl = C, grp = Math.max(1, Math.floor(n / slots)); rowGear = {};
          for (var s = 0; s < slots; s++) {
            var dd = null, sub = null;
            if (s === 0 && r === 0 && penNow) { var pd = S.pen >= 3 && grp >= 3 && L.map.tp16.pl.indexOf(P) >= 0 ? L.map.tp16 : L.map.tp38; sub = take(pd, rot, grp, 's', cl); sub.pen = arm.pens[S.pen]; S.pen++; S.penWk = x.w; maxArm = 3; want.pitch -= rot; useGear(L.map.tp38, rowGear); cl -= 1; row.push(sub); continue; }
            var cc = ['hit', 'field', 'pitch', 'run', 'team'].sort(function (e, f) { function v9(c) { return want[c] * (c === 'run' || c === 'team' ? .4 : 1) + (c === 'pitch' && x.i - (S.cat.pitch == null ? -9 : S.cat.pitch) >= 3 ? 40 : 0); } return v9(f) - v9(e); });
            if (early && min4.pitch > 0) cc = cc.filter(function (e) { return e !== 'pitch' || want.pitch > 0; });
            for (var b2 = 0; b2 < cc.length && !dd; b2++) dd = best('s', [cc[b2]], grp, cl);
            if (!dd) break;
            var tk = take(dd, rot, grp, 's', cl), real = L.map[tk.id]; useGear(real, rowGear); cl -= real.co; want[real.c] -= rot; row.push(tk);
          }
          rowGear = null;
          if (!row.length) break;
          /* couldn't fill every station? Longer turns for the ones that run */
          if (row.length < slots) { var nr = Math.min(15, Math.floor(part / row.length)); row.forEach(function (e) { min4[e.c] += nr - e.min; e.min = nr; }); rot = nr; }
          if (cg === 1) push('cage', row[0].pen ? 'Pitchers in the cage' : 'Hitting, round ' + (blocks.filter(function (b) { return b.k === 'cage' && !b.dr[0].pen; }).length + 1), rot, { rot: rot, dr: row });
          else push('st', rounds > 1 ? 'Stations, round ' + (r + 1) : 'Stations', rot * row.length, { rot: rot, dr: row }); left -= rot * row.length;
          if (r === 0 && wat) push('water', 'Water break', wat, {});
        }
        if (wat && !blocks.some(function (b) { return b.k === 'water'; })) push('water', 'Water break', wat, {});
        if (fld) { var fd = best('t', [fc], n, C); if (fd) push('whole', fc === 'pitch' ? 'Everybody pitches' : 'Team fielding', fld, { dr: [take(fd, fld, n, 't', C)] }); else left += fld; }
        if (run) { var rd = best('t', ['run'], n, C); if (rd) push('whole', 'Baserunning', run, { dr: [take(rd, run, n, 't', C)] }); else left += run; }
        if (team) { var t1 = team >= 18, m1 = t1 ? Math.ceil(team / 2) : team, td = best('t', want.iq > 5 ? ['team', 'iq'] : ['team'], n, C), dl = []; if (td) dl.push(take(td, m1, n, 't', C)); if (t1) { var te = best('t', want.iq > 5 ? ['team', 'iq'] : ['team'], n, C); if (te) dl.push(take(te, team - m1, n, 't', C)); else if (dl[0]) { dl[0].min = team; min4[dl[0].c] += team - m1; } } if (dl.length) push('whole', 'Team plays', team, { dr: dl }); else left += team; }
        if (gd) { if (left > 0) { saved.min += left; min4[gd.c] += left; g += left; left = 0; } push('game', 'Game to finish', g, { dr: [saved] }); }
        if (left > 0) { var lb = blocks.filter(function (b) { return b.k === 'whole'; })[0]; if (lb) { lb.min += left; lb.dr[0].min += left; min4[lb.dr[0].c] += left; } else { var fw = best('t', ['run', 'iq', 'pitch', 'field'], n, C); if (fw && left >= 4) push('whole', G.CATS[fw.c], left, { dr: [take(fw, left, n, 't', C)] }); else { var wb = blocks[1]; wb.min += left; } } }
      }
      push('wrap', 'Wrap-up', wrap, {});
      /* bookkeeping */
      CK.forEach(function (c) { S.owed[c] = clamp(S.owed[c] + tgt[c] - min4[c], -22, 22); });
      skills.forEach(function (s) { S.t[s]++; S.lv[s] += 1; S.last[s] = x.i; if (S.carry[s]) delete S.carry[s]; });
      return { d: x.d, w: x.w, ph: x.ph, i: x.i, easy: x.easy, easyArm: x.easyArm, place: pl, base: x.base, min: T, kids: n, coaches: C, out: x.out, blocks: blocks, skills: skills, min4: min4, arm: maxArm, ask: ask, quiet: early,
        lv: skills.reduce(function (o2, s) { o2[s] = Math.min(4, lvl(s)); return o2; }, {}) };
    }

    /* weeks and homework */
    var weeks = ph.map(function (k, w2) { return { w: w2, from: add(m0, w2 * 7), ph: k, easy: W >= 16 && w2 % 4 === 3 && k !== 'ready', ps: pr.filter(function (p) { return p.w === w2; }), ex: EX.filter(function (e) { return e.w === w2; }), hw: [], off: '' }; });
    weeks.forEach(function (k) {
      var busy = k.ps.map(function (p) { return p.d; }).concat(k.ex.map(function (e) { return e.d; })), free = []; for (var i2 = 0; i2 < 7; i2++) { var d = add(k.from, i2); if (busy.indexOf(d) < 0 && d >= cfg.start && d < end) free.push(d); }
      k.off = free.length ? (free.filter(function (d) { return dow(d) === 0; })[0] || free[free.length - 1]) : '';
      var use = free.filter(function (d) { return d !== k.off && d > pr[0].d; }), had = [], nH = Math.min(k.easy ? 1 : 3, use.length), stp = use.length / (nH || 1);
      for (var h = 0; h < nH; h++) { var day = use[Math.floor(h * stp + stp / 2)], from = k.ps.filter(function (p) { return p.d < day; }).pop() || k.ps[0]; if (from) { k.hw.push(hwDay(day, from.skills, k.w * 3 + h, false, had, exLegs[k.w])); had = had.concat(k.hw[k.hw.length - 1].ids); } }
      k.hoops = k.hw.length ? hwDay(k.hw[0].d, (k.ps[0] || pr[0]).skills, k.w * 3, true) : null;
    });
    function canHome(id) { var r = G.HOME[id]; return r && r[0].split(' ').filter(Boolean).every(function (g2) { return (cfg.home || []).indexOf(g2) >= 0; }); }
    function hwPick(sks, n2, seed, legs, not) {
      not = not || [];
      var out = [], cats = { balanced: '', hitting: 'hit', fielding: 'field', pitching: 'pitch', running: 'run' }, fc = cats[cfg.focus] || '';
      var ord = sks.slice().sort(function (a, b) { return (G.SK[b][0] === fc) - (G.SK[a][0] === fc) || hash(a + seed) - hash(b + seed); });
      var seen = {};
      for (var pass = 0; pass < 3 && out.length < n2; pass++) ord.forEach(function (s) { if (out.length >= n2 || (pass === 0 && seen[G.SK[s][0]])) return; var o2 = G.HW[s].filter(function (id) { return canHome(id) && out.indexOf(id) < 0 && not.indexOf(id) < 0 && (!legs || !G.HOME[id][1]) && !/^(q|v7[56])/.test(id); }); if (o2.length) { out.push(o2[(seed + pass) % o2.length]); seen[G.SK[s][0]] = 1; } });
      ['f14', 'p1', 'v43', 'h1', 'c6', 'h13', 'x7'].forEach(function (id) { if (out.length < n2 && out.indexOf(id) < 0 && not.indexOf(id) < 0) out.push(id); });
      return out;
    }
    function mins(ids) { return ids.reduce(function (a, id) { return a + Math.min(6, (L.app[id] || {}).t || 4); }, 0); }
    function hwDay(d, sks, seed, light, not, noLegs) { var ids = hwPick(sks, light ? 1 : 2, seed, light || noLegs, not); ids.push(G.IQHW.filter(canHome)[seed % G.IQHW.filter(canHome).length]); return { d: d, ids: ids, min: mins(ids) }; }
    /* 10 minutes for a kid who missed: the same skills, done alone, plus the day's question */
    pr.forEach(function (p) { p.catchUp = p.out.length ? (function () { var ids = hwPick(p.skills, 2, p.i, false); return { ids: ids, min: mins(ids) + 2, ask: p.ask }; })() : null; });

    /* honest notes */
    var sum = CK.reduce(function (a, c) { return a + tot[c]; }, 0), got = {}; CK.forEach(function (c) { got[c] = Math.round(tot[c] / sum * 100); });
    CK.forEach(function (c) { if (got[c] < share[c] * 100 * .6 && share[c] >= .06) notes.push(G.CATS[c] + ' is getting ' + got[c] + '% of your time and the plan wants ' + Math.round(share[c] * 100) + '%. ' + (c === 'team' || c === 'run' ? 'It needs more room. A field, turf or gym day would fix it.' : c === 'hit' ? 'A cage day or an L-screen would fix it.' : 'A different place one day a week would help.')); });
    var gaps = Object.keys(G.SK).filter(function (s) { return G.SK[s][2] === 1 && !st.t[s]; });
    if (gaps.length) notes.push('Not covered yet with these places and equipment: ' + gaps.map(function (s) { return G.SK[s][1].toLowerCase(); }).join(', ') + '.');
    if (!open && W >= arm.ramp && !st.pen) notes.push('No bullpens fit. You need a mound (or a portable one) and catcher\u2019s gear at one practice a week near the end.');
    if (days.length + (cfg.extra || []).length >= 6) notes.push('That\u2019s ' + (days.length + (cfg.extra || []).length) + ' things a week. Kids need at least one full day off, and two is better.');
    else if (days.length >= 4) notes.push('Four or more practices is a lot at this age. Two or three a week is the usual advice.');
    return { W: W, open: open, start: cfg.start, end: end, total: total, hours: Math.round(pr.reduce(function (a, p) { return a + p.min; }, 0) / 6) / 10, tier: tier, focus: cfg.focus, weeks: weeks, practices: pr, extra: EX, got: got, want: CK.reduce(function (o3, c, i3) { o3[c] = focus.w[i3]; return o3; }, {}), notes: notes, touches: st.t, pens: st.pen, lib: L.map, app: L.app, home: cfg.home || [], arm: arm, gaps: gaps };
  }

  /* one kid's homework: the team's (or the lighter plan), with a drill for anything he needed more of in the last two weeks */
  function homeworkFor(plan, w, kid) {
    var k = plan.weeks[w], L = kid && kid.hoops ? (k.hoops ? [k.hoops] : []) : k.hw; if (!kid) return L;
    var home = plan.home || [], used = {};
    return L.map(function (h, n) {
      var need = []; plan.practices.forEach(function (p) { if (p.d < h.d && diff(p.d, h.d) <= 14) (p.low[kid.id] || []).forEach(function (s) { if (need.indexOf(s) < 0) need.push(s); }); });
      if (!need.length) return h;
      var ids = h.ids.slice(), why = {};
      need.slice().reverse().slice(n % need.length).concat(need).some(function (s) {
        var id = G.HW[s].filter(function (x) { var r = G.HOME[x]; return !used[x] && ids.indexOf(x) < 0 && (!kid.hoops || !r[1]) && r[0].split(' ').filter(Boolean).every(function (g) { return home.indexOf(g) >= 0; }); })[0] || (ids.indexOf(G.HW[s][0]) >= 0 ? G.HW[s][0] : '');
        if (!id) return false; used[id] = 1; if (ids.indexOf(id) < 0) ids[0] = id; why[id] = s; return true;
      });
      return { d: h.d, ids: ids, why: why, min: ids.reduce(function (a, id) { return a + Math.min(6, (plan.app[id] || {}).t || 4); }, 0) };
    });
  }

  /* ---- hand-off to the app ---- */
  /* S.cal.days: { dateISO: { time, where, note, blocks: [{ id, min, t, dr, note, rot, st: [{ id, n, coach, note, drs: [drillId] }] }] } } */
  function toCalendar(plan) {
    var out = {};
    plan.practices.forEach(function (p) {
      out[p.d] = { time: p.time, where: p.place.n, note: '', pgm: 1, blocks: p.blocks.map(function (b, i) {
        var o = { id: 'pg' + p.d.replace(/-/g, '') + i, min: b.min, t: b.t, note: b.ask ? b.ask[1] + ' Answer: ' + b.ask[2] : b.far ? 'Distance: ' + b.far + '.' : '' };
        if (b.k === 'st') { o.rot = b.rot; o.st = b.dr.map(function (d, j) { return { id: o.id + 's' + j, n: d.n, coach: '', note: d.pen ? d.pen + ' pitches at most' : '', drs: [d.id] }; }); }
        else if (b.dr) { if (b.dr.length === 1) { o.t = b.dr[0].n; o.dr = b.dr[0].id; } else o.note = b.dr.map(function (d) { return d.n + ', ' + d.min + ' min'; }).join('. '); }
        return o;
      }) };
    });
    return out;
  }
  /* the other weekly things, for the team schedule (S.sched kinds: speed, pitch, bp, class, other) */
  function toEvents(plan) { return plan.extra.map(function (e) { return { d: e.d, kind: e.x.kind, t: e.x.n, time: e.x.time || '', min: e.x.min }; }); }
  /* rows for p.hw: { id, reps, note, due, on, at, done, mode } */
  function toHomework(plan, w, kid, at) {
    var L = homeworkFor(plan, w, kid), out = [];
    L.forEach(function (h) { h.ids.forEach(function (id) { out.push({ id: id, reps: '', note: '', due: add(h.d, 2), on: h.d, at: at || h.d, done: '', mode: 'do' }); }); });
    return out;
  }
  /* the new drills in the shape of the app's library, so they open like any other drill */
  function toDrills() {
    var CM = { hit: 'hit', field: 'field', pitch: 'pitch', run: 'run', team: 'field', iq: 'iq' };
    return G.D.map(function (d) { return { id: d.id, c: d.sk === 'fly' || d.sk === 'ofthrow' ? 'of' : d.sk === 'block' ? 'catch' : CM[d.c], n: d.n, t: 10, lv: Math.min(3, d.st), who: d.k[0] >= 4 ? 'team' : d.k[0] === 3 ? 'p3' : d.k[0] === 2 ? 'partner' : 'solo', where: /[RSG]/.test(d.pl) ? 'inside' : 'field', eq: d.need.join(', ') || 'Ball, glove', why: d.set, steps: d.steps, cues: d.cues, game: d.game, tags: { sk: d.sk, st: d.st, m: d.m, k: d.k, co: d.co, pl: d.pl, arm: d.arm, need: d.need } }; });
  }
  var API = { build: build, toCalendar: toCalendar, toEvents: toEvents, toHomework: toHomework, homeworkFor: homeworkFor, toDrills: toDrills, FOCUS: FOCUS, PH: PH, ARM: ARM, CK: CK, util: { add: add, diff: diff, dow: dow, monday: monday } };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.PGM = API;
})(typeof window !== 'undefined' ? window : this);
