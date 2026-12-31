/* Team chat (rooms Dec 17, safety Dec 19, new design Dec 31, 2026).
   A Messages list, then one chat: Announcements (ann: coaches post, everyone reads), Coaches & parents (cp: players
   can't see it) and Everyone (all). Replies, reactions, polls, photos and "Seen by" need supabase/basepaths-chat-joining.sql;
   until that's been run, NEW is false and this uses the older calls (basepaths-chat-safety.sql), without those extras.
   With sample data it's a practice chat whose messages stay on this phone, so every button can be tried. */
(function () {
  var REAL = window.BP_REALNET, CFG = REAL || { url: 'https://test-copy.invalid', key: 'off' };
  var $ = function (id) { return document.getElementById(id); }, H = document.documentElement;
  function ls(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function J(k) { try { return JSON.parse(ls(k) || 'null'); } catch (e) { return null; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var tok = [ls('dz-token'), ls('dz-mirror-tok')].filter(function (t) { return /^[0-9a-f]{24,}$/i.test(t || ''); })[0] || null, DEMO = !REAL && window.BP_TEST;
  var team = J('dugout12u-v3') || {}, who = team.who, role = !who ? '' : who === 'coach' ? 'coach' : who === 'parent' ? 'parent' : 'player';
  var NAME = { ann: 'Announcements', cp: 'Coaches & parents', all: 'Everyone' }, EMO = ['👍', '❤', '😂', '⚾', '🔥', '🙏'];
  var PH = { ann: 'Write an announcement', cp: 'Message coaches and parents', all: 'Message the whole team' };
  var M = [], R = [], last = 0, me = null, people = 0, busy = false, room = '', reply = null, NEW = true, SAFE = false, IMG = {}, sig = '', opener = null;
  var box = $('msgs'), tx = $('tx'), foot = $('foot'), bar = $('bar'), sh = $('sh'), flag = $('flag'), rev = $('rev'), hid = $('hid');
  function say(s) { var t = $('toast'); t.textContent = s; t.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(function () { t.classList.remove('on'); }, 3000); }
  function svg(p) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>'; }
  var IC = { reply: '<path d="M9 7l-5 5 5 5M4 12h9a7 7 0 0 1 7 7"/>', flag: '<path d="M5 21V4h13l-3 4 3 4H5"/>', hide: '<path d="M4 4l16 16M9.5 5.5A10 10 0 0 1 21 12a14 14 0 0 1-2.5 3.4M6 7.5A14 14 0 0 0 3 12s3 6 9 6a9 9 0 0 0 3.5-.7"/>', del: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', pic: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M4 18l5-4 3 2 4-4 5 5"/>', poll: '<path d="M5 20V10M12 20V4M19 20v-7"/>', two: '<circle cx="9" cy="8" r="3.4"/><path d="M3 20c0-4 2.6-6 6-6s6 2 6 6M16 5a3.4 3.4 0 0 1 0 6.4M17.5 14.4c2.2.7 3.5 2.6 3.5 5.6"/>', all: '<circle cx="12" cy="12" r="9"/><path d="M6 6c3 3 3 9 0 12M18 6c-3 3-3 9 0 12"/>' };
  /* "Pat Smith (Jake)" -> Pat Smith + Jake */
  function nm(by) { var x = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(by || ''); return x ? { n: x[1], r: x[2] } : { n: by || '', r: '' }; }
  var COL = ['#B4472E', '#23587F', '#1F7A63', '#A33B6F', '#7A5A12', '#5B4BB5', '#3F6B2A', '#8B3A3A'];
  function av(by, u) { var w = nm(by).n.split(/\s+/).filter(Boolean), h = 0; String(u || by).split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) >>> 0; }); return '<span class="av" aria-hidden="true" style="background:' + COL[h % COL.length] + '">' + esc(((w[0] || '?')[0] + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase()) + '</span>'; }
  function rav(r) { return '<span class="av lg" aria-hidden="true">' + (r === 'ann' ? '<img src="' + esc((window.ZTC && ZTC.logo) || '../assets/img/team-logo.png') + '" alt="">' : svg(IC[r === 'cp' ? 'two' : 'all'])) + '</span>'; }
  function mineRooms() { return role === 'player' ? ['ann', 'all'] : ['ann', 'cp', 'all']; }

  /* ---- the practice chat (sample data): same calls, saved on this phone ---- */
  var DK = 'bp-demo-chat2';
  function ago(h) { return new Date(Date.now() - h * 36e5).toISOString(); }
  function demo(fn, a) {
    var D = J(DK) || { n: 6, seen: {}, r: [], m: [
      { id: 1, room: 'cp', by: 'Pat Smith (Jake)', uid: 'x1', body: 'Is practice still at 8 Saturday? Which gloves should they bring?', at: ago(26), re: {} },
      { id: 2, room: 'cp', by: 'Coach (Coach)', uid: 'coach', body: 'Yes! Bring both gloves.', at: ago(25), reply: 1, re: { x1: '👍', x2: '👍', x3: '⚾' } },
      { id: 3, room: 'cp', by: 'Dana Reyes (Mia)', uid: 'x2', body: 'Food after practice?', at: ago(3), re: {}, poll: ['Tacos', 'Pizza', 'Heading home'], v: { x1: 0, x2: 0, x3: 1 } },
      { id: 4, room: 'all', by: 'Coach (Coach)', uid: 'coach', body: 'Great work this week, team!', at: ago(20), re: { x1: '🔥' } },
      { id: 5, room: 'ann', by: 'Coach (Coach)', uid: 'coach', body: 'Practice Saturday is at 8 AM. Please be there 15 minutes early, in full gear.', at: ago(2), re: {} }] };
    var uid = role, name = role === 'coach' ? 'Coach (Coach)' : role === 'parent' ? 'You (Parent)' : 'You (Player)', r = a.p_room, t = a.p_body || '';
    function no(m) { return Promise.reject(new Error(m)); }
    function find(id) { return D.m.filter(function (x) { return x.id === id && (!r || x.room === r); })[0]; }
    function out(x) { put(DK, JSON.stringify(D)); return Promise.resolve(x || { ok: true }); }
    if (role === 'player' && r === 'cp') return no('parents_only');
    if (fn === 'dz_chat2_rooms') return out({ rooms: mineRooms().map(function (k) { var L = D.m.filter(function (x) { return x.room === k; }), x = L[L.length - 1] || {}, s = D.seen[uid + k] || 0; return { room: k, by: x.by, mine: x.uid === uid, at: x.at, body: x.body, photo: !!x.img, poll: !!x.poll, new: L.filter(function (y) { return y.id > s && y.uid !== uid; }).length, people: k === 'cp' ? 14 : 26 }; }) });
    if (fn === 'dz_chat2_send') {
      if (r === 'ann' && role !== 'coach') return no('coach_only');
      if (/\b(stupid|idiot)\b/i.test(t + (a.p_poll || []).join(' '))) return no('bad_words');   /* stands in for the server's word filter */
      if (role === 'player' && /(https?:\/\/|www\.|\S+@\S+\.\S+|\d{3}[-. )]*\d{3}[-. ]*\d{4})/.test(t)) return no('no_contact');
      D.m.push({ id: ++D.n, room: r, by: name, uid: uid, body: t || 'Sent a photo', at: new Date().toISOString(), reply: a.p_reply, poll: a.p_poll, v: {}, re: {}, img: a.p_photo }); return out();
    }
    if (fn === 'dz_chat2_react') { var x = find(a.p_id); if (!x) return no('gone'); if (x.re[uid] === a.p_emoji) delete x.re[uid]; else x.re[uid] = a.p_emoji; return out(); }
    if (fn === 'dz_chat2_vote') { var y = find(a.p_id); if (!y) return no('gone'); if (y.v[uid] === a.p_opt) delete y.v[uid]; else y.v[uid] = a.p_opt; return out(); }
    if (fn === 'dz_chat2_photo') { var z = find(a.p_id); return z && z.img ? out({ img: z.img }) : no('gone'); }
    if (fn === 'dz_pchat_del') { D.m = D.m.filter(function (q) { return !(q.id === a.p_id && (q.uid === uid || role === 'coach')); }); return out(); }
    if (fn === 'dz_pchat_report') { var q = find(a.p_id); if (q && !D.r.some(function (w) { return w.msg === q.id; })) D.r.push({ msg: q.id, room: q.room, by: q.by, body: q.body, n: 1, who: name, why: '', there: true }); return out(); }
    if (fn === 'dz_pchat_reports') return out({ reports: D.r });
    if (fn === 'dz_pchat_report_done') { if (a.p_action !== 'keep') D.m = D.m.filter(function (w) { return w.id !== a.p_msg; }); D.r = D.r.filter(function (w) { return w.msg !== a.p_msg; }); return out(); }
    var L = D.m.filter(function (w) { return w.room === r; }); if (L.length) D.seen[uid + r] = L[L.length - 1].id;
    return out({ me: { name: name, coach: role === 'coach', role: role }, safety: 1, people: r === 'cp' ? 14 : 26, reports: role === 'coach' ? D.r.length : 0, msgs: L.filter(function (w) { return w.id > (a.p_after || 0); }).map(function (w) {
      var c = {}, mine = w.uid === uid, b = w.reply && D.m.filter(function (k) { return k.id === w.reply; })[0]; Object.keys(w.re).forEach(function (k) { c[w.re[k]] = c[w.re[k]] || { e: w.re[k], n: 0, me: false }; c[w.re[k]].n++; if (k === uid) c[w.re[k]].me = true; });
      return { id: w.id, by: w.by, u: w.uid, mine: mine, body: w.body, at: w.at, photo: !!w.img, re: w.reply ? (b ? { id: b.id, by: b.by, u: b.uid, body: b.body } : {}) : null, reacts: Object.keys(c).map(function (k) { return c[k]; }),
        poll: w.poll ? { o: w.poll, n: w.poll.map(function (_, i) { return Object.keys(w.v).filter(function (k) { return w.v[k] === i; }).length; }), me: w.v[uid] == null ? null : w.v[uid] } : null, seen: mine ? (Date.now() - new Date(w.at) > 36e5 ? 11 : 0) : null };
    }) });
  }

  async function rpc(fn, args) {
    args = Object.assign({ p_tok: tok }, args || {});
    if (DEMO) return demo(fn, args);
    var r = await fetch(CFG.url + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: CFG.key, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
    var t = await r.text(), j = null; try { j = JSON.parse(t); } catch (e) {}
    if (!r.ok) { var e = new Error((j && j.message) || t || 'error'); e.code = (j && j.code) || r.status; throw e; }
    return j;
  }
  function missing(e) { return e.code === 'PGRST202' || e.code === 404 || /could not find the function/i.test(e.message); }
  /* tell the room's phones (supabase/functions/push; the server reads the message itself) */
  function ping() {
    if (DEMO || !REAL || !tok) return;
    fetch(CFG.url.replace(/\/$/, '') + '/functions/v1/push', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: CFG.key },
      body: JSON.stringify({ action: 'send', tok: tok, kind: 'chat', data: {}, site: /\/bigdawgz-dugout-next\//.test(location.pathname) ? 'test' : 'live' }) }).catch(function () {});
  }
  function stop(msg) { $('list').hidden = true; $('room').hidden = true; foot.hidden = true; $('stop').hidden = false; $('stop').textContent = msg; stop.on = true; H.classList.remove('inroom'); }
  function why(e) {
    var m = e.message || '';
    return /coach_only/.test(m) ? 'Only coaches can post announcements.' : /grownups_only/.test(m) ? 'Only grown-ups can add photos and polls.' : /slow_down/.test(m) ? 'Slow down a little' : /bad_words/.test(m) ? 'Not sent. Keep it clean: that word isn\u2019t allowed in team chat.' : /no_contact/.test(m) ? 'Not sent. Players can\u2019t share phone numbers, emails or links here.' : /muted/.test(m) ? 'A coach paused your chat for now.' : /gone/.test(m) ? 'That message was deleted.' : /bad_photo/.test(m) ? 'That photo didn\u2019t work. Try another one.' : 'That didn\u2019t work. Check your connection.';
  }
  function dayOf(d) { var t = new Date(d); if (t.toDateString() === new Date().toDateString()) return 'Today'; if (t.toDateString() === new Date(Date.now() - 864e5).toDateString()) return 'Yesterday'; return t.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }); }
  function clock(d) { return new Date(d).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); }

  /* ---- the Messages list ---- */
  function drawList() {
    $('rooms').innerHTML = R.map(function (x) {
      var d = x.at ? dayOf(x.at) : '', what = !x.at ? (x.room === 'ann' ? 'Messages from your coach show up here' : 'No messages yet. Say hi') : (x.mine ? 'You' : nm(x.by).n.split(' ')[0]) + ': ' + (x.poll ? 'Poll: ' : '') + x.body;
      return '<button type="button" class="rr' + (x.new ? ' new' : '') + '" data-room="' + x.room + '">' + rav(x.room) + '<span><b>' + esc(NAME[x.room]) + '</b><small>' + esc(what) + '</small></span><em>' + (d === 'Today' ? clock(x.at) : d) + (x.new ? '<i aria-label="' + x.new + ' new">' + (x.new > 99 ? '99+' : x.new) + '</i>' : '') + '</em></button>';
    }).join('');
  }
  async function loadList() {
    if (NEW) try { R = (await rpc('dz_chat2_rooms')).rooms; if (!room) drawList(); return; } catch (e) { if (!missing(e)) return listErr(e); NEW = false; }
    /* the older calls: last message of each chat, and new ones since this phone last looked */
    var L = [], K = mineRooms();
    for (var i = 0; i < K.length; i++) try {
      var r = await rpc('dz_pchat_get', { p_room: K[i] }), ms = r.msgs || [], x = ms[ms.length - 1] || {}, s = +ls(K[i] === 'ann' ? 'bp-ann-seen' : 'bp-chat-seen-' + K[i]);
      if (!s && K[i] !== 'ann' && x.id) put('bp-chat-seen-' + K[i], s = x.id);
      L.push({ room: K[i], by: x.by, mine: x.mine, at: x.at, body: x.body, new: ms.filter(function (m) { return !m.mine && m.id > (s || 0); }).length });
    } catch (e) { if (!/bad_room/.test(e.message) && !(K[i] === 'cp' && /parents_only/.test(e.message))) return listErr(e); }
    R = L; if (!room) drawList();
  }
  function listErr(e) {
    if (/parents_only/.test(e.message)) stop('Ask your coach to approve you on the team first.');
    else if (/signed_out|no_team|not_on_team/.test(e.message)) stop('Sign in to Basepaths, then open the chat from the app.');
    else if (!R.length && !room) $('rooms').innerHTML = '<p class="empty">Can\u2019t reach the chat right now. Check your connection.</p>';
  }
  $('rooms').addEventListener('click', function (e) { var b = e.target.closest('[data-room]'); if (b) { history.pushState({ r: 1 }, '', '#' + b.dataset.room); open(b.dataset.room); } });

  /* ---- one chat ---- */
  function open(r) {
    room = r; M = []; last = 0; busy = false; reply = null; sig = ''; draw.first = true; me = null; tx.value = ''; tx.style.height = '';
    H.classList.add('inroom'); H.classList.toggle('annroom', r === 'ann'); $('list').hidden = true; $('room').hidden = false; $('rules').hidden = r === 'ann'; $('reb').hidden = true; flag.hidden = rev.hidden = hid.hidden = true;
    $('rav').innerHTML = rav(r); $('rname').textContent = NAME[r]; tx.placeholder = PH[r]; tx.setAttribute('aria-label', PH[r]); sub(); foot.hidden = true;
    box.innerHTML = '<p class="empty">Loading\u2026</p>'; pull(true);
  }
  function close() { room = ''; H.classList.remove('inroom', 'annroom', 'readroom'); $('list').hidden = false; $('room').hidden = true; foot.hidden = true; shut(); drawList(); loadList(); window.scrollTo(0, 0); }
  function sub() { $('sub').textContent = (people > 1 ? people + ' people. ' : '') + { ann: 'Only coaches post here.', cp: 'Players can\u2019t see this.', all: 'The whole team.' }[room]; }
  function route() { var h = location.hash.slice(1); if (NAME[h] && mineRooms().indexOf(h) >= 0) { if (h !== room) open(h); } else if (room) close(); }
  window.addEventListener('popstate', route);
  $('back').addEventListener('click', function () { if (history.state && history.state.r) history.back(); else { history.replaceState(null, '', location.pathname); close(); } });
  function hidden() { return J('bp-chat-hide') || {}; }
  function draw() {
    var HL = hidden(), S = M.filter(function (m) { return m.mine || !HL[m.u || m.by]; }), nh = M.length - S.length, h = '', cur = '', ann = room === 'ann', mineLast = S.filter(function (m) { return m.mine; }).pop();
    hid.hidden = !nh; if (nh) hid.textContent = nh + (nh === 1 ? ' message' : ' messages') + ' hidden from people you chose to hide. Tap to show them again.';
    if (!S.length) { box.innerHTML = '<p class="empty">' + (ann ? 'No announcements yet. When your coach posts one, it shows up here.' : 'No messages yet. Say hi 👋') + '</p>'; return; }
    var near = draw.first || innerHeight + scrollY >= document.body.scrollHeight - 140;
    S.forEach(function (m, i) {
      var p = S[i - 1], q = S[i + 1], d = dayOf(m.at), gap = function (a, b) { return !a || !b || a.by !== b.by || a.mine !== b.mine || dayOf(a.at) !== dayOf(b.at) || Math.abs(new Date(b.at) - new Date(a.at)) > 3e5; }, top = gap(p, m) || ann, end = gap(m, q) || ann, w = nm(m.by), own = m.mine && !ann;
      if (d !== cur) { cur = d; h += '<div class="day">' + d + '</div>'; }
      h += '<div class="m' + (own ? ' me' : '') + (top ? ' top' : '') + (end ? ' end' : '') + '" data-id="' + m.id + '">';
      if (top && !own) h += '<span class="by">' + esc(w.n) + (w.r && w.r !== w.n ? ' <span>' + esc(w.r) + '</span>' : '') + '</span>';
      h += '<div class="bub" role="button" tabindex="0" data-open="' + m.id + '">' + (m.re ? '<span class="qt">' + (m.re.id ? '<b>' + esc(m.re.u && HL[m.re.u] ? 'Hidden' : nm(m.re.by).n) + '</b>' + esc(m.re.u && HL[m.re.u] ? 'You chose to hide this person' : m.re.body) : 'Deleted message') + '</span>' : '') +
        (m.photo ? '<img data-pic="' + m.id + '" alt="Photo from ' + esc(w.n) + '"' + (IMG[m.id] ? ' src="' + IMG[m.id] + '"' : '') + '>' : '') + (m.photo && m.body === 'Sent a photo' ? '' : '<span class="tx">' + esc(m.body) + '</span>') + (m.poll ? poll(m) : '') + '</div>';
      if (m.reacts && m.reacts.length) h += '<div class="re">' + m.reacts.map(function (r) { return '<button type="button" data-re="' + m.id + ':' + r.e + '" aria-pressed="' + r.me + '" aria-label="' + r.e + ' ' + r.n + '">' + r.e + ' ' + r.n + '</button>'; }).join('') + '</div>';
      if (end) h += '<span class="tm">' + clock(m.at) + (m === mineLast && m.seen != null && people > 1 ? ' \u00B7 ' + (m.seen ? 'Seen by ' + m.seen + ' of ' + (people - 1) : 'Sent') : '') + '</span>';
      if (end && !own) h += av(m.by, m.u);
      h += '</div>';
    });
    box.innerHTML = h; pics();
    if (near) scrollTo(0, document.body.scrollHeight); draw.first = false;
  }
  function poll(m) {
    var t = m.poll.n.reduce(function (a, b) { return a + b; }, 0);
    return '<span class="poll">' + m.poll.o.map(function (o, i) { return '<button type="button" data-vote="' + m.id + ':' + i + '" aria-pressed="' + (m.poll.me === i) + '"><u style="width:' + (t ? Math.round(m.poll.n[i] / t * 100) : 0) + '%"></u><span>' + esc(o) + '</span><i>' + m.poll.n[i] + '</i></button>'; }).join('') + '<small>' + t + (t === 1 ? ' vote' : ' votes') + '. Tap to vote or change it.</small></span>';
  }
  function pics() {
    [].forEach.call(box.querySelectorAll('img[data-pic]:not([src])'), function (i) {
      var id = +i.dataset.pic; if (IMG[id] === '') return; IMG[id] = '';
      rpc('dz_chat2_photo', { p_room: room, p_id: id }).then(function (r) { IMG[id] = r.img; var x = box.querySelector('img[data-pic="' + id + '"]'), near = innerHeight + scrollY >= document.body.scrollHeight - 200; if (x) { x.onload = function () { if (near) scrollTo(0, document.body.scrollHeight); }; x.src = r.img; } }, function () { delete IMG[id]; });
    });
  }
  // Announcements for readers keeps the app's tab bar, so the note under it sits on top of the bar
  function lift() { var z = document.getElementById('zbar'), on = z && window.innerWidth < 1024; H.style.setProperty('--zb', (on ? z.offsetHeight : 0) + 'px'); }
  window.addEventListener('resize', lift); window.addEventListener('load', function () { setTimeout(lift, 300); });
  function gate() { var no = room === 'ann' && !(me && me.coach); H.classList.toggle('readroom', no); lift(); foot.hidden = false; bar.hidden = no; $('annro').hidden = !no; $('add').hidden = !NEW || room === 'ann' || !me || me.role === 'player'; }
  async function pull(full) {
    if (busy || !room || stop.on) return; busy = true; var r0 = room;
    try {
      var r;
      try { r = await rpc(NEW ? 'dz_chat2_get' : 'dz_pchat_get', { p_after: full ? 0 : last, p_room: r0 }); }
      catch (e) { if (!NEW || !missing(e)) throw e; NEW = false; full = true; r = await rpc('dz_pchat_get', { p_after: 0, p_room: r0 }); }
      if (r0 !== room) return;
      me = r.me; people = r.people || 0; SAFE = !!r.safety; gate(); sub(); flagSet(r.reports || 0);
      if (me && me.muted) { tx.disabled = true; tx.placeholder = 'A coach paused your chat for now'; } else if (tx.disabled) { tx.disabled = false; tx.placeholder = PH[room]; }
      M = full ? r.msgs || [] : M.concat((r.msgs || []).filter(function (m) { return m.id > last; }));
      if (M.length) last = Math.max(last, M[M.length - 1].id);
      var s = JSON.stringify(M); if (s !== sig || draw.first) { sig = s; draw(); }
      if (room === 'ann') put('bp-ann-seen', String(Math.max(last, +ls('bp-ann-seen') || 0))); else { put('bp-chat-seen-' + room, String(last)); put('bd_pchat_seen', String(Math.max(last, +ls('bd_pchat_seen') || 0))); }
    } catch (e) {
      if (r0 !== room) return;
      if (/parents_only|signed_out|no_team|not_on_team/.test(e.message)) listErr(e);
      else if (/bad_room/.test(e.message)) box.innerHTML = '<p class="empty">This chat isn\u2019t switched on yet.</p>';
      else if (!M.length) box.innerHTML = '<p class="empty">Can\u2019t reach the chat right now. Check your connection.</p>';
    } finally { if (r0 === room) busy = false; }
  }
  async function send(a) {
    a = Object.assign({ p_room: room, p_body: '' }, a); if (reply && NEW) a.p_reply = reply.id;
    $('send').disabled = true;
    try { if (NEW) await rpc('dz_chat2_send', a); else await rpc('dz_pchat_send', { p_room: a.p_room, p_body: a.p_body }); ping(); setReply(null); draw.first = true; busy = false; await pull(true); return true; }
    catch (x) { say(why(x)); return false; } finally { $('send').disabled = false; }
  }
  bar.addEventListener('submit', async function (e) { e.preventDefault(); var v = tx.value.trim(); if (!v || $('send').disabled) return; if (await send({ p_body: v })) { tx.value = ''; tx.style.height = ''; } });
  tx.addEventListener('input', function () { tx.style.height = 'auto'; tx.style.height = Math.min(140, tx.scrollHeight) + 'px'; });
  function setReply(m) { reply = m; $('reb').hidden = !m; if (m) { $('reb').firstElementChild.innerHTML = 'Replying to <b>' + esc(m.mine ? 'yourself' : nm(m.by).n) + '</b>: ' + esc(m.body); tx.focus(); } }
  $('rebx').addEventListener('click', function () { setReply(null); });
  $('ask').addEventListener('click', function () { var r = role === 'player' ? 'all' : 'cp'; history.replaceState(history.state, '', '#' + r); open(r); });

  /* ---- the sheet ---- */
  function sheet(h, label) { opener = document.activeElement; sh.innerHTML = '<button type="button" data-x="1" aria-label="Close"></button><div role="dialog" aria-modal="true" aria-label="' + label + '">' + h + '</div>'; sh.hidden = false; var f = sh.querySelector('div input,div button'); if (f) f.focus({ preventScroll: true }); }
  function shut() { if (sh.hidden) return; sh.hidden = true; sh.innerHTML = ''; if (opener && opener.isConnected) opener.focus({ preventScroll: true }); }
  function act(k, ic, t, warn) { return '<button type="button" class="act' + (warn ? ' warn' : '') + '" data-do="' + k + '">' + svg(IC[ic]) + esc(t) + '</button>'; }
  function menu(id) {
    var m = M.filter(function (x) { return x.id === id; })[0], ann = room === 'ann'; if (!m) return;
    var mineE = (m.reacts || []).filter(function (r) { return r.me; }).map(function (r) { return r.e; })[0], coach = me && me.coach;
    sheet((NEW ? '<div class="em">' + EMO.map(function (e) { return '<button type="button" data-do="re:' + id + ':' + e + '" aria-pressed="' + (mineE === e) + '" aria-label="React ' + e + '">' + e + '</button>'; }).join('') + '</div>' : '') +
      (NEW && (!ann || coach) ? act('reply:' + id, 'reply', 'Reply') : '') +
      (!m.mine && SAFE && !ann ? act('report:' + id, 'flag', 'Report to the coaches') + (nm(m.by).r === 'Coach' ? '' : act('hide:' + id, 'hide', 'Hide messages from ' + nm(m.by).n)) : '') +
      (m.mine || coach ? act('del:' + id, 'del', 'Delete', true) : '') + (!NEW && ann && !coach ? '<p>Nothing to do with this one.</p>' : ''), 'Message options');
  }
  async function react(id, e) { try { await rpc('dz_chat2_react', { p_room: room, p_id: id, p_emoji: e }); await pull(true); } catch (x) { say(why(x)); } }
  box.addEventListener('click', function (e) {
    var v = e.target.closest('[data-vote]'), r = e.target.closest('[data-re]'), a;
    if (v) { a = v.dataset.vote.split(':'); rpc('dz_chat2_vote', { p_room: room, p_id: +a[0], p_opt: +a[1] }).then(function () { return pull(true); }, function (x) { say(why(x)); }); return; }
    if (r) { a = r.dataset.re.split(':'); react(+a[0], a[1]); return; }
    var o = e.target.closest('[data-open]'); if (o && !String(getSelection())) menu(+o.dataset.open);
  });
  box.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset.open) { e.preventDefault(); menu(+e.target.dataset.open); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') shut(); });
  $('add').addEventListener('click', function () { sheet(act('pic', 'pic', 'Photo') + act('poll', 'poll', 'Poll'), 'Add to this chat'); });
  sh.addEventListener('click', async function (e) {
    if (e.target.closest('[data-x]')) return shut();
    var b = e.target.closest('[data-do]'); if (!b) return; var a = b.dataset.do.split(':'), k = a[0], id = +a[1], m = M.filter(function (x) { return x.id === id; })[0];
    if (k === 'del' && !b.dataset.sure) { b.dataset.sure = '1'; b.lastChild.textContent = 'Tap again to delete'; return; }
    if (k === 'poll') return sheet('<h2>New poll</h2><form id="pf"><label>Question<input name="q" maxlength="200" required placeholder="Food after practice?"></label><label>Choices<input name="o" maxlength="60" required placeholder="Tacos"><input name="o" maxlength="60" required placeholder="Pizza"><input name="o" maxlength="60" placeholder="Another choice (optional)"><input name="o" maxlength="60" placeholder="Another choice (optional)"></label><button class="big">Post poll</button></form>', 'New poll');
    if (k === 'send') { b.disabled = true; var c = (sh.querySelector('input') || {}).value || ''; if (await send({ p_body: c.trim(), p_photo: sheet.pic })) shut(); else b.disabled = false; return; }
    shut();
    if (k === 'pic') { $('pic').value = ''; $('pic').click(); }
    if (k === 're') react(id, a[2]);
    if (k === 'reply' && m) setReply(m);
    if (k === 'report') rpc('dz_pchat_report', { p_id: id, p_why: '', p_room: room }).then(function () { say('Reported. The coaches will take a look.'); pull(true); }, function (x) { say(/gone/.test(x.message) ? 'That message was already deleted' : 'Not reported. Try again.'); });
    if (k === 'hide' && m) { var L = hidden(); L[m.u || m.by] = 1; put('bp-chat-hide', JSON.stringify(L)); draw(); say('Hidden on this phone'); }
    if (k === 'del') rpc('dz_pchat_del', { p_id: id, p_room: room }).then(function () { M = M.filter(function (x) { return x.id !== id; }); draw(); say('Deleted'); }, function () { say('Not deleted. Try again.'); });
  });
  sh.addEventListener('submit', async function (e) {
    e.preventDefault(); var f = e.target, o = [].map.call(f.querySelectorAll('[name=o]'), function (i) { return i.value.trim(); }).filter(Boolean), q = f.q.value.trim(), b = f.querySelector('.big');
    if (!q || o.length < 2) return say('Add a question and at least two choices'); b.disabled = true;
    if (await send({ p_body: q, p_poll: o })) shut(); else b.disabled = false;
  });
  /* a photo is made smaller on the phone first. Redrawing it also drops where it was taken. */
  $('pic').addEventListener('change', function () {
    var f = this.files && this.files[0]; if (!f) return; var u = URL.createObjectURL(f), i = new Image();
    i.onerror = function () { URL.revokeObjectURL(u); say('That photo didn\u2019t work. Try another one.'); };
    i.onload = function () {
      var out = '', W = 1280, q = .8; URL.revokeObjectURL(u);
      do { var s = Math.min(1, W / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.naturalWidth * s)); c.height = Math.max(1, Math.round(i.naturalHeight * s)); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); out = c.toDataURL('image/jpeg', q); W *= .8; q = Math.max(.6, q - .05); } while (out.length > 390000 && W > 300);
      sheet.pic = out; sheet('<h2>Send this photo?</h2><img src="' + out + '" alt="The photo you picked"><label>Add a few words (optional)<input maxlength="300"></label><button type="button" class="big" data-do="send">Send photo</button>', 'Send a photo');
    };
    i.src = u;
  });

  /* ---- reported messages (coaches) ---- */
  hid.addEventListener('click', function () { try { localStorage.removeItem('bp-chat-hide'); } catch (e) {} draw(); say('Showing everyone again'); });
  function flagSet(n) { flag.hidden = !(me && me.coach && n > 0); if (n > 0) flag.textContent = n + (n === 1 ? ' reported message' : ' reported messages') + ' to review \u203A'; if (!n) rev.hidden = true; }
  async function review() {
    try {
      var L = (await rpc('dz_pchat_reports')).reports || []; flagSet(L.length); if (!L.length) { rev.hidden = true; return; }
      rev.hidden = false; rev.innerHTML = '<h2>Reported messages</h2>' + L.map(function (x) {
        return '<div class="r"><b>' + esc(x.by) + ' \u00B7 ' + esc(NAME[x.room] || '') + '</b><p>' + esc(x.body) + '</p><small>Reported by ' + esc(x.who || 'someone') + (x.why ? ': ' + esc(x.why) : '') + (x.there ? '' : ' \u00B7 already deleted') + '</small><div><button type="button" data-rv="keep:' + x.msg + '">' + (x.there ? 'Keep it' : 'Clear') + '</button>' + (x.there ? '<button type="button" class="warn" data-rv="delete:' + x.msg + '">Delete it</button><button type="button" class="warn" data-rv="mute:' + x.msg + '">Delete and pause them for a day</button>' : '') + '</div></div>';
      }).join(''); scrollTo(0, 0);
    } catch (e) { say('Can\u2019t load the reports right now'); }
  }
  flag.addEventListener('click', function () { if (rev.hidden) review(); else rev.hidden = true; });
  rev.addEventListener('click', async function (e) {
    var b = e.target.closest('[data-rv]'); if (!b) return; var a = b.dataset.rv.split(':'); b.disabled = true;
    try { await rpc('dz_pchat_report_done', { p_msg: +a[1], p_action: a[0] }); if (a[0] !== 'keep') { M = M.filter(function (m) { return m.id !== +a[1]; }); draw(); } say(a[0] === 'keep' ? 'Kept' : a[0] === 'mute' ? 'Deleted. They can\u2019t post for a day.' : 'Deleted'); await review(); }
    catch (x) { b.disabled = false; say('That didn\u2019t work. Try again.'); }
  });

  /* ---- start ---- */
  if (!DEMO && (!tok || location.protocol === 'file:')) return stop('Sign in to Basepaths, then open the chat from the app.');
  if (DEMO && !role) return stop('Pick Player, Parent or Coach in the gold tag first.');
  $('demo').hidden = !DEMO; loadList(); route();
  var n = 0; setInterval(function () { if (document.hidden || DEMO) return; n++; if (room) pull(n % 4 === 0); else if (n % 3 === 0) loadList(); }, 5000);   /* new messages every 5 seconds; reactions, votes and deletes every 20 */
  document.addEventListener('visibilitychange', function () { if (!document.hidden && !DEMO) { if (room) pull(true); else loadList(); } });
})();
