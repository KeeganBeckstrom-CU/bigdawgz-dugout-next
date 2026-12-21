/* Team cards (Dec 20, 2026): every team makes its own card set from photos the coach uploads.
   - The coach adds photos, says who is in each one, and the app builds the set: a Base card for each player,
     a Gold card of the same photo (rare), an Action card for each extra photo, and Coach cards.
   - The set rides in the team save as S.tc = { pub, yr, ph: [{id, who, n, num, pos, x, y, z}] }.
     who is 'p:<player id>' or 'c:<name>'. Only the pictures are stored apart: on the phone in IndexedDB and,
     with real sign-in, in the team database (supabase/basepaths-team-cards.sql, dz_tcard_put/get/del).
   - Players spend XP on a Team pack; what they pull is saved on their player as p.tc. Parallels and serial
     numbers use the app's own PAR table, and the pack opens with the app's own pack screen (pkStart).
   Card look: after Keegan's Cleary card set (frame, photo, year tag, position badge, name plate, outlined number, foil).
   Loads after simple.js (needs window.zUI). */
(function () {
  if (!window.zUI || typeof render !== 'function') return;
  var U = zUI, E = U.E;
  function safe(f, d) { try { var v = f(); return v == null ? d : v; } catch (e) { return d; } }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function net() { return safe(function () { return !!(NET && TOK) && !S.peek; }, false); }
  function coach() { return U.role() === 'coach'; }
  function tc() { if (!S.tc) S.tc = { pub: false, yr: String(new Date().getFullYear() + (new Date().getMonth() > 7 ? 1 : 0)), ph: [] }; if (!S.tc.ph) S.tc.ph = []; return S.tc; }
  function has() { return !!(S.tc && (S.tc.ph || []).length); }
  function rid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }
  function roster() { return (S.players || []).filter(function (p) { return !p.tmp && p.id !== 'preview' && p.id !== 'coach-play'; }); }

  /* ---- the team save carries S.tc ---- */
  if (typeof teamDoc === 'function') { var _td = teamDoc; teamDoc = function () { var d = _td.apply(this, arguments); d.tc = S.tc || null; return d; }; }
  if (typeof teamDocOf === 'function') { var _to = teamDocOf; teamDocOf = function (b) { var d = _to.apply(this, arguments); d.tc = (b && b.tc) || null; return d; }; }
  if (typeof applyServer === 'function') { var _as = applyServer; applyServer = function (r) { var x = _as.apply(this, arguments); try { S.tc = ((r && r.team) || {}).tc || null; reg(); } catch (e) {} return x; }; }

  /* ---- the set: photos -> cards ---- */
  var KIND = { base: ['Base', 'C', 78], act: ['Action', 'A', 88], coach: ['Coaches', 'R', 82], gold: ['Gold Standard', 'S', 93] };
  function person(ph) {
    if (/^p:/.test(ph.who || '')) { var p = (S.players || []).filter(function (x) { return String(x.id) === ph.who.slice(2); })[0]; if (p) return { n: p.n, num: p.num ? String(p.num) : '', pos: p.pos || '' }; }
    if (/^c:/.test(ph.who || '')) return { n: ph.who.slice(2), num: '', pos: 'COACH' };
    return null;
  }
  function cards() {
    var out = [], seen = {}, t = S.tc; if (!t) return out;
    (t.ph || []).forEach(function (ph) {
      var who = person(ph); if (!who) return;
      var f = { n: ph.n || who.n, num: ph.num != null ? ph.num : who.num, pos: ph.pos != null ? ph.pos : who.pos, ph: ph };
      var k = /^c:/.test(ph.who) ? 'coach' : seen[ph.who] ? 'act' : 'base'; seen[ph.who] = 1;
      out.push(Object.assign({ id: 'tc:' + k[0] + ph.id, kind: k }, f));
      if (k === 'base') out.push(Object.assign({ id: 'tc:g' + ph.id, kind: 'gold' }, f));
    });
    var ord = { base: 0, coach: 1, act: 2, gold: 3 };
    out.sort(function (a, b) { return ord[a.kind] - ord[b.kind] || (+a.num || 999) - (+b.num || 999) || a.n.localeCompare(b.n); });
    out.forEach(function (c, i) { c.no = i + 1; c.r = KIND[c.kind][1]; });
    return out;
  }
  var BY = {};
  /* the app's pack screen and binder look cards up in CARD: put ours there too (not in CARDS, so other packs don't draw them) */
  function reg() {
    BY = {}; cards().forEach(function (c) { BY[c.id] = c; safe(function () { CARD[c.id] = { id: c.id, n: c.n, pos: c.pos || '', tm: '', ovr: KIND[c.kind][2], r: c.r, no: c.no, yr: +tc().yr || 2027, tcard: 1 }; }); });
  }

  /* ---- pictures: memory -> this phone (IndexedDB) -> the team database ---- */
  var MEM = {}, dbp = null, want = {}, wantT = 0;
  function okey() { return safe(function () { return net() && BP.org && BP.org.id ? BP.org.id : 'sample'; }, 'sample'); }
  function idb() {
    return dbp || (dbp = new Promise(function (res) {
      try { var q = indexedDB.open('bp-tc', 1); q.onupgradeneeded = function () { q.result.createObjectStore('img'); }; q.onsuccess = function () { res(q.result); }; q.onerror = function () { res(null); }; } catch (e) { res(null); }
    }));
  }
  function idbGet(id) { return idb().then(function (d) { return d ? new Promise(function (res) { var r = d.transaction('img').objectStore('img').get(okey() + ':' + id); r.onsuccess = function () { res(r.result || ''); }; r.onerror = function () { res(''); }; }) : ''; }); }
  function idbPut(id, v) { return idb().then(function (d) { if (!d) return; try { var s = d.transaction('img', 'readwrite').objectStore('img'); if (v) s.put(v, okey() + ':' + id); else s.delete(okey() + ':' + id); } catch (e) {} }); }
  function pull() {
    var ids = Object.keys(want); want = {}; if (!ids.length) return;
    Promise.all(ids.map(function (id) { return idbGet(id).then(function (v) { if (v) MEM[id] = v; return v ? '' : id; }); })).then(function (miss) {
      miss = miss.filter(Boolean); paint();
      if (!miss.length || !net()) return;
      var next = function () {
        var b = miss.splice(0, 12); if (!b.length) return;
        rpc('dz_tcard_get', { p_tok: TOK, p_ids: b }).then(function (r) { var m = (r && r.imgs) || {}; Object.keys(m).forEach(function (id) { MEM[id] = m[id]; idbPut(id, m[id]); }); paint(); next(); }, function () {});
      }; next();
    });
  }
  function paint(root) {
    $$('img[data-tci]', root).forEach(function (im) {
      var id = im.dataset.tci; if (im.dataset.ok === id) return;
      if (MEM[id]) { im.src = MEM[id]; im.dataset.ok = id; } else if (!want[id]) { want[id] = 1; clearTimeout(wantT); wantT = setTimeout(pull, 60); }
    });
  }
  new MutationObserver(function () { if (document.querySelector('img[data-tci]:not([data-ok])')) paint(); }).observe(document.body, { childList: true, subtree: true });

  function shrink(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        try {
          var k = Math.min(1, 900 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          var q = 0.82, out = c.toDataURL('image/jpeg', q); while (out.length > 380000 && q > 0.4) { q -= 0.12; out = c.toDataURL('image/jpeg', q); }
          URL.revokeObjectURL(url); out.length > 400000 ? rej(new Error('big')) : res(out);
        } catch (e) { rej(e); }
      };
      im.onerror = function () { URL.revokeObjectURL(url); rej(new Error('bad')); };
      im.src = url;
    });
  }
  var V = { edit: '', busy: '', rm: '', warn: '' };
  async function addFiles(files) {
    var t = tc(), n = 0, bad = 0;
    for (var i = 0; i < files.length; i++) {
      if (t.ph.length >= 80) { toast('80 photos is the most a set can hold'); break; }
      V.busy = 'Adding photo ' + (i + 1) + ' of ' + files.length + '\u2026'; draw();
      try {
        var img = await shrink(files[i]), id = rid();
        MEM[id] = img; await idbPut(id, img);
        if (net()) { try { await rpc('dz_tcard_put', { p_tok: TOK, p_id: id, p_img: img }); } catch (e) { V.warn = /dz_tcard_put|PGRST202|schema cache|Could not find/i.test(String(e && e.message)) ? 'Team cards aren\u2019t switched on in the team database yet, so these photos are only on this phone for now.' : 'Couldn\u2019t send a photo to the team. It\u2019s saved on this phone; add it again later.'; } }
        t.ph.push({ id: id, who: '', x: 50, y: 22, z: 1 }); n++;
      } catch (e) { bad++; }
    }
    V.busy = ''; if (n) { reg(); safe(function () { save(); }); }
    toast(n ? n + ' photo' + (n === 1 ? '' : 's') + ' added' + (bad ? ', ' + bad + ' couldn\u2019t be read' : '') : 'Couldn\u2019t read ' + (bad === 1 ? 'that photo' : 'those photos'));
    draw();
  }
  function dropPhoto(id) {
    var t = tc(); t.ph = t.ph.filter(function (p) { return p.id !== id; }); delete MEM[id]; idbPut(id, '');
    if (net()) rpc('dz_tcard_del', { p_tok: TOK, p_id: id }).catch(function () {});
    reg(); safe(function () { save(); });
  }

  /* ---- the card ---- */
  function cardHTML(c, o) {
    o = o || {}; var ph = c.ph, K = KIND[c.kind], par = o.par && o.par !== 'base' && safe(function () { return PAR[o.par]; }, null);
    return '<div class="tcd g-' + c.kind + (par ? ' par' : '') + (o.cls ? ' ' + o.cls : '') + '"' + (par ? ' style="--pc:' + par[3] + '"' : '') + ' data-tcid="' + E(c.id) + '"><div class="t-cf"><div class="t-cv"><div class="t-bg"></div>' +
      '<img class="t-ph" alt="" data-tci="' + E(ph.id) + '" style="object-position:' + (+ph.x || 50) + '% ' + (+ph.y || 0) + '%;transform:scale(' + (+ph.z || 1) + ');transform-origin:' + (+ph.x || 50) + '% ' + (+ph.y || 0) + '%">' +
      '<div class="t-sh"></div><div class="t-top"><span class="t-yr">' + E(tc().yr) + '</span><span class="t-br">' + E(String(S.team || 'Team').toUpperCase()) + '</span></div>' +
      (c.pos ? '<div class="t-pos">' + E(String(c.pos).toUpperCase().slice(0, 6)) + '</div>' : '') +
      (c.num ? '<div class="t-num">' + E(c.num) + '</div>' : '') +
      '<div class="t-pl"><div class="t-st"></div><div class="t-nm"><small>' + K[0] + (par ? ' \u00b7 ' + E(par[0]) : '') + '</small>' + E(c.n) + '</div>' +
      '<div class="t-ln">No. ' + c.no + (o.sn ? ' \u00b7 ' + E(o.sn) : '') + '</div></div></div><div class="t-foil"></div></div></div>';
  }
  function lockHTML(c) { return '<div class="tcd g-' + c.kind + ' lock"><div class="t-cf"><div class="t-cv"><div class="t-bg"></div><div class="t-q">?</div><div class="t-pl"><div class="t-nm"><small>' + KIND[c.kind][0] + '</small>No. ' + c.no + '</div></div></div></div></div>'; }
  /* the app's pack screen draws cards with tcard(): ours get our own look */
  if (typeof tcard === 'function') {
    var _tc = tcard;
    tcard = function (c, big, back) {
      var b = c && BY[c.id]; if (!b) return /^tc:/.test((c && c.id) || '') ? '' : _tc.apply(this, arguments);
      return '<div class="tc tcx' + (big ? ' big' : '') + '">' + cardHTML(b, { par: c.par, sn: c.sn }) + '</div>';
    };
  }

  /* ---- packs ---- */
  var COST = 300, PARW = { base: 78, purple: 12, gold: 6, orange: 2.5, red: 1.2, black: 0.3 }, RW = { C: 62, R: 12, A: 14, S: 12 };
  function pick(w) { var t = 0, k; for (k in w) t += w[k]; var r = Math.random() * t; for (k in w) { if ((r -= w[k]) <= 0) return k; } return k; }
  function mine() {
    if (coach()) return safe(function () { return JSON.parse(localStorage.getItem('bp-tc-coach-' + okey()) || '[]'); }, []);
    var p = safe(function () { return me(); }, null); return p ? (p.tc = p.tc || []) : [];
  }
  function keepMine(L) { if (coach()) { try { localStorage.setItem('bp-tc-coach-' + okey(), JSON.stringify(L.slice(-400))); } catch (e) {} } else safe(function () { save(); }); }
  function openPack() {
    var C = cards(); if (C.length < 2) return toast('The set needs at least 2 cards first');
    var p = coach() ? null : safe(function () { return econ(me()); }, null);
    if (!coach()) { if (!p) return; if ((p.bank || 0) < COST) return toast('You need ' + COST + ' XP. Homework and drills earn it.'); p.bank -= COST; }
    var pools = {}; C.forEach(function (c) { (pools[c.r] = pools[c.r] || []).push(c); });
    var w = {}; Object.keys(RW).forEach(function (r) { if (pools[r]) w[r] = RW[r]; });
    var got = [], L = mine();
    for (var i = 0; i < 4; i++) {
      var pool = pools[pick(w)], c = pool[Math.floor(Math.random() * pool.length)], par = pick(PARW), run = safe(function () { return PAR[par][2]; }, 0);
      got.push({ u: rid(), id: c.id, par: par, auto: false, sn: run ? (1 + Math.floor(Math.random() * run)) + '/' + run : '', at: safe(function () { return today(); }, '') });
    }
    got.sort(function (a, b) { return 'CRAS'.indexOf(BY[a.id].r) - 'CRAS'.indexOf(BY[b.id].r); });
    got.forEach(function (g) { L.push(g); }); keepMine(L);
    if (typeof pkStart === 'function') safe(function () { pkStart(String(S.team || 'Team') + ' Pack', { k: 'team', n: 'Team Pack', cards: 4 }, got); });
    else { toast('You pulled ' + got.map(function (g) { return BY[g.id].n; }).join(', ')); draw(); }
  }

  /* ---- screens ---- */
  function draw() { if (safe(function () { return view; }, '') === 'zcards') render(); }
  function whoOpts(cur) {
    var R = roster().slice().sort(function (a, b) { return (+a.num || 999) - (+b.num || 999) || String(a.n).localeCompare(b.n); });
    var Cs = (safe(function () { return accts(); }, []) || []).filter(function (a) { return a.role === 'coach' && a.status !== 'pending'; });
    return '<option value="">Who is this?</option><optgroup label="Players">' + R.map(function (p) { return '<option value="p:' + E(p.id) + '"' + (cur === 'p:' + p.id ? ' selected' : '') + '>' + E(p.n) + (p.num ? ' #' + E(p.num) : '') + '</option>'; }).join('') + '</optgroup>' +
      '<optgroup label="Coaches">' + Cs.map(function (a) { return '<option value="c:' + E(a.name) + '"' + (cur === 'c:' + a.name ? ' selected' : '') + '>' + E(a.name) + '</option>'; }).join('') + '</optgroup>';
  }
  function gridHTML(L, fn) { return '<div class="tc-grid">' + L.map(fn).join('') + '</div>'; }
  function coachPage() {
    var t = tc(), C = cards(), todo = t.ph.filter(function (p) { return !person(p); }), shown = C.filter(function (c) { return c.kind !== 'gold'; }), gold = C.length - shown.length;
    if (V.edit) { var ec = shown.filter(function (c) { return c.ph.id === V.edit; })[0]; if (ec) return editPage(ec); V.edit = ''; }
    var noPic = roster().filter(function (p) { return !t.ph.some(function (x) { return x.who === 'p:' + p.id; }); });
    var h = U.title('Team cards', 'zteam', 'Your team\u2019s own card set');
    h += '<div class="sm-card tc-how"><div class="sm-card-h"><b>Add photos and the app builds the set</b></div><ol class="sm-steps"><li>Add photos from your phone. Pick as many as you want at once.</li><li>Say who is in each one.</li><li>Every player gets a Base card and a rare Gold card. Extra photos become Action cards. Coaches get their own.</li></ol>' +
      '<label class="cta tc-add">\uD83D\uDCF7 Add photos<input type="file" id="tc-files" accept="image/*" multiple hidden></label>' + (V.busy ? '<p class="sm-fine" role="status">' + E(V.busy) + '</p>' : '') +
      '<p class="sm-fine">Only people on your team can see these. Use photos your families are okay with.</p></div>';
    if (V.warn) h += '<div class="sm-note">' + E(V.warn) + '</div>';
    if (todo.length) h += '<h2 class="sm-sec">Who is this? <span class="tc-n">' + todo.length + '</span></h2>' + gridHTML(todo, function (p) {
      return '<div class="tc-who"><div class="tc-thumb"><img alt="Photo to label" data-tci="' + E(p.id) + '"></div><div class="sm-dd"><select data-tcw="' + E(p.id) + '" aria-label="Who is in this photo?">' + whoOpts('') + '</select></div><button type="button" class="lnk" data-tc="rm:' + E(p.id) + '">' + (V.rm === p.id ? 'Tap again to remove' : 'Remove') + '</button></div>'; });
    if (shown.length) {
      h += '<h2 class="sm-sec">Your set <span class="tc-n">' + C.length + ' cards</span></h2><p class="sm-fine" style="margin-top:-4px">' + shown.length + ' shown here' + (gold ? ', plus a Gold card for each of your ' + gold + ' players' : '') + '. Colored and numbered versions drop in packs too.</p>' +
        gridHTML(shown, function (c) { return '<div class="tc-cell">' + cardHTML(c) + '<div class="sm-two"><button type="button" class="ghost sm" data-tc="edit:' + E(c.ph.id) + '">Adjust</button><button type="button" class="ghost sm' + (V.rm === c.ph.id ? ' warn' : '') + '" data-tc="rm:' + E(c.ph.id) + '">' + (V.rm === c.ph.id ? 'Tap again' : 'Remove') + '</button></div></div>'; });
    } else if (!todo.length) h += '<div class="tc-empty"><div class="tc-sil"></div><b>No cards yet</b><small>Add your first photos above.</small></div>';
    if (noPic.length && t.ph.length) h += '<p class="sm-fine">No photo yet: ' + E(noPic.map(function (p) { return p.n; }).join(', ')) + '.</p>';
    if (C.length >= 2) {
      var L = mine();
      h += '<h2 class="sm-sec">Packs</h2><div class="sm-card"><div class="sm-card-h"><b>Team packs for your players</b><em>' + (t.pub ? 'On' : 'Off') + '</em></div><small class="tc-sub">' + (t.pub ? 'Players and parents see Team cards now. A pack is 4 cards for ' + COST + ' XP.' : 'Turn this on when the set looks right. Until then only coaches see it.') + '</small>' +
        '<div class="sm-seg" role="group"><button type="button" data-tc="pub:1" class="' + (t.pub ? 'on' : '') + '" aria-pressed="' + !!t.pub + '">On</button><button type="button" data-tc="pub:0" class="' + (t.pub ? '' : 'on') + '" aria-pressed="' + !t.pub + '">Off</button></div>' +
        '<button type="button" class="cta" style="margin-top:12px;width:100%" data-tc="open">Open a pack (free for coaches)</button>' + (L.length ? '<p class="sm-fine">You\u2019ve pulled ' + L.length + ' card' + (L.length === 1 ? '' : 's') + '.</p>' : '') + '</div>';
    }
    return h;
  }
  function editPage(c) {
    var ph = c.ph;
    return U.title('Adjust this card', '', 'Drag the photo to move it') + '<div class="tc-edit"><div class="tc-big" id="tc-drag">' + cardHTML(c, { cls: 'drag' }) + '</div>' +
      '<label class="sm-lbl" for="tc-z">Zoom</label><input type="range" id="tc-z" min="1" max="2.6" step="0.01" value="' + (+ph.z || 1) + '">' +
      '<label class="sm-lbl" for="tc-n">Name on the card</label><input id="tc-n" maxlength="30" value="' + E(c.n) + '">' +
      '<div class="sm-two"><div><label class="sm-lbl" for="tc-p">Position</label><input id="tc-p" maxlength="6" value="' + E(c.pos || '') + '"></div><div><label class="sm-lbl" for="tc-u">Number</label><input id="tc-u" maxlength="3" inputmode="numeric" value="' + E(c.num || '') + '"></div></div>' +
      '<label class="sm-lbl" for="tc-w">Who is this</label><div class="sm-dd"><select id="tc-w">' + whoOpts(ph.who) + '</select></div>' +
      '<button type="button" class="cta" style="margin-top:14px;width:100%" data-tc="ok">\u2713 Looks good</button></div>';
  }
  function binderPage(r) {
    var C = cards(), L = mine(), own = {}; L.forEach(function (x) { (own[x.id] = own[x.id] || []).push(x); });
    var back = r === 'player' ? 'me' : 'zpm', h = U.title('Team cards', back, E(S.team) + ' \u00b7 ' + E(tc().yr) + ' set');
    if (!S.tc || !S.tc.pub || C.length < 2) return h + '<div class="tc-empty"><div class="tc-sil"></div><b>Coming soon</b><small>Your coach is still building the team\u2019s set.</small></div>';
    if (r === 'parent') return h + '<p class="sm-fine">Players open packs with XP from homework and drills to collect these.</p>' + gridHTML(C.filter(function (c) { return c.kind !== 'gold'; }), function (c) { return '<div class="tc-cell">' + cardHTML(c) + '</div>'; });
    var p = safe(function () { return econ(me()); }, null) || {}, have = Object.keys(own).length, bank = p.bank || 0;
    h += '<div class="sm-card tc-pack"><div class="sm-card-h"><b>Team Pack</b><em>' + COST + ' XP</em></div><small class="tc-sub">4 cards of your own team. Gold cards and numbered colors are the rare ones. You have ' + bank.toLocaleString('en-US') + ' XP.</small>' +
      '<button type="button" class="cta" style="width:100%;margin-top:10px" data-tc="open"' + (bank < COST ? ' aria-disabled="true"' : '') + '>' + (bank < COST ? 'Earn ' + (COST - bank) + ' more XP to open one' : 'Open a pack') + '</button></div>' +
      '<h2 class="sm-sec">My binder <span class="tc-n">' + have + ' of ' + C.length + '</span></h2>' +
      gridHTML(C, function (c) { var o = own[c.id]; if (!o) return '<div class="tc-cell">' + lockHTML(c) + '</div>';
        var best = o.slice().sort(function (a, b) { return Object.keys(PARW).indexOf(b.par) - Object.keys(PARW).indexOf(a.par); })[0];
        return '<div class="tc-cell">' + cardHTML(c, { par: best.par, sn: best.sn }) + (o.length > 1 ? '<small class="tc-x">x' + o.length + '</small>' : '') + '</div>'; });
    return h;
  }
  U.view('zcards', 'coach parent player', { coach: 'team', parent: 'pay', player: 'me' }, function () { reg(); var r = U.role(); return r === 'coach' ? coachPage() : binderPage(r); });

  /* ---- taps ---- */
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t) return;
    if (t.id === 'tc-files') { var f = [].slice.call(t.files || []); t.value = ''; if (f.length) addFiles(f); return; }
    if (t.dataset && t.dataset.tcw) { var ph = tc().ph.filter(function (p) { return p.id === t.dataset.tcw; })[0]; if (ph && t.value) { ph.who = t.value; reg(); safe(function () { save(); }); draw(); } return; }
    if (t.id === 'tc-w' && V.edit) { var p2 = tc().ph.filter(function (p) { return p.id === V.edit; })[0]; if (p2 && t.value) { p2.who = t.value; delete p2.n; delete p2.num; delete p2.pos; reg(); safe(function () { save(); }); draw(); } }
  });
  function cur() { return tc().ph.filter(function (p) { return p.id === V.edit; })[0]; }
  document.addEventListener('input', function (e) {
    var t = e.target, ph = V.edit && cur(); if (!ph || !t) return;
    if (t.id === 'tc-z') { ph.z = +t.value; var im = $('#tc-drag img.t-ph'); if (im) im.style.transform = 'scale(' + ph.z + ')'; }
    if (t.id === 'tc-n') { ph.n = t.value; var nm = $('#tc-drag .t-nm'); if (nm) nm.lastChild.textContent = t.value; }
    if (t.id === 'tc-p') { ph.pos = t.value; var ps = $('#tc-drag .t-pos'); if (ps) ps.textContent = t.value.toUpperCase(); }
    if (t.id === 'tc-u') { ph.num = t.value.replace(/\D/g, ''); var nb = $('#tc-drag .t-num'); if (nb) nb.textContent = ph.num; }
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-tc]'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation();
    var a = b.dataset.tc.split(':'), k = a[0], v = a.slice(1).join(':');
    if (k === 'open') { if (b.getAttribute('aria-disabled') === 'true') return toast('Homework and drills earn XP for packs'); reg(); openPack(); return; }
    if (S.peek) return toast('This is a preview. Nothing is saved.');
    if (k === 'rm') { if (V.rm !== v) { V.rm = v; draw(); return; } V.rm = ''; dropPhoto(v); toast('Photo removed'); draw(); }
    if (k === 'edit') { V.edit = v; V.rm = ''; draw(); scrollTo(0, 0); }
    if (k === 'ok') { V.edit = ''; reg(); safe(function () { save(); }); toast('Card saved'); draw(); }
    if (k === 'pub') { tc().pub = v === '1'; safe(function () { save(); }); toast(tc().pub ? 'Team packs are on. Players and parents can see Team cards.' : 'Team packs are off'); draw(); }
  }, true);
  /* drag the photo inside the card */
  var D = null;
  document.addEventListener('pointerdown', function (e) {
    var el = e.target.closest && e.target.closest('#tc-drag .tcd'), ph = el && cur(); if (!ph) return;
    D = { x: e.clientX, y: e.clientY, ox: +ph.x || 50, oy: +ph.y || 0, w: el.clientWidth, h: el.clientHeight, z: +ph.z || 1, ph: ph, im: $('img.t-ph', el) }; e.preventDefault();
  });
  document.addEventListener('pointermove', function (e) {
    if (!D) return; var k = 100 / D.z;
    D.ph.x = Math.max(0, Math.min(100, D.ox - (e.clientX - D.x) / D.w * k * 1.4)); D.ph.y = Math.max(0, Math.min(100, D.oy - (e.clientY - D.y) / D.h * k * 1.4));
    D.im.style.objectPosition = D.im.style.transformOrigin = D.ph.x + '% ' + D.ph.y + '%';
  });
  document.addEventListener('pointerup', function () { D = null; });
  document.addEventListener('pointercancel', function () { D = null; });
  /* after a team pack, "Add to my binder" comes back here */
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-a="xpdone"]') && safe(function () { return view; }, '') === 'zcards') setTimeout(draw, 30); }, true);

  window.zTeamCards = { cards: cards, add: addFiles, mem: MEM, open: openPack, reg: reg };
  reg();
})();
