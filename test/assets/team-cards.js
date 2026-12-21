/* Team cards (Dec 20, 2026, rebuilt the same night): anyone on the team uploads a photo of themselves and gets
   their own set of cards. A parent can also do it for their player; a coach can do it for anyone.
   - The phone cuts the person out of the photo (assets/seg: MediaPipe image segmenter, runs on the phone, the
     original photo never leaves it) and the cut-out is placed on six card designs. The six backgrounds were made
     in Google Flow (assets/img/cards) in neutral tones and are tinted with the team's colors.
   - One photo = six cards: Base, Pop, Storm, Deco, Chrome and Dark Matter (most common to rarest).
   - Photos: {id, who, by, n, k, num, pos, x, y, z}. who is 'p:<player id>' or 'u:<account id>' (a coach or parent,
     k says which). With real sign-in they live in the team database (supabase/basepaths-team-cards.sql:
     dz_tcard_list/put/get/del, which check who may add for whom); with sample data in S.tc.ph on the phone.
     Cut-outs are cached on the phone in IndexedDB.
   - The coach turns Team packs on (S.tc.pub, in the team save). Players spend XP on a Team pack; pulls are saved
     on their player as p.tc. Parallels, serial numbers and the pack screen are the app's own (PAR, pkStart).
   Card layout follows Keegan's Cleary card set (year tag, position badge, outlined number, name plate, foil).
   Loads after simple.js (needs window.zUI). */
