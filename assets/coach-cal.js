/* Coach's season calendar (Coach's View → Calendar).
   One place to plan the season: a development plan in phases, a theme and focus for every week,
   a practice plan for any day, homework handed out for a day, and the Road to Cooperstown
   history lessons on the same calendar.
   Only coaches ever see it (it lives in Coach's View), and only the coach who owns it can change it.
   Data lives in the team save as S.cal (and S.hist for the lessons), so it syncs with the team doc:
   S.cal = { owner, ownerName,
             phases: [{ id, n, start, end, focus: [cat], goals, col }],
             weeks:  { mondayISO: { theme, focus: [cat], goal, notes } },
             days:   { dateISO: { time, where, note, blocks: [{ id, min, t, dr, note }] } } } */
(function () {
  if (typeof teamHTML !== 'function' || typeof S === 'undefined') return;
  var I = '../assets/img/';
  var COLS = ['#ffd35a', '#5CC8FF', '#3DDC84', '#FF8A3D', '#C792EA', '#FF6FAE'];
  var DN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  var QUICK = [['Dynamic warm-up', 10, 'ath'], ['Arm care', 10, 'arm'], ['Throwing progression', 15, 'throw'], ['Stations', 30, ''], ['Team defense', 20, 'field'],
    ['Batting practice', 30, 'hit'], ['Bullpens', 20, 'pitch'], ['Baserunning', 10, 'run'], ['Live / scrimmage', 30, 'game'], ['Water + team talk', 5, '']];
  var CC = { m: '', sh: null, hw: null, wk: '' };

  /* ---------- helpers ---------- */
  function safe(f, d) { try { return f(); } catch (e) { return d === undefined ? '' : d; } }
  function D0(s) { return new Date(s + 'T12:00:00'); }
  function iso(d) { var z = new Date(d.getTime() - d.getTimezoneOffset() * 6e4); return z.toISOString().slice(0, 10); }
  function add(s, n) { var d = D0(s); d.setDate(d.getDate() + n); return iso(d); }
  function dow(s) { var g = D0(s).getDay(); return g === 0 ? 7 : g; }
  function mon(s) { return add(s, 1 - dow(s)); }
  function short(s) { return D0(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); }
  function long(s) { return D0(s).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }); }
  function E(s) { return safe(function () { return esc(s == null ? '' : String(s)); }, ''); }
  function cat(k) { return (typeof CAT !== 'undefined' && CAT[k]) || null; }
  function catName(k) { var c = cat(k); return c ? c.n : k === 'game' ? 'Games' : k; }
  function catCol(k) { var c = cat(k); return c ? c.c : '#ffd35a'; }
  function id() { return safe(function () { return nid(); }) || Date.now().toString(36) + Math.random().toString(36).slice(2); }
  function net() { return safe(function () { return !!NET; }, false); }
  function meU() { return safe(function () { return ME || null; }, null); }

  function C() {
    var c = S.cal || (S.cal = {});
    c.phases = c.phases || []; c.weeks = c.weeks || {}; c.days = c.days || {};
    return c;
  }
  /* Only coaches see this. When the team is online, the first coach to edit it owns it,
     and after that only that coach can make changes. Everyone else with a coach login sees it read-only. */
  function canEdit() {
    if (!safe(function () { return isCoach(); }, false) || S.peek) return false;
    var c = S.cal || {}, u = meU();
    if (!net() || !c.owner) return true;
    return !!u && u.id === c.owner;
  }
  function ownerLine() {
    var c = S.cal || {};
    if (canEdit()) return net() && c.owner ? 'Only you can make changes' : 'Only you can make changes · players and parents never see this';
    return 'View only · ' + (c.ownerName ? E(c.ownerName) + ' plans' : 'the head coach plans') + ' this calendar';
  }
  function commit() {
    if (!canEdit()) return false;
    var c = C(), u = meU();
    if (net() && !c.owner && u) { c.owner = u.id; c.ownerName = u.name || ''; }
    safe(function () { save(); });
    return true;
  }

  /* ---------- what's on each day ---------- */
  function phaseOf(d) { return C().phases.filter(function (p) { return p.start && p.end && p.start <= d && d <= p.end; })[0] || null; }
  function weekOf(m) { return C().weeks[m] || {}; }
  function focusOf(m) { var w = weekOf(m); if (w.focus && w.focus.length) return { f: w.focus, from: 'week' }; var p = phaseOf(m) || phaseOf(add(m, 6)); return { f: (p && p.focus) || [], from: p ? 'phase' : '' }; }
  function events() {
    var by = {};
    safe(function () { schedList().forEach(function (e) { (by[e.d] = by[e.d] || []).push(e); }); });
    return by;
  }
  function lessons() {
    var by = {};
    safe(function () {
      if (!window.BPH || !BPH.on()) return;
      BPH.weeks().forEach(function (w) {
        w.lessons.forEach(function (L) { (by[L.date] = by[L.date] || []).push({ k: 'lesson', t: L.t, yr: L.yr, rev: L.review }); });
        (by[w.quiz] = by[w.quiz] || []).push({ k: 'quiz', t: 'Week ' + w.n + ' history quiz' });
      });
    });
    return by;
  }
  function hwDay(h) { return h.on || h.due || ''; }
  function hwByDay() {
    var by = {};
    (S.players || []).filter(function (p) { return !p.tmp; }).forEach(function (p) {
      (p.hw || []).forEach(function (h) {
        var d = hwDay(h); if (!d) return;
        var g = by[d] = by[d] || {}, k = h.id + '|' + (h.mode || 'do');
        var x = g[k] = g[k] || { id: h.id, mode: h.mode || 'do', n: 0, done: 0, who: [] };
        x.n++; if (h.done) x.done++; else x.who.push([p.id, safe(function () { return hwKey(h); })]);
      });
    });
    return by;
  }
  function drillName(x) { var d = typeof DR !== 'undefined' && DR[x]; return d ? d.n : x; }

  /* ---------- the Calendar tab ---------- */
  function grid() {
    var t = today(), m = CC.m || t.slice(0, 7), first = m + '-01';
    var last = add(add(first, 32).slice(0, 7) + '-01', -1), st = mon(first), en = add(mon(last), 6);
    var ev = events(), ls = lessons(), hw = hwByDay(), c = C();
    var title = D0(first).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    var h = '<div class="zc-mhead"><button class="zc-nav" data-zc="mon:-1" aria-label="Previous month">‹</button><b>' + title + '</b><button class="zc-nav" data-zc="mon:1" aria-label="Next month">›</button></div>' +
      '<div class="zc-dn">' + DN.map(function (d) { return '<span>' + d.slice(0, 2) + '</span>'; }).join('') + '</div>';
    for (var w = st; w <= en; w = add(w, 7)) {
      var wk = weekOf(w), ph = phaseOf(w) || phaseOf(add(w, 6)), fo = focusOf(w);
      h += '<button class="zc-wk" data-zc="week:' + w + '" style="--pc:' + (ph ? ph.col : 'rgba(255,227,168,.25)') + '">' +
        '<i></i><b>' + (wk.theme ? E(wk.theme) : '<em>' + (canEdit() ? '+ Theme the week of ' + short(w) : 'Week of ' + short(w)) + '</em>') + '</b>' +
        '<span>' + fo.f.slice(0, 3).map(function (k) { return '<s style="--c:' + catCol(k) + '"></s>'; }).join('') + '</span></button><div class="zc-row">';
      for (var i = 0; i < 7; i++) {
        var d = add(w, i), out = d.slice(0, 7) !== m, pl = c.days[d], hn = hw[d] ? Object.keys(hw[d]).length : 0;
        var marks = (pl && (pl.blocks || []).length ? '<img src="' + I + 'binder.png" alt="">' : '') +
          (ev[d] ? '<img src="' + I + 'scoreboard.png" alt="">' : '') +
          (ls[d] ? '<img src="' + I + 'museum.png" alt="">' : '') +
          (hn ? '<em>' + hn + '</em>' : '');
        h += '<button class="zc-day' + (out ? ' out' : '') + (d === t ? ' td' : '') + (d < t ? ' past' : '') + '" data-zc="day:' + d + '" aria-label="' + long(d) + '"><b>' + (+d.slice(8)) + '</b><span>' + marks + '</span></button>';
      }
      h += '</div>';
    }
    h += '<div class="zc-key"><span><img src="' + I + 'binder.png" alt="">Practice plan</span><span><img src="' + I + 'scoreboard.png" alt="">Game / event</span><span><img src="' + I + 'museum.png" alt="">History lesson</span><span><em>3</em>Homework drills</span></div>';
    return '<section class="zc-cal">' + h + '</section>';
  }

  function glance() {
    var t = today(), w = CC.wk || mon(t), wk = weekOf(w), fo = focusOf(w), ph = phaseOf(w) || phaseOf(add(w, 6));
    var ev = events(), ls = lessons(), hw = hwByDay(), c = C();
    var rows = '';
    for (var i = 0; i < 7; i++) {
      var d = add(w, i), pl = c.days[d], bits = [];
      if (pl && (pl.blocks || []).length) bits.push('<b>Practice' + (pl.time ? ' ' + E(clock(pl.time)) : '') + '</b> · ' + pl.blocks.slice(0, 3).map(function (b) { return E(b.t); }).join(', ') + (pl.blocks.length > 3 ? '…' : ''));
      (ev[d] || []).forEach(function (e) { bits.push(E((e.e || '') + ' ' + e.t) + (e.time ? ' · ' + E(e.time) : '')); });
      if (hw[d]) bits.push(Object.keys(hw[d]).length + ' homework drill' + (Object.keys(hw[d]).length === 1 ? '' : 's'));
      (ls[d] || []).forEach(function (L) { bits.push(L.k === 'quiz' ? 'History quiz' : 'Lesson: ' + E(L.t)); });
      rows += '<button class="zc-gl' + (d === t ? ' td' : '') + '" data-zc="day:' + d + '"><span class="zc-gd"><small>' + DN[i] + '</small><b>' + (+d.slice(8)) + '</b></span><span class="zc-gb">' + (bits.length ? bits.join('<br>') : '<em>' + (canEdit() && d >= t ? 'Tap to plan' : 'Nothing planned') + '</em>') + '</span></button>';
    }
    var head = '<div class="zc-gh"><button class="zc-nav" data-zc="wk:-7" aria-label="Previous week">‹</button><div><small>' + (ph ? E(ph.n) : 'Week of') + '</small><b>' + (wk.theme ? E(wk.theme) : 'Week of ' + short(w)) + '</b>' +
      (fo.f.length ? '<span class="zc-chips sm">' + fo.f.map(function (k) { return '<i style="--c:' + catCol(k) + '">' + E(catName(k)) + '</i>'; }).join('') + '</span>' : '') +
      (wk.goal ? '<p>Goal: ' + E(wk.goal) + '</p>' : '') + '</div><button class="zc-nav" data-zc="wk:7" aria-label="Next week">›</button></div>';
    return zBoard('Week at a glance', short(w) + ' – ' + short(add(w, 6)), head + rows + (canEdit() ? '<button class="zc-btn" data-zc="week:' + w + '">Theme and plan this week</button>' : ''));
  }

  function phasesBoard() {
    var c = C(), t = today();
    var list = c.phases.slice().sort(function (a, b) { return (a.start || '') < (b.start || '') ? -1 : 1; });
    var body = list.length ? list.map(function (p) {
      var now = p.start <= t && t <= p.end, wks = p.start && p.end ? Math.round((D0(p.end) - D0(p.start) + 864e5) / 6048e5) : 0;
      return '<button class="zc-ph' + (now ? ' now' : '') + '" data-zc="phase:' + p.id + '" style="--pc:' + p.col + '"><i></i><span><small>' + (p.start ? short(p.start) + ' – ' + short(p.end) + ' · ' + wks + ' wk' + (wks === 1 ? '' : 's') : 'Set the dates') + (now ? ' · now' : '') + '</small><b>' + E(p.n || 'Untitled phase') + '</b>' +
        ((p.focus || []).length ? '<span class="zc-chips sm">' + p.focus.map(function (k) { return '<i style="--c:' + catCol(k) + '">' + E(catName(k)) + '</i>'; }).join('') + '</span>' : '') +
        (p.goals ? '<em>' + E(p.goals).replace(/\n/g, '<br>') + '</em>' : '') + '</span><span class="arr">›</span></button>';
    }).join('') : '<p class="zc-empty">Break the season into phases, like <b>Winter: arm strength and mechanics</b> or <b>Spring: game ready</b>. Each phase sets the focus for its weeks.</p>';
    return zBoard('Development plan', list.length + ' phase' + (list.length === 1 ? '' : 's'), body + (canEdit() ? '<button class="zc-btn" data-zc="phase:new">+ Add a phase</button>' : ''));
  }

  function histBoard() {
    if (!window.BPH || !BPH.on()) return '';
    var P = BPH.plan();
    return zBoard('History lessons', 'Road to Cooperstown',
      '<div class="zc-hist"><img src="' + I + 'museum.png" alt=""><span><b>' + (P.trip ? 'Through ' + long(P.trip) : 'No Cooperstown date yet') + '</b><small>Starts ' + short(P.start) + ' · lessons ' + P.days.map(function (d) { return DN[d - 1]; }).join(', ') + ' · quiz ' + DN[P.quiz - 1] + (P.sample ? ' · sample dates' : '') + '</small></span></div>' +
      (canEdit() ? '<button class="zc-btn" data-zc="hist">Change lesson days and dates</button>' : ''));
  }

  window.zCalHTML = function () {
    if (!CC.m) CC.m = today().slice(0, 7);
    return '<p class="zc-own"><img src="' + I + (canEdit() ? 'cat/star.png' : 'binder.png') + '" alt="">' + ownerLine() + '</p>' + grid() + glance() + phasesBoard() + histBoard();
  };

  /* ---------- sheets ---------- */
  function box() {
    var b = document.getElementById('zcsheet');
    if (!b) { b = document.createElement('div'); b.id = 'zcsheet'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true'); document.body.appendChild(b); }
    return b;
  }
  function open(sh) { CC.sh = sh; if (sh.k === 'day' && (!CC.hw || CC.hw.d !== sh.d)) CC.hw = { d: sh.d, ids: [], who: 'all', sel: [], mode: 'do', reps: '', note: '', due: sh.d }; draw(true); }
  function close() { CC.sh = null; var b = document.getElementById('zcsheet'); if (b) { b.className = ''; b.innerHTML = ''; } document.documentElement.classList.remove('zc-lock'); }
  function draw(top) {
    var b = box(), sh = CC.sh; if (!sh) return close();
    var sc = b.querySelector('.zc-sb'), y = sc ? sc.scrollTop : 0;
    var h = sh.k === 'day' ? daySheet(sh.d) : sh.k === 'week' ? weekSheet(sh.m) : sh.k === 'phase' ? phaseSheet(sh.id) : sh.k === 'hist' ? histSheet() : '';
    b.className = 'on'; document.documentElement.classList.add('zc-lock');
    b.innerHTML = '<div class="zc-bg" data-zc="close"></div><div class="zc-sh"><button class="zc-x" data-zc="close" aria-label="Close">✕</button><div class="zc-sb">' + h + '</div></div>';
    var s2 = b.querySelector('.zc-sb'); if (s2) s2.scrollTop = top ? 0 : y;
  }
  function refresh() { draw(); safe(function () { render(); }); }

  function chips(sel, act, on) {
    return '<div class="zc-chips">' + (typeof CATS !== 'undefined' ? CATS : []).map(function (c) {
      var o = sel.indexOf(c.k) >= 0;
      return '<button class="' + (o ? 'on' : '') + '" style="--c:' + c.c + '" ' + (on ? 'data-zc="' + act + ':' + c.k + '"' : 'disabled') + ' aria-pressed="' + o + '">' + E(c.n) + '</button>';
    }).join('') + '</div>';
  }
  function fld(lbl, inner) { return '<label class="zc-f"><span>' + lbl + '</span>' + inner + '</label>'; }
  function drillSelect(attr, focus, ph) {
    if (typeof D === 'undefined') return '';
    var groups = (focus || []).concat((typeof CATS !== 'undefined' ? CATS : []).map(function (c) { return c.k; }).filter(function (k) { return (focus || []).indexOf(k) < 0; }));
    return '<select ' + attr + '><option value="">' + (ph || 'Add a drill…') + '</option>' +
      groups.map(function (k) {
        var L = D.filter(function (x) { return x.c === k; }); if (!L.length) return '';
        return '<optgroup label="' + ((focus || []).indexOf(k) >= 0 ? '★ ' : '') + E(catName(k)) + '">' + L.map(function (x) { return '<option value="' + x.id + '">' + E(x.n) + (x.t ? ' (' + x.t + ' min)' : '') + '</option>'; }).join('') + '</optgroup>';
      }).join('') +
      (typeof GD !== 'undefined' && GD.length ? '<optgroup label="App games">' + GD.map(function (x) { return '<option value="' + x.id + '">' + E(x.n) + '</option>'; }).join('') + '</optgroup>' : '') + '</select>';
  }
  function clock(t) {
    var m = String(t || '').match(/^(\d\d):(\d\d)/); if (!m) return t || '';
    var h = +m[1], ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return h + ':' + m[2] + ' ' + ap;
  }
  function plus(t, min) {
    var m = String(t || '').match(/^(\d\d):(\d\d)/); if (!m) return '';
    var x = +m[1] * 60 + +m[2] + min; x = ((x % 1440) + 1440) % 1440;
    return clock(('0' + Math.floor(x / 60)).slice(-2) + ':' + ('0' + x % 60).slice(-2));
  }

  /* --- a day: practice plan + homework --- */
  function daySheet(d) {
    var ed = canEdit(), t = today(), c = C(), w = mon(d), wk = weekOf(w), fo = focusOf(w), ph = phaseOf(d);
    var pl = c.days[d] || {}, bl = pl.blocks || [], ev = events()[d] || [], ls = lessons()[d] || [], hw = hwByDay()[d] || {};
    var tot = bl.reduce(function (a, b) { return a + (+b.min || 0); }, 0);
    var h = '<header class="zc-hd"><small>' + (ph ? E(ph.n) + ' · ' : '') + (wk.theme ? 'Week: ' + E(wk.theme) : 'Week of ' + short(w)) + '</small><h2>' + long(d) + '</h2>' +
      (fo.f.length ? '<span class="zc-chips sm">' + fo.f.map(function (k) { return '<i style="--c:' + catCol(k) + '">' + E(catName(k)) + '</i>'; }).join('') + '</span>' : '') +
      '<div class="zc-dnav"><button data-zc="dgo:-1">‹ ' + short(add(d, -1)) + '</button><button data-zc="dgo:1">' + short(add(d, 1)) + ' ›</button></div></header>';

    if (ev.length || ls.length) h += '<div class="zc-card">' + ev.map(function (e) { return '<div class="zc-li"><img src="' + I + 'scoreboard.png" alt=""><span><b>' + E((e.e || '') + ' ' + e.t) + '</b><small>' + E([e.time, e.at].filter(Boolean).join(' · ')) + '</small></span></div>'; }).join('') +
      ls.map(function (L) { return '<div class="zc-li"><img src="' + I + 'museum.png" alt=""><span><b>' + (L.k === 'quiz' ? E(L.t) : 'History lesson: ' + E(L.t)) + '</b><small>' + (L.k === 'quiz' ? 'Players unlock a time capsule with 2 of 3' : E(L.yr || '') + (L.rev ? ' · review' : '')) + '</small></span></div>'; }).join('') + '</div>';

    /* practice plan */
    h += '<h3 class="zc-h3">Practice plan' + (bl.length ? ' <small>' + tot + ' min</small>' : '') + '</h3>';
    if (ed) {
      h += '<div class="zc-card"><div class="zc-two">' + fld('Starts', '<input type="time" data-zf="time" value="' + E(pl.time || '') + '">') + fld('Where', '<input data-zf="where" placeholder="Legacy Center, field 2…" value="' + E(pl.where || '') + '">') + '</div>' +
        fld('Focus for today', '<input data-zf="note" placeholder="' + (wk.theme ? 'e.g. ' + E(wk.theme) : 'What this practice is about') + '" value="' + E(pl.note || '') + '">') + '</div>';
    } else if (pl.time || pl.where || pl.note) h += '<p class="zc-sub">' + E([clock(pl.time), pl.where].filter(Boolean).join(' · ')) + (pl.note ? '<br><b>' + E(pl.note) + '</b>' : '') + '</p>';
    var run = 0;
    h += '<ol class="zc-blocks">' + bl.map(function (b, i) {
      var at = pl.time ? plus(pl.time, run) : ''; run += +b.min || 0;
      var dr = b.dr && typeof DR !== 'undefined' ? DR[b.dr] : null;
      return '<li style="--c:' + (dr ? catCol(dr.c) : '#ffd35a') + '"><span class="zc-bt">' + (at ? '<small>' + at + '</small>' : '') + (ed ? '<input type="number" inputmode="numeric" min="0" max="240" data-zb="min:' + i + '" value="' + (+b.min || 0) + '" aria-label="Minutes">' : '<b>' + (+b.min || 0) + '</b>') + '<small>min</small></span>' +
        '<span class="zc-bm">' + (ed ? '<input data-zb="t:' + i + '" value="' + E(b.t) + '" aria-label="Block">' : '<b>' + E(b.t) + '</b>') +
        (dr ? '<button class="zc-lnk" data-a="drill:' + dr.id + '">' + E(dr.n) + ' · see drill ›</button>' : '') +
        (ed ? '<input class="zc-bn" data-zb="note:' + i + '" placeholder="Notes, groups, coaches…" value="' + E(b.note || '') + '">' : b.note ? '<small>' + E(b.note) + '</small>' : '') + '</span>' +
        (ed ? '<span class="zc-bx"><button data-zc="bup:' + i + '" aria-label="Move up" ' + (i ? '' : 'disabled') + '>▲</button><button data-zc="bdn:' + i + '" aria-label="Move down" ' + (i < bl.length - 1 ? '' : 'disabled') + '>▼</button><button data-zc="bdel:' + i + '" aria-label="Remove">✕</button></span>' : '') + '</li>';
    }).join('') + '</ol>';
    if (!bl.length && !ed) h += '<p class="zc-empty">No practice plan for this day.</p>';
    if (ed) {
      h += '<div class="zc-quick">' + QUICK.map(function (q, i) { return '<button data-zc="bq:' + i + '">+ ' + E(q[0]) + '</button>'; }).join('') + '<button data-zc="bq:-1">+ Blank block</button></div>' +
        fld('Add a drill to the plan', drillSelect('data-zf="bdr"', fo.f, 'Pick a drill (week focus first)…'));
      var prev = Object.keys(c.days).filter(function (x) { return x < d && (c.days[x].blocks || []).length; }).sort().pop();
      h += '<div class="zc-acts">' + (prev && !bl.length ? '<button class="zc-btn sm" data-zc="pcopy:' + prev + '">Copy plan from ' + short(prev) + '</button>' : '') +
        (bl.length ? '<label class="zc-btn sm zc-copy">Copy this plan to…<input type="date" data-zf="pto" min="' + t + '"></label><button class="zc-btn sm warn" data-zc="pclear">Clear plan</button>' : '') + '</div>';
    }

    /* homework for the day */
    var ks = Object.keys(hw);
    h += '<h3 class="zc-h3">Homework for this day' + (ks.length ? ' <small>' + ks.length + ' drill' + (ks.length === 1 ? '' : 's') + '</small>' : '') + '</h3>';
    var MO = { watch: 'Watch', do: 'Watch + do it', video: 'Do it + send a video' };
    h += ks.length ? '<div class="zc-card">' + ks.map(function (k) {
      var x = hw[k], dr = typeof DR !== 'undefined' && DR[x.id];
      return '<div class="zc-li hw" style="--c:' + (dr ? catCol(dr.c) : '#ffd35a') + '">' + (dr ? '<img src="' + I + 'cat/' + (({ game: 'star' })[dr.c] || dr.c) + '.png" alt="" onerror="this.src=\'' + I + 'cat/star.png\'">' : '') +
        '<span><b>' + E(drillName(x.id)) + '</b><small>' + MO[x.mode] + ' · ' + x.n + ' player' + (x.n === 1 ? '' : 's') + ' · ' + x.done + ' done</small></span>' +
        (ed && x.who.length ? '<button class="zc-mini" data-zc="hwx:' + k + '" aria-label="Take back ' + E(drillName(x.id)) + '">Take back</button>' : '') + '</div>';
    }).join('') + '</div>' : '<p class="zc-empty">No homework lands on this day yet.</p>';

    if (ed && d >= t) {
      var f = CC.hw, sug = (typeof D !== 'undefined' ? D : []).filter(function (x) { return fo.f.indexOf(x.c) >= 0 && f.ids.indexOf(x.id) < 0 && !hw[x.id + '|do'] && !hw[x.id + '|watch'] && !hw[x.id + '|video']; }).slice(0, 6);
      h += '<div class="zc-card zc-give"><b class="zc-gt">Give out homework for ' + short(d) + '</b>' +
        (f.ids.length ? '<div class="zc-picked">' + f.ids.map(function (x) { return '<button data-zc="hrm:' + x + '" style="--c:' + catCol(DR[x] && DR[x].c) + '">' + E(drillName(x)) + ' ✕</button>'; }).join('') + '</div>' : '') +
        (sug.length ? '<small class="zc-lbl">From this week\'s focus</small><div class="zc-sug">' + sug.map(function (x) { return '<button data-zc="hadd:' + x.id + '" style="--c:' + catCol(x.c) + '">+ ' + E(x.n) + '</button>'; }).join('') + '</div>' : '') +
        fld('Or pick any drill', drillSelect('data-zf="hdr"', fo.f, 'Add a drill…')) +
        '<small class="zc-lbl">What they do</small><div class="zc-seg">' + [['watch', 'Watch'], ['do', 'Watch + do it'], ['video', 'Send a video']].map(function (m) { return '<button class="' + (f.mode === m[0] ? 'on' : '') + '" data-zc="hmode:' + m[0] + '">' + m[1] + '</button>'; }).join('') + '</div>' +
        '<small class="zc-lbl">Who</small><div class="zc-seg"><button class="' + (f.who === 'all' ? 'on' : '') + '" data-zc="hwho:all">Everyone</button><button class="' + (f.who === 'pick' ? 'on' : '') + '" data-zc="hwho:pick">Pick players</button></div>' +
        (f.who === 'pick' ? '<div class="zc-pl">' + (S.players || []).filter(function (p) { return !p.tmp; }).map(function (p) { return '<button class="' + (f.sel.indexOf(p.id) >= 0 ? 'on' : '') + '" data-zc="hsel:' + p.id + '" style="--c:' + p.col + '"><i>' + E(p.num) + '</i>' + E(p.n) + '</button>'; }).join('') + '</div>' : '') +
        '<div class="zc-two">' + fld('Reps / time', '<input data-zh="reps" placeholder="3 x 10" value="' + E(f.reps) + '">') + fld('Due', '<input type="date" data-zh="due" min="' + d + '" value="' + E(f.due || d) + '">') + '</div>' +
        fld('Note to players', '<input data-zh="note" placeholder="' + (wk.theme ? E(wk.theme) + ' week!' : 'Optional') + '" value="' + E(f.note) + '">') +
        '<p class="zc-sub">Shows up on their Home screen on ' + short(d) + '.</p>' +
        '<button class="zc-btn go" data-zc="hsend" ' + (f.ids.length && (f.who === 'all' || f.sel.length) ? '' : 'disabled') + '>' + (f.ids.length ? 'Send ' + f.ids.length + ' drill' + (f.ids.length === 1 ? '' : 's') + ' to ' + (f.who === 'all' ? 'everyone' : f.sel.length + ' player' + (f.sel.length === 1 ? '' : 's')) : 'Pick a drill to send') + '</button></div>';
    } else if (ed) h += '<p class="zc-sub">This day has passed. Pick today or a later day to give out homework.</p>';
    return h;
  }

  /* --- a week: theme, focus, goal --- */
  function weekSheet(m) {
    var ed = canEdit(), wk = weekOf(m), ph = phaseOf(m) || phaseOf(add(m, 6)), fo = focusOf(m), hw = hwByDay(), c = C();
    var h = '<header class="zc-hd"><small>' + (ph ? E(ph.n) : 'Week') + '</small><h2>Week of ' + short(m) + '</h2><div class="zc-dnav"><button data-zc="wgo:-7">‹ Last week</button><button data-zc="wgo:7">Next week ›</button></div></header>';
    if (ed) {
      h += '<div class="zc-card">' + fld('Theme', '<input data-zw="theme" placeholder="Glove week, Get on top of the ball…" value="' + E(wk.theme || '') + '">') +
        '<small class="zc-lbl">Focus' + (fo.from === 'phase' ? ' <em>(from ' + E(ph.n) + ' until you pick)</em>' : '') + '</small>' + chips(wk.focus || [], 'wf', true) +
        fld('Goal for the week', '<input data-zw="goal" placeholder="Every player fields 50 clean ground balls" value="' + E(wk.goal || '') + '">') +
        fld('Notes', '<textarea data-zw="notes" rows="3" placeholder="Talking points, equipment, who to watch…">' + E(wk.notes || '') + '</textarea>') + '</div>';
    } else {
      h += '<div class="zc-card"><b class="zc-gt">' + (wk.theme ? E(wk.theme) : 'No theme yet') + '</b>' + (fo.f.length ? '<span class="zc-chips sm">' + fo.f.map(function (k) { return '<i style="--c:' + catCol(k) + '">' + E(catName(k)) + '</i>'; }).join('') + '</span>' : '') +
        (wk.goal ? '<p class="zc-sub">Goal: ' + E(wk.goal) + '</p>' : '') + (wk.notes ? '<p class="zc-sub">' + E(wk.notes).replace(/\n/g, '<br>') + '</p>' : '') + '</div>';
    }
    h += '<h3 class="zc-h3">Days</h3><div class="zc-card">';
    for (var i = 0; i < 7; i++) {
      var d = add(m, i), pl = c.days[d], n = hw[d] ? Object.keys(hw[d]).length : 0;
      h += '<button class="zc-li btn" data-zc="day:' + d + '"><b class="zc-dd">' + DN[i] + '<small>' + (+d.slice(8)) + '</small></b><span><b>' + (pl && (pl.blocks || []).length ? 'Practice' + (pl.time ? ' ' + E(clock(pl.time)) : '') + ' · ' + pl.blocks.reduce(function (a, b) { return a + (+b.min || 0); }, 0) + ' min' : '<em>No practice plan</em>') + '</b><small>' + (n ? n + ' homework drill' + (n === 1 ? '' : 's') : 'No homework') + '</small></span><span class="arr">›</span></button>';
    }
    return h + '</div>';
  }

  /* --- a phase of the development plan --- */
  function phaseSheet(pid) {
    var ed = canEdit(), p = C().phases.filter(function (x) { return x.id === pid; })[0]; if (!p) return '';
    var h = '<header class="zc-hd"><small>Development plan</small><h2>' + E(p.n || 'New phase') + '</h2></header>';
    if (!ed) return h + '<div class="zc-card"><p class="zc-sub">' + (p.start ? short(p.start) + ' – ' + short(p.end) : '') + '</p>' + chips(p.focus || [], '', false) + (p.goals ? '<p class="zc-sub">' + E(p.goals).replace(/\n/g, '<br>') + '</p>' : '') + '</div>';
    return h + '<div class="zc-card">' + fld('Name', '<input data-zp="n" placeholder="Winter: arm strength and mechanics" value="' + E(p.n || '') + '">') +
      '<div class="zc-two">' + fld('Starts', '<input type="date" data-zp="start" value="' + E(p.start || '') + '">') + fld('Ends', '<input type="date" data-zp="end" min="' + E(p.start || '') + '" value="' + E(p.end || '') + '">') + '</div>' +
      '<small class="zc-lbl">Focus (each week uses this until you set its own)</small>' + chips(p.focus || [], 'pf', true) +
      fld('Goals', '<textarea data-zp="goals" rows="4" placeholder="One per line: Throw 60 ft on a line, Field position chosen…">' + E(p.goals || '') + '</textarea>') +
      '<small class="zc-lbl">Color</small><div class="zc-cols">' + COLS.map(function (c) { return '<button class="' + (p.col === c ? 'on' : '') + '" style="--c:' + c + '" data-zc="pcol:' + c + '" aria-label="Color"></button>'; }).join('') + '</div></div>' +
      '<div class="zc-acts"><button class="zc-btn go" data-zc="close">Done</button><button class="zc-btn sm warn" data-zc="pdel">Delete phase</button></div>';
  }

  /* --- history lesson settings --- */
  function histSheet() {
    var P = BPH.plan(), d = CC.hd || (CC.hd = { start: P.start, trip: P.trip, days: P.days.slice(), quiz: P.quiz });
    return '<header class="zc-hd"><small>Road to Cooperstown</small><h2>History lessons</h2></header><div class="zc-card">' +
      '<div class="zc-two">' + fld('Lessons start', '<input type="date" data-zl="start" value="' + E(d.start) + '">') + fld('Cooperstown', '<input type="date" data-zl="trip" value="' + E(d.trip) + '">') + '</div>' +
      '<small class="zc-lbl">Lesson days (pick 3)</small><div class="zc-seg w7">' + DN.map(function (n, i) { return '<button class="' + (d.days.indexOf(i + 1) >= 0 ? 'on' : '') + '" data-zc="ld:' + (i + 1) + '">' + n + '</button>'; }).join('') + '</div>' +
      '<small class="zc-lbl">Quiz day</small><div class="zc-seg w7">' + DN.map(function (n, i) { return '<button class="' + (d.quiz === i + 1 ? 'on' : '') + '" data-zc="lq:' + (i + 1) + '">' + n + '</button>'; }).join('') + '</div>' +
      '<p class="zc-sub">3 lessons a week on different days, a quiz at the end of the week. Lessons show on the calendar and on players\' Home screens.</p>' +
      '<button class="zc-btn go" data-zc="lsave" ' + (d.days.length === 3 && d.trip ? '' : 'disabled') + '>Save lesson calendar</button></div>';
  }

  /* ---------- actions ---------- */
  function dayPlan(d, make) { var c = C(); if (!c.days[d] && make) c.days[d] = { blocks: [] }; var p = c.days[d]; if (p) p.blocks = p.blocks || []; return p; }
  function tidyDay(d) { var c = C(), p = c.days[d]; if (p && !(p.blocks || []).length && !p.time && !p.where && !p.note) delete c.days[d]; }
  function week(m) { var c = C(); return c.weeks[m] || (c.weeks[m] = {}); }
  function tidyWeek(m) { var c = C(), w = c.weeks[m]; if (w && !w.theme && !(w.focus || []).length && !w.goal && !w.notes) delete c.weeks[m]; }
  function phase(pid) { return C().phases.filter(function (x) { return x.id === pid; })[0]; }
  function tog(a, v) { var i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else a.push(v); return a; }

  function sendHw() {
    var f = CC.hw, t = today(), d = f.d; if (!f || !f.ids.length || d < t) return;
    var ids = f.who === 'all' ? (S.players || []).filter(function (p) { return !p.tmp; }).map(function (p) { return p.id; }) : f.sel.slice();
    if (!ids.length) return;
    var due = f.due && f.due >= d ? f.due : d, n = 0, skip = 0;
    ids.forEach(function (pid) {
      var p = P(pid); if (!p) return; p.hw = p.hw || [];
      f.ids.forEach(function (x) {
        var dr = DR[x]; if (!dr) return;
        if (safe(function () { return isPhys(dr) && busyOn(p, d).length; }, false)) { skip++; return; }
        p.hw.push({ id: x, reps: f.reps.trim(), note: f.note.trim(), due: due, on: d > t ? d : '', at: t, done: '', mode: f.mode });
        n++;
      });
    });
    commit();
    safe(function () { toast('Sent ' + f.ids.length + ' drill' + (f.ids.length === 1 ? '' : 's') + ' for ' + short(d) + (skip ? ' · ' + skip + ' skipped (other sport that day)' : '')); });
    CC.hw = { d: d, ids: [], who: f.who, sel: f.sel, mode: f.mode, reps: '', note: '', due: d };
    refresh();
  }
  /* homework set for today has no "on" date, so it shows right away; for later days it waits until that day */

  function act(k, v, el) {
    var sh = CC.sh, ed = canEdit();
    if (k === 'close') { close(); safe(function () { render(); }); return; }
    if (k === 'mon') { var d = D0((CC.m || today().slice(0, 7)) + '-01'); d.setMonth(d.getMonth() + +v); CC.m = iso(d).slice(0, 7); render(); return; }
    if (k === 'wk') { CC.wk = add(CC.wk || mon(today()), +v); render(); return; }
    if (k === 'day') { CC.wk = mon(v); open({ k: 'day', d: v }); return; }
    if (k === 'dgo') { var nd = add(sh.d, +v); CC.wk = mon(nd); open({ k: 'day', d: nd }); return; }
    if (k === 'week') { CC.wk = v; open({ k: 'week', m: v }); return; }
    if (k === 'wgo') { var nw = add(sh.m, +v); CC.wk = nw; open({ k: 'week', m: nw }); return; }
    if (k === 'phase') {
      if (v === 'new') { if (!ed) return; var t = today(), last = C().phases.map(function (p) { return p.end; }).filter(Boolean).sort().pop(), s0 = last && last >= t ? add(last, 1) : mon(t);
        var p = { id: id(), n: '', start: s0, end: add(s0, 7 * 6 - 1), focus: [], goals: '', col: COLS[C().phases.length % COLS.length] }; C().phases.push(p); commit(); v = p.id; }
      open({ k: 'phase', id: v }); return;
    }
    if (k === 'hist') { CC.hd = null; open({ k: 'hist' }); return; }
    if (!ed) return;
    /* everything below changes the plan: owner only */
    if (k === 'wf') { var w = week(sh.m); w.focus = w.focus || []; tog(w.focus, v); tidyWeek(sh.m); commit(); refresh(); return; }
    if (k === 'pf') { var ph = phase(sh.id); ph.focus = ph.focus || []; tog(ph.focus, v); commit(); refresh(); return; }
    if (k === 'pcol') { phase(sh.id).col = v; commit(); refresh(); return; }
    if (k === 'pdel') { if (CC.del !== sh.id) { CC.del = sh.id; el.textContent = 'Tap again to delete'; el.classList.add('arm'); return; } CC.del = null; C().phases = C().phases.filter(function (x) { return x.id !== sh.id; }); commit(); close(); render(); return; }
    if (k === 'bq') { var pl = dayPlan(sh.d, true), q = +v >= 0 ? QUICK[+v] : ['New block', 10]; pl.blocks.push({ id: id(), min: q[1], t: q[0], note: '' }); commit(); refresh(); return; }
    if (k === 'bdel' || k === 'bup' || k === 'bdn') {
      var b = dayPlan(sh.d).blocks, i = +v;
      if (k === 'bdel') b.splice(i, 1); else { var j = k === 'bup' ? i - 1 : i + 1; if (j < 0 || j >= b.length) return; var x = b[i]; b[i] = b[j]; b[j] = x; }
      tidyDay(sh.d); commit(); refresh(); return;
    }
    if (k === 'pcopy') { var src = C().days[v]; if (!src) return; C().days[sh.d] = JSON.parse(JSON.stringify(src)); C().days[sh.d].blocks.forEach(function (b) { b.id = id(); }); commit(); refresh(); safe(function () { toast('Copied the ' + short(v) + ' plan'); }); return; }
    if (k === 'pclear') { delete C().days[sh.d]; commit(); refresh(); return; }
    if (k === 'hadd') { if (CC.hw.ids.indexOf(v) < 0) CC.hw.ids.push(v); draw(); return; }
    if (k === 'hrm') { CC.hw.ids = CC.hw.ids.filter(function (x) { return x !== v; }); draw(); return; }
    if (k === 'hmode') { CC.hw.mode = v; draw(); return; }
    if (k === 'hwho') { CC.hw.who = v; draw(); return; }
    if (k === 'hsel') { tog(CC.hw.sel, v); draw(); return; }
    if (k === 'hsend') { sendHw(); return; }
    if (k === 'hwx') {
      var g = (hwByDay()[sh.d] || {})[v]; if (!g) return;
      g.who.forEach(function (w2) { safe(function () { hwRemove(w2[0], [w2[1]]); }); });
      commit(); setTimeout(refresh, 50); safe(function () { toast('Took back ' + drillName(g.id) + ' from ' + g.who.length + ' player' + (g.who.length === 1 ? '' : 's')); }); return;
    }
    if (k === 'ld') { var hd = CC.hd; tog(hd.days, +v); if (hd.days.length > 3) hd.days.shift(); hd.days.sort(); draw(); return; }
    if (k === 'lq') { CC.hd.quiz = +v; draw(); return; }
    if (k === 'lsave') {
      var H = CC.hd; if (H.days.length !== 3 || !H.trip) return;
      BPH.setPlan({ start: H.start, trip: H.trip, days: H.days, quiz: H.quiz }); commit(); CC.hd = null; close(); render();
      safe(function () { toast('Lesson calendar saved'); }); return;
    }
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-zc]'); if (!b || b.disabled) return;
    if (!safe(function () { return isCoach(); }, false)) return;
    e.preventDefault();
    var a = b.dataset.zc.split(':'); act(a[0], a.slice(1).join(':'), b);
  });
  /* drill links inside the sheet open the drill page on top */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#zcsheet [data-a^="drill:"]'); if (b) { close(); }
  }, true);

  /* text fields save when they lose focus (no re-render while typing) */
  document.addEventListener('change', function (e) {
    var el = e.target, sh = CC.sh; if (!sh || !el.closest || !el.closest('#zcsheet')) return;
    var ds = el.dataset, v = el.value;
    if (ds.zh) { CC.hw[ds.zh] = v; return; }
    if (ds.zl) { CC.hd[ds.zl] = v; draw(); return; }
    if (!canEdit()) return;
    if (ds.zf === 'hdr') { if (v && CC.hw.ids.indexOf(v) < 0) CC.hw.ids.push(v); draw(); return; }
    if (ds.zf === 'bdr') { var x = DR[v]; if (x) { dayPlan(sh.d, true).blocks.push({ id: id(), min: x.t || 10, t: x.n, dr: x.id, note: '' }); commit(); refresh(); } return; }
    if (ds.zf === 'pto') {
      if (!v || v === sh.d) return; var src = C().days[sh.d]; if (!src) return;
      C().days[v] = JSON.parse(JSON.stringify(src)); C().days[v].blocks.forEach(function (b) { b.id = id(); }); commit(); refresh();
      safe(function () { toast('Copied to ' + short(v)); }); return;
    }
    if (ds.zf) { dayPlan(sh.d, true)[ds.zf] = v.trim(); tidyDay(sh.d); commit(); refresh(); return; }
    if (ds.zb) { var p = ds.zb.split(':'), bl = dayPlan(sh.d).blocks[+p[1]]; if (!bl) return; bl[p[0]] = p[0] === 'min' ? Math.max(0, Math.min(240, +v || 0)) : v.trim(); commit(); refresh(); return; }
    if (ds.zw) { week(sh.m)[ds.zw] = v.trim(); tidyWeek(sh.m); commit(); refresh(); return; }
    if (ds.zp) {
      var ph = phase(sh.id); ph[ds.zp] = v.trim();
      if (ph.start && ph.end && ph.end < ph.start) ph.end = ph.start;
      commit(); refresh(); return;
    }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && CC.sh) { close(); safe(function () { render(); }); } });

  /* ---------- the calendar travels with the team save (online: coach writes, everyone else can't) ---------- */
  safe(function () {
    var td = teamDoc; teamDoc = function () { var d = td(); d.cal = S.cal || null; d.hist = S.hist || null; return d; };
    var tdo = teamDocOf; teamDocOf = function (b) { var d = tdo(b); d.cal = (b && b.cal) || null; d.hist = (b && b.hist) || null; return d; };
    var ap = applyServer; applyServer = function (r) {
      var T = (r && r.team) || {}, x = ap(r);
      try {
        if (S && S.who === 'coach') { S.cal = T.cal || null; S.hist = T.hist || null; if (T.team) netLast = JSON.stringify(teamDocOf(S)); }
        else if (S) { S.hist = T.hist || null; } /* players need the lesson dates, never the coach's calendar */
      } catch (e) {}
      return x;
    };
  });
  /* leaving Coach's View closes any open sheet */
  safe(function () {
    var r0 = render; render = function () { r0(); if (CC.sh && !(isCoach() && view === 'team' && window._ct === 'cal')) close(); };
  });
})();