(function () {
  if (!window.zUI || typeof render !== 'function') return;
  var U = zUI, E = U.E, IMG = '../assets/img/cards/', SEG = new URL('../assets/seg/', location.href).href;
  function safe(f, d) { try { var v = f(); return v == null ? d : v; } catch (e) { return d; } }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function net() { return safe(function () { return !!(NET && TOK && ME) && !S.peek; }, false); }
  function role() { return U.role(); }
  function tc() { if (!S.tc) S.tc = { pub: false }; if (!S.tc.yr) S.tc.yr = String(new Date().getFullYear() + (new Date().getMonth() > 7 ? 1 : 0)); return S.tc; }
  function rid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }
  function roster() { return (S.players || []).filter(function (p) { return !p.tmp && p.id !== 'preview' && p.id !== 'coach-play'; }); }
  function okey() { return safe(function () { return net() && BP.org && BP.org.id ? BP.org.id : 'sample'; }, 'sample'); }
  function myId() { return net() ? String(ME.id) : role(); }
  function myName() { return safe(function () { return net() ? ME.name : role() === 'coach' ? 'Coach Keegan' : 'Jen R.'; }, 'Me'); }

  /* ---- the team save carries S.tc (packs on/off, the year, and with sample data the photos) ---- */
  if (typeof teamDoc === 'function') { var _td = teamDoc; teamDoc = function () { var d = _td.apply(this, arguments); d.tc = S.tc ? (net() ? { pub: !!S.tc.pub, yr: S.tc.yr } : S.tc) : null; return d; }; }
  if (typeof teamDocOf === 'function') { var _to = teamDocOf; teamDocOf = function (b) { var d = _to.apply(this, arguments); d.tc = (b && b.tc) || null; return d; }; }
  if (typeof applyServer === 'function') { var _as = applyServer; applyServer = function (r) { var x = _as.apply(this, arguments); try { S.tc = ((r && r.team) || {}).tc || null; load(false); } catch (e) {} return x; }; }

  /* ---- the photos ---- */
  var LST = null, loadAt = 0, off = false;
  function phs() { if (!net()) { var t = tc(); return t.ph || (t.ph = []); } if (!LST) LST = safe(function () { return JSON.parse(localStorage.getItem('bp-tcl-' + okey()) || '[]'); }, []); return LST; }
  function keepList() { if (net()) { try { localStorage.setItem('bp-tcl-' + okey(), JSON.stringify(LST || [])); } catch (e) {} } else safe(function () { save(); }); reg(); }
  function load(force) {
    if (!net() || off || (!force && Date.now() - loadAt < 60000)) return; loadAt = Date.now();
    rpc('dz_tcard_list', { p_tok: TOK }).then(function (r) { LST = (r && r.ph) || []; keepList(); draw(); },
      function (e) { if (/dz_tcard_list|PGRST202|schema cache|Could not find/i.test(String(e && e.message))) off = true; draw(); });
  }
  function meta(ph) { var m = {}; ['n', 'k', 'num', 'pos', 'x', 'y', 'z'].forEach(function (k) { if (ph[k] != null && ph[k] !== '') m[k] = ph[k]; }); return m; }
  function push(ph, img) { return net() ? rpc('dz_tcard_put', { p_tok: TOK, p_id: ph.id, p_who: ph.who, p_meta: meta(ph), p_img: img || null }) : Promise.resolve(); }
  function person(ph) {
    if (/^p:/.test(ph.who || '')) { var p = (S.players || []).filter(function (x) { return String(x.id) === ph.who.slice(2); })[0]; return p ? { n: p.n, num: p.num ? String(p.num) : '', pos: p.pos || '' } : ph.n ? { n: ph.n, num: '', pos: '' } : null; }
    if (/^u:/.test(ph.who || '')) return { n: ph.n || 'Team', num: '', pos: ph.k === 'coach' ? 'COACH' : 'FAN' };
    return null;
  }
  /* who I can make cards for */
  function people() {
    var r = role(), me1 = { who: 'u:' + myId(), label: 'Me (' + myName() + ')', n: myName(), k: r };
    if (r === 'player') { var p = safe(function () { return me(); }, null); return p ? [{ who: 'p:' + p.id, label: p.n, n: p.n }] : []; }
    var kids = (r === 'parent' ? safe(function () { return kidsOf(); }, []) || [] : roster()).map(function (p) { return { who: 'p:' + p.id, label: p.n + (p.num ? ' #' + p.num : ''), n: p.n }; });
    return r === 'parent' ? kids.concat([me1]) : [me1].concat(kids);
  }
  function mineWho() { var m = {}; people().forEach(function (x) { m[x.who] = 1; }); return m; }
  function canEdit(ph) { return role() === 'coach' || String(ph.by) === myId() || !!mineWho()[ph.who]; }

  /* ---- the set: every photo becomes six cards ---- */
  var DES = [['stadium', 'Base', 'C', 78], ['pop', 'Pop', 'C', 80], ['storm', 'Storm', 'R', 84], ['deco', 'Deco', 'A', 88], ['chrome', 'Chrome', 'S', 93], ['dark', 'Dark Matter', 'L', 97]];
  function cardsOf(ph) {
    var who = person(ph); if (!who) return [];
    return DES.map(function (d, i) { return { id: 'tc:' + d[0] + '-' + ph.id, d: d[0], dn: d[1], r: d[2], ovr: d[3], di: i, ph: ph, n: ph.n || who.n, num: ph.num != null ? ph.num : who.num, pos: ph.pos != null ? ph.pos : who.pos }; });
  }
  function cards() {
    var out = []; phs().forEach(function (ph) { out = out.concat(cardsOf(ph)); });
    out.sort(function (a, b) { return a.di - b.di || (+a.num || 999) - (+b.num || 999) || a.n.localeCompare(b.n) || (a.ph.id < b.ph.id ? -1 : 1); });
    out.forEach(function (c, i) { c.no = i + 1; }); return out;
  }
  var BY = {};
  /* the app's pack screen looks cards up in CARD: put ours there too (not in CARDS, so other packs never draw them) */
  function reg() { BY = {}; cards().forEach(function (c) { BY[c.id] = c; safe(function () { CARD[c.id] = { id: c.id, n: c.n, pos: c.pos || '', tm: '', ovr: c.ovr, r: c.r, no: c.no, yr: +tc().yr || 2027, tcard: 1 }; }); }); }

  /* ---- cut-out pictures: memory -> this phone (IndexedDB) -> the team database ---- */
  var MEM = {}, dbp = null, want = {}, wantT = 0;
  function idb() { return dbp || (dbp = new Promise(function (res) { try { var q = indexedDB.open('bp-tc', 1); q.onupgradeneeded = function () { q.result.createObjectStore('img'); }; q.onsuccess = function () { res(q.result); }; q.onerror = function () { res(null); }; } catch (e) { res(null); } })); }
  function idbGet(id) { return idb().then(function (d) { return d ? new Promise(function (res) { var r = d.transaction('img').objectStore('img').get(okey() + ':' + id); r.onsuccess = function () { res(r.result || ''); }; r.onerror = function () { res(''); }; }) : ''; }); }
  function idbPut(id, v) { return idb().then(function (d) { if (!d) return; try { var s = d.transaction('img', 'readwrite').objectStore('img'); if (v) s.put(v, okey() + ':' + id); else s.delete(okey() + ':' + id); } catch (e) {} }); }
  function pull() {
    var ids = Object.keys(want); want = {}; if (!ids.length) return;
    Promise.all(ids.map(function (id) { return idbGet(id).then(function (v) { if (v) MEM[id] = v; return v ? '' : id; }); })).then(function (miss) {
      miss = miss.filter(Boolean); paint(); if (!miss.length || !net()) return;
      (function next() { var b = miss.splice(0, 12); if (!b.length) return;
        rpc('dz_tcard_get', { p_tok: TOK, p_ids: b }).then(function (r) { var m = (r && r.imgs) || {}; Object.keys(m).forEach(function (id) { MEM[id] = m[id]; idbPut(id, m[id]); }); paint(); next(); }, function () {}); })();
    });
  }
  function paint(root) { $$('img[data-tci]', root).forEach(function (im) { var id = im.dataset.tci; if (im.dataset.ok === id) return; if (MEM[id]) { im.src = MEM[id]; im.dataset.ok = id; } else if (!want[id]) { want[id] = 1; clearTimeout(wantT); wantT = setTimeout(pull, 60); } }); }
  new MutationObserver(function () { if (document.querySelector('img[data-tci]:not([data-ok])')) paint(); }).observe(document.body, { childList: true, subtree: true });

  /* ---- cutting the person out, on the phone ---- */
  var segP = null;
  function seg() {
    return segP || (segP = import(SEG + 'vision_bundle.mjs').then(function (m) {
      return m.FilesetResolver.forVisionTasks(SEG + 'wasm').then(function (fs) {
        return m.ImageSegmenter.createFromOptions(fs, { baseOptions: { modelAssetPath: SEG + 'person.tflite', delegate: 'CPU' }, runningMode: 'IMAGE', outputCategoryMask: false, outputConfidenceMasks: true });
      });
    }).catch(function (e) { segP = null; throw e; }));
  }
  function loadImg(file) { return new Promise(function (res, rej) { var u = URL.createObjectURL(file), im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { URL.revokeObjectURL(u); rej(new Error('bad')); }; im.src = u; }); }
  async function cutout(file) {
    var im = await loadImg(file), k = Math.min(1, 1024 / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k);
    var src = document.createElement('canvas'); src.width = w; src.height = h; src.getContext('2d').drawImage(im, 0, 0, w, h); URL.revokeObjectURL(im.src);
    var s = await seg(), r = s.segment(src), bg = r.confidenceMasks[0], mw = bg.width, mh = bg.height, a = bg.getAsFloat32Array();
    var mc = document.createElement('canvas'); mc.width = mw; mc.height = mh; var mx = mc.getContext('2d'), id = mx.createImageData(mw, mh), x0 = mw, y0 = mh, x1 = 0, y1 = 0, n = 0;
    for (var i = 0; i < a.length; i++) { var v = Math.max(0, Math.min(1, ((1 - a[i]) - 0.35) / 0.3)); id.data[i * 4 + 3] = v * 255; if (v > 0.5) { n++; var x = i % mw, y = (i / mw) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    safe(function () { r.close(); });
    if (n < mw * mh * 0.015) throw new Error('noperson');
    mx.putImageData(id, 0, 0);
    var full = document.createElement('canvas'); full.width = w; full.height = h; var fx = full.getContext('2d'); fx.imageSmoothingQuality = 'high'; fx.drawImage(mc, 0, 0, w, h); fx.globalCompositeOperation = 'source-in'; fx.drawImage(src, 0, 0);
    var sx = w / mw, sy = h / mh, pad = Math.round(w * 0.015), bx = Math.max(0, Math.floor(x0 * sx) - pad), by = Math.max(0, Math.floor(y0 * sy) - pad), bw = Math.min(w, Math.ceil((x1 + 1) * sx) + pad) - bx, bh = Math.min(h, Math.ceil((y1 + 1) * sy) + pad) - by;
    for (var max = 640; max >= 320; max -= 80) {
      var q = Math.min(1, max / Math.max(bw, bh)), o = document.createElement('canvas'); o.width = Math.max(1, Math.round(bw * q)); o.height = Math.max(1, Math.round(bh * q));
      var ox = o.getContext('2d'); ox.imageSmoothingQuality = 'high'; ox.drawImage(full, bx, by, bw, bh, 0, 0, o.width, o.height);
      var out = o.toDataURL('image/webp', 0.9); if (!/^data:image\/webp/.test(out)) out = o.toDataURL('image/png');
      if (out.length < 900000) return out;
    }
    throw new Error('big');
  }
  var V = { edit: '', busy: '', rm: '', note: '', who: '', ed: 0 };
  function addCut(who, img, by) {
    var P = people().filter(function (x) { return x.who === who; })[0] || { who: who, n: '' }, id = rid(), ph = { id: id, who: who, by: by || myId(), x: 0, y: 0, z: 1 };
    if (/^u:/.test(who)) { ph.n = P.n || myName(); ph.k = P.k || role(); }
    MEM[id] = img; idbPut(id, img); phs().push(ph); keepList();
    return push(ph, img).catch(function (e) {
      var m = String(e && e.message);
      if (/dz_tcard_put|PGRST202|schema cache|Could not find/i.test(m)) V.note = 'Team cards aren\u2019t switched on in the team database yet, so this photo is only on this phone for now.';
      else { var L = phs(), i = L.indexOf(ph); if (i >= 0) L.splice(i, 1); keepList(); V.note = /too_many_for_one/.test(m) ? 'That\u2019s the most photos one person can have (4). Remove one first.' : /not_yours/.test(m) ? 'You can only make cards for yourself or your own player.' : 'Couldn\u2019t save that photo to the team. Try again.'; }
    });
  }
  async function addFiles(files) {
    var who = V.who || (people()[0] || {}).who; if (!who) return toast('Join the team first');
    V.note = ''; var ok = 0;
    for (var i = 0; i < files.length; i++) {
      if (phs().filter(function (p) { return p.who === who; }).length >= 4) { V.note = 'That\u2019s the most photos one person can have (4). Remove one first.'; break; }
      V.busy = (files.length > 1 ? 'Photo ' + (i + 1) + ' of ' + files.length + ': c' : 'C') + 'utting you out of the photo\u2026' + (segP ? '' : ' The first one takes a little longer.'); draw();
      try { var img = await cutout(files[i]); await addCut(who, img); ok++; }
      catch (e) { V.note = e && e.message === 'noperson' ? 'Couldn\u2019t find a person in that photo. Try one where you\u2019re closer and easy to see.' : e && e.message === 'bad' ? 'Couldn\u2019t open that photo.' : 'The cut-out tool didn\u2019t load. Check your connection and try again.'; }
    }
    V.busy = ''; if (ok) toast(ok === 1 ? 'Your 6 cards are ready' : ok * 6 + ' cards are ready'); draw();
  }
  function dropPhoto(id) {
    var L = phs(), i = L.findIndex(function (p) { return p.id === id; }); if (i < 0) return; L.splice(i, 1); delete MEM[id]; idbPut(id, ''); keepList();
    if (net()) rpc('dz_tcard_del', { p_tok: TOK, p_id: id }).catch(function () { toast('Couldn\u2019t remove it from the team. Try again.'); load(true); });
  }

  /* ---- the card ---- */
  function cardHTML(c, o) {
    o = o || {}; var ph = c.ph, par = o.par && o.par !== 'base' && safe(function () { return PAR[o.par]; }, null);
    return '<div class="tcd d-' + c.d + (par ? ' par' : '') + (o.cls ? ' ' + o.cls : '') + '"' + (par ? ' style="--pc:' + par[3] + '"' : '') + '><div class="t-cf"><div class="t-cv" style="background-image:url(' + IMG + c.d + '.jpg)"><div class="t-tint"></div>' +
      '<img class="t-ph" alt="" data-tci="' + E(ph.id) + '" style="transform:translate(' + (+ph.x || 0) + '%,' + (+ph.y || 0) + '%) scale(' + (+ph.z || 1) + ')">' +
      '<div class="t-sh"></div><div class="t-top"><span class="t-yr">' + E(tc().yr) + '</span><span class="t-br">' + E(String(S.team || 'Team').toUpperCase()) + '</span></div>' +
      (c.pos ? '<div class="t-pos">' + E(String(c.pos).toUpperCase().slice(0, 6)) + '</div>' : '') + (c.num ? '<div class="t-num">' + E(c.num) + '</div>' : '') +
      '<div class="t-pl"><div class="t-st"></div><div class="t-nm"><small>' + c.dn + (par ? ' \u00b7 ' + E(par[0]) : '') + '</small><span>' + E(c.n) + '</span></div>' +
      '<div class="t-ln">No. ' + (c.no || '') + (o.sn ? ' \u00b7 ' + E(o.sn) : '') + '</div></div></div><div class="t-foil"></div></div></div>';
  }
  function lockHTML(c) { return '<div class="tcd d-' + c.d + ' lock"><div class="t-cf"><div class="t-cv" style="background-image:url(' + IMG + c.d + '.jpg)"><div class="t-q">?</div><div class="t-pl"><div class="t-nm"><small>' + c.dn + '</small><span>No. ' + c.no + '</span></div></div></div></div></div>'; }
  if (typeof tcard === 'function') { var _tc = tcard; tcard = function (c, big) { var b = c && BY[c.id]; if (!b) return /^tc:/.test((c && c.id) || '') ? '' : _tc.apply(this, arguments); return '<div class="tc tcx' + (big ? ' big' : '') + '">' + cardHTML(b, { par: c.par, sn: c.sn }) + '</div>'; }; }

  /* ---- packs ---- */
  var COST = 300, PARW = { base: 78, purple: 12, gold: 6, orange: 2.5, red: 1.2, black: 0.3 }, RW = { C: 58, R: 20, A: 12, S: 8, L: 2 };
  function pick(w) { var t = 0, k; for (k in w) t += w[k]; var r = Math.random() * t; for (k in w) { if ((r -= w[k]) <= 0) return k; } return k; }
  function mine() { if (role() === 'coach') return safe(function () { return JSON.parse(localStorage.getItem('bp-tc-coach-' + okey()) || '[]'); }, []); var p = safe(function () { return me(); }, null); return p ? (p.tc = p.tc || []) : []; }
  function keepMine(L) { if (role() === 'coach') { try { localStorage.setItem('bp-tc-coach-' + okey(), JSON.stringify(L.slice(-400))); } catch (e) {} } else safe(function () { save(); }); }
  function openPack() {
    reg(); var C = cards(); if (C.length < 6) return toast('The team needs some cards first');
    var p = role() === 'coach' ? null : safe(function () { return econ(me()); }, null);
    if (role() !== 'coach') { if (!p) return; if ((p.bank || 0) < COST) return toast('You need ' + COST + ' XP. Homework and drills earn it.'); p.bank -= COST; }
    var pools = {}; C.forEach(function (c) { (pools[c.r] = pools[c.r] || []).push(c); });
    var got = [], L = mine();
    for (var i = 0; i < 4; i++) { var pool = pools[pick(RW)] || pools.C, c = pool[Math.floor(Math.random() * pool.length)], par = pick(PARW), run = safe(function () { return PAR[par][2]; }, 0);
      got.push({ u: rid(), id: c.id, par: par, auto: false, sn: run ? (1 + Math.floor(Math.random() * run)) + '/' + run : '', at: safe(function () { return today(); }, '') }); }
    got.sort(function (a, b) { return BY[a.id].di - BY[b.id].di; }); got.forEach(function (g) { L.push(g); }); keepMine(L);
    if (typeof pkStart === 'function') safe(function () { pkStart(String(S.team || 'Team') + ' Pack', { k: 'team', n: 'Team Pack', cards: 4 }, got); }); else draw();
  }

  /* ---- screens ---- */
  function draw() { if (safe(function () { return view; }, '') === 'zcards') render(); }
  function grid(L, fn, cls) { return '<div class="tc-grid' + (cls ? ' ' + cls : '') + '">' + L.map(fn).join('') + '</div>'; }
  function page() {
    var r = role(), t = tc(), P = people(), mw = mineWho(), all = phs();
    if (V.edit) { var ep = all.filter(function (p) { return p.id === V.edit; })[0]; if (ep && canEdit(ep)) return editPage(ep); V.edit = ''; }
    if (!V.who || !P.some(function (x) { return x.who === V.who; })) V.who = (P[0] || {}).who || '';
    reg(); load(false);
    var h = U.title('Team cards', r === 'coach' ? 'zteam' : r === 'parent' ? 'zpm' : 'me', E(S.team) + ' \u00b7 ' + E(t.yr) + ' set');
    h += '<div class="sm-card tc-make"><div class="sm-card-h"><b>Make your own cards</b></div><small class="tc-sub">Add a photo of ' + (r === 'parent' ? 'your player (or yourself)' : r === 'coach' ? 'yourself or any player' : 'yourself') + '. The app cuts you out of it and builds 6 cards.</small>' +
      (P.length > 1 ? '<label class="sm-lbl" for="tc-who">Who is in the photo?</label><div class="sm-dd"><select id="tc-who">' + P.map(function (x) { return '<option value="' + E(x.who) + '"' + (x.who === V.who ? ' selected' : '') + '>' + E(x.label) + '</option>'; }).join('') + '</select></div>' : '') +
      '<label class="cta tc-add' + (V.busy ? ' busy' : '') + '">\uD83D\uDCF7 ' + (V.busy ? 'Working\u2026' : 'Add a photo') + '<input type="file" id="tc-files" accept="image/*" multiple hidden' + (V.busy ? ' disabled' : '') + '></label>' +
      (V.busy ? '<p class="sm-fine" role="status">' + E(V.busy) + '</p>' : '') + (V.note ? '<p class="sm-fine tc-warn" role="alert">' + E(V.note) + '</p>' : '') +
      '<p class="sm-fine">Best photos: one person, whole body or waist up, easy to see. Only your team can see these.</p></div>';
    var mineP = r === 'coach' ? all.filter(function (p) { return p.who === 'u:' + myId(); }) : all.filter(function (p) { return mw[p.who]; });
    if (mineP.length) h += '<h2 class="sm-sec">Your cards <span class="tc-n">' + mineP.length * 6 + '</span></h2>' + mineP.map(setHTML).join('');
    else h += '<div class="tc-empty"><div class="tc-sil"></div><b>No cards yet</b><small>Add a photo and your set shows up here.</small></div>';
    var C = cards();
    if (r === 'coach') {
      var oth = all.filter(function (p) { return p.who !== 'u:' + myId(); });
      if (oth.length) h += '<h2 class="sm-sec">Everyone\u2019s cards <span class="tc-n">' + oth.length * 6 + '</span></h2>' + oth.map(setHTML).join('');
      var none = roster().filter(function (p) { return !all.some(function (x) { return x.who === 'p:' + p.id; }); });
      if (none.length && all.length) h += '<p class="sm-fine">No cards yet: ' + E(none.map(function (p) { return p.n; }).join(', ')) + '.</p>';
      var L = mine();
      h += '<h2 class="sm-sec">Packs</h2><div class="sm-card"><div class="sm-card-h"><b>Team packs</b><em>' + (t.pub ? 'On' : 'Off') + '</em></div><small class="tc-sub">' + (t.pub ? 'Players open a pack of 4 for ' + COST + ' XP. Every card in the team\u2019s set can drop.' : 'Turn this on when enough of the team has made cards. Everyone can make their own cards either way.') + '</small>' +
        '<div class="sm-seg" role="group"><button type="button" data-tc="pub:1" class="' + (t.pub ? 'on' : '') + '" aria-pressed="' + !!t.pub + '">On</button><button type="button" data-tc="pub:0" class="' + (t.pub ? '' : 'on') + '" aria-pressed="' + !t.pub + '">Off</button></div>' +
        (C.length >= 6 ? '<button type="button" class="cta" style="margin-top:12px;width:100%" data-tc="open">Open a pack (free for coaches)</button>' + (L.length ? '<p class="sm-fine">You\u2019ve pulled ' + L.length + ' card' + (L.length === 1 ? '' : 's') + '.</p>' : '') : '') + '</div>';
      return h;
    }
    if (!t.pub) return h + '<p class="sm-fine" style="margin-top:14px">Team packs open when your coach turns them on.</p>';
    if (r === 'parent') { var rest = all.filter(function (p) { return !mw[p.who]; }); return h + (rest.length ? '<h2 class="sm-sec">The team\u2019s set <span class="tc-n">' + C.length + ' cards</span></h2>' + grid(rest, function (p) { var c = cardsOf(p)[0]; c.no = (BY[c.id] || {}).no || ''; return '<div class="tc-cell">' + cardHTML(c) + '</div>'; }) : ''); }
    var own = {}; mine().forEach(function (x) { (own[x.id] = own[x.id] || []).push(x); });
    var p = safe(function () { return econ(me()); }, null) || {}, bank = p.bank || 0, PO = Object.keys(PARW);
    return h + '<h2 class="sm-sec">Team packs</h2><div class="sm-card tc-pack"><div class="sm-card-h"><b>Team Pack</b><em>' + COST + ' XP</em></div><small class="tc-sub">4 cards from your whole team. Chrome and Dark Matter are the rare ones. You have ' + bank.toLocaleString('en-US') + ' XP.</small>' +
      (C.length < 6 ? '' : '<button type="button" class="cta" style="width:100%;margin-top:10px" data-tc="open"' + (bank < COST ? ' aria-disabled="true"' : '') + '>' + (bank < COST ? 'Earn ' + (COST - bank) + ' more XP to open one' : 'Open a pack') + '</button>') + '</div>' +
      '<h2 class="sm-sec">My binder <span class="tc-n">' + Object.keys(own).filter(function (k) { return BY[k]; }).length + ' of ' + C.length + '</span></h2>' +
      grid(C, function (c) { var o = own[c.id]; if (!o) return '<div class="tc-cell">' + lockHTML(c) + '</div>'; var best = o.slice().sort(function (a, b) { return PO.indexOf(b.par) - PO.indexOf(a.par); })[0];
        return '<div class="tc-cell">' + cardHTML(c, { par: best.par, sn: best.sn }) + (o.length > 1 ? '<small class="tc-x">x' + o.length + '</small>' : '') + '</div>'; }, 'three');
  }
  /* one photo's six cards in a row you swipe through */
  function setHTML(ph) {
    var C = cardsOf(ph); if (!C.length) return ''; C.forEach(function (c) { c.no = (BY[c.id] || {}).no || ''; });
    return '<div class="tc-set"><div class="tc-seth"><b>' + E(C[0].n) + '</b>' + (canEdit(ph) ? '<span><button type="button" class="lnk" data-tc="edit:' + E(ph.id) + '">Adjust</button><button type="button" class="lnk" data-tc="rm:' + E(ph.id) + '">' + (V.rm === ph.id ? 'Tap again to remove' : 'Remove') + '</button></span>' : '') + '</div>' +
      '<div class="tc-strip">' + C.map(function (c) { return '<div class="tc-cell">' + cardHTML(c) + '</div>'; }).join('') + '</div></div>';
  }
  function editPage(ph) {
    var C = cardsOf(ph), c = C[V.ed || 0] || C[0]; c.no = (BY[c.id] || {}).no || '';
    return U.title('Adjust your cards', '', 'Drag to move. It changes all 6 cards.') + '<div class="tc-edit"><div class="tc-big" id="tc-drag">' + cardHTML(c, { cls: 'drag' }) + '</div>' +
      '<label class="sm-lbl" for="tc-ed">Design to look at</label><div class="sm-dd"><select id="tc-ed">' + C.map(function (x, i) { return '<option value="' + i + '"' + (x.id === c.id ? ' selected' : '') + '>' + x.dn + '</option>'; }).join('') + '</select></div>' +
      '<label class="sm-lbl" for="tc-z">Size</label><input type="range" id="tc-z" min="0.6" max="1.8" step="0.01" value="' + (+ph.z || 1) + '">' +
      '<label class="sm-lbl" for="tc-n">Name on the card</label><input id="tc-n" maxlength="30" value="' + E(c.n) + '">' +
      '<div class="sm-two"><div><label class="sm-lbl" for="tc-p">Position</label><input id="tc-p" maxlength="6" value="' + E(c.pos || '') + '"></div><div><label class="sm-lbl" for="tc-u">Number</label><input id="tc-u" maxlength="3" inputmode="numeric" value="' + E(c.num || '') + '"></div></div>' +
      '<button type="button" class="cta" style="margin-top:14px;width:100%" data-tc="ok">\u2713 Looks good</button></div>';
  }
  U.view('zcards', 'coach parent player', { coach: 'team', parent: 'pay', player: 'me' }, page);

  /* ---- taps ---- */
  function cur() { return phs().filter(function (p) { return p.id === V.edit; })[0]; }
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t) return;
    if (t.id === 'tc-files') { var f = [].slice.call(t.files || []); t.value = ''; if (f.length) { if (S.peek) return toast('This is a preview. Nothing is saved.'); addFiles(f); } return; }
    if (t.id === 'tc-who') { V.who = t.value; return; }
    if (t.id === 'tc-ed') { V.ed = +t.value; draw(); }
  });
  document.addEventListener('input', function (e) {
    var t = e.target, ph = V.edit && cur(); if (!ph || !t) return;
    if (t.id === 'tc-z') { ph.z = +t.value; var im = $('#tc-drag img.t-ph'); if (im) im.style.transform = 'translate(' + (+ph.x || 0) + '%,' + (+ph.y || 0) + '%) scale(' + ph.z + ')'; }
    if (t.id === 'tc-n') { ph.n = t.value; var nm = $('#tc-drag .t-nm span'); if (nm) nm.textContent = t.value; }
    if (t.id === 'tc-p') { ph.pos = t.value; var ps = $('#tc-drag .t-pos'); if (ps) ps.textContent = t.value.toUpperCase(); }
    if (t.id === 'tc-u') { ph.num = t.value.replace(/\D/g, ''); var nb = $('#tc-drag .t-num'); if (nb) nb.textContent = ph.num; }
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-tc]'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation();
    var a = b.dataset.tc.split(':'), k = a[0], v = a.slice(1).join(':');
    if (k === 'open') { if (b.getAttribute('aria-disabled') === 'true') return toast('Homework and drills earn XP for packs'); openPack(); return; }
    if (S.peek) return toast('This is a preview. Nothing is saved.');
    if (k === 'rm') { if (V.rm !== v) { V.rm = v; draw(); return; } V.rm = ''; dropPhoto(v); toast('Removed'); draw(); }
    if (k === 'edit') { V.edit = v; V.ed = 0; V.rm = ''; draw(); scrollTo(0, 0); }
    if (k === 'ok') { var ph = cur(); V.edit = ''; if (ph) { keepList(); push(ph).catch(function () { toast('Couldn\u2019t save that to the team. Try again.'); }); } toast('Saved'); draw(); }
    if (k === 'pub') { tc().pub = v === '1'; safe(function () { save(); }); toast(tc().pub ? 'Team packs are on' : 'Team packs are off'); draw(); }
  }, true);
  var D = null;
  document.addEventListener('pointerdown', function (e) { var el = e.target.closest && e.target.closest('#tc-drag .tcd'), ph = el && cur(); if (!ph) return; D = { x: e.clientX, y: e.clientY, ox: +ph.x || 0, oy: +ph.y || 0, w: el.clientWidth, h: el.clientHeight, ph: ph, im: $('img.t-ph', el) }; e.preventDefault(); });
  document.addEventListener('pointermove', function (e) { if (!D) return; D.ph.x = Math.round(Math.max(-60, Math.min(60, D.ox + (e.clientX - D.x) / D.w * 100))); D.ph.y = Math.round(Math.max(-60, Math.min(60, D.oy + (e.clientY - D.y) / D.h * 100 / 0.8))); D.im.style.transform = 'translate(' + D.ph.x + '%,' + D.ph.y + '%) scale(' + (+D.ph.z || 1) + ')'; });
  document.addEventListener('pointerup', function () { D = null; });
  document.addEventListener('pointercancel', function () { D = null; });
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-a="xpdone"]') && safe(function () { return view; }, '') === 'zcards') setTimeout(draw, 30); }, true);

  window.zTeamCards = { cards: cards, add: addFiles, addCut: addCut, cutout: cutout, mem: MEM, open: openPack, reg: reg, photos: phs, V: V };
  reg();
})();
