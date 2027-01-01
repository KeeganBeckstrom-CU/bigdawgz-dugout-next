/* Home Run Derby, the 3D version. The game itself (ball flight, contact, the players' motion, the ballpark,
   cameras, rules) is written in Blood: source in the repo's blood/derby3d, built to derby.wasm.
   This file is the screen around it: loading, touch, words, sound and the tournament. draw.js paints it.
   Plugs into fx.js through window.FX_EXTRA (load draw.js and this file before fx.js). */
(function () {
  var HERE = (document.currentScript && document.currentScript.src || '').replace(/derby\.js.*$/, '');
  var LV = ['Easy', 'Medium', 'Hard', 'Expert'], SWINGS = [10, 8, 8];
  var ROUND = ['Round 1', 'Semifinal', 'Final'];
  var MATCH = 5;
  var SKIN = ['#f0c8a4', '#d9a277', '#b67a4e', '#8a5532', '#57341f'];
  /* how each tone tints the two photo skins (the last two use the darker one) */
  var TINT = [[1.24, 1.26, 1.26], [1.02, .88, .74], [.70, .50, .33], [2.05, 2.1, 1.7], [.95, .92, .85]];
  var store = function (v) { try { if (v) localStorage.setItem('bp-derby3d', JSON.stringify(v)); return JSON.parse(localStorage.getItem('bp-derby3d') || '{}'); } catch (e) { return v || {}; } };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rgb(h) { return [1, 3, 5].map(function (i) { return Math.pow(parseInt(h.substr(i, 2), 16) / 255, 2.2); }); }
  function shade(h, k) { return 'rgb(' + [1, 3, 5].map(function (i) { return Math.round(Math.min(255, parseInt(h.substr(i, 2), 16) * k)); }).join(',') + ')'; }

  /* ---------- the Blood module: load once, keep ---------- */
  var kit = null, loading = null;
  /* the big files hardly ever change, so each has its own tag (the start of its sha1) and a phone keeps it when the site updates.
     When one of these files changes, change its tag here. Everything else goes by the build. */
  var KEEP = { 'derby3d/players.bin': '30cc63d0', 'derby3d/skin1.webp': '0ac6bb08', 'derby3d/skin2.webp': 'eb697621', 'derby3d/cloth.webp': '166a3cc1', 'derby3d/bits.webp': '9bfae5f8', 'derby3d/grass.webp': '7b309cc4', 'derby3d/fans.webp': '989be534', 'steal3d/moves.bin': 'fc6bd7c3', 'diamond3d/moves.bin': '2bef20a6' };
  function tag(dir, f) { var m = document.querySelector('meta[name="bp-build"]'), k = KEEP[(dir + '/' + f).replace(/^[^/]+\/\.\.\//, '')]; return k ? '?v=' + k : '?b=' + (m ? m.content : ''); }
  /* the host only lets a browser keep a file for ten minutes, so the big ones go in the phone's own storage. Without it, or if it's slow or full, they just come from the site */
  var asked = {};
  function keep(url) {
    url = new URL(url, location.href).href; if (asked[url]) return asked[url];
    function shelf() { return new Promise(function (ok) { if (!window.caches) return ok(null); setTimeout(function () { ok(null); }, 1500); window.caches.open('bp-3d-files').then(function (c) { return c.match(url).then(function (m) { ok({ c: c, m: m }); }); }).catch(function () { ok(null); }); }); }
    var p = asked[url] = shelf().then(function (s) {
      if (s && s.m) return s.m;
      return fetch(url).then(function (r) {
        if (!r.ok) throw new Error(url + ' ' + r.status);
        if (s) s.c.put(url, r.clone()).then(function () { return s.c.keys(); }).then(function (K) { K.forEach(function (k) { if (k.url !== url && k.url.split('?')[0] === url.split('?')[0]) s.c.delete(k); }); }).catch(function () {});
        return r;
      });
    }).then(function (r) { return r.blob(); });
    p.catch(function () { delete asked[url]; }); return p;
  }
  function grab(url) { return /\?v=/.test(url) ? keep(url).then(function (b) { return new Response(b).arrayBuffer(); }) : fetch(url).then(function (r) { if (!r.ok) throw new Error(url + ' ' + r.status); return r.arrayBuffer(); }); }
  function get(f) { return grab(HERE + f + tag('derby3d', f)); }
  function load() {
    if (loading) return loading;
    loading = Promise.all([get('derby.wasm').then(function (b) { return WebAssembly.instantiate(b, {}); }), get('players.bin')]).then(function (r) {
      var e = r[0].instance.exports, z = new Uint8Array(r[1]); if (e.__wasm_call_ctors) e.__wasm_call_ctors();
      function room(n) { var p = e.blood_alloc(n, 16) >>> 0; if (!p) throw new Error('memory'); new Uint8Array(e.memory.buffer, p, n).fill(0); return p; }
      var zp = room(z.length), size = z[z.length - 4] | z[z.length - 3] << 8 | z[z.length - 2] << 16 | z[z.length - 1] << 24, bin = room(size);
      new Uint8Array(e.memory.buffer, zp, z.length).set(z);
      if (e.d_unpack(zp, z.length, bin, size) >>> 0 !== size) throw new Error('players');
      e.blood_free(zp, z.length);
      var h = Array.from(new Uint32Array(e.memory.buffer, bin, 16)), p = bin + 64, F = h[8], K = h[9];
      var a = { joints: [p, 75] }; p += 300; a.swingAt = [p, 3 * F * 6]; p += 3 * F * 24; a.pitchAt = [p, K * 3]; p += K * 12; a.swingTurn = [p, 3 * F * 100]; p += 3 * F * 200; a.pitchTurn = [p, K * 96]; p += K * 192; var N = h[12]; a.walkAt = [p, N * 6]; p += N * 24; a.walkTurn = [p, N * 100]; p += N * 200;
      var vp = p; p += h[1] * 24; var ip = p;
      var PV = 60000 * 9, PI = 120000, FN = 48000, pv = room(PV * 4), pi = room(PI * 4), cn = room(8), fn = room(FN * 20), lp = room(120);
      e.d_park(pv, PV, pi, PI, cn, 2); var fans = e.d_fans(fn, FN * 5) >>> 0, lamps = e.d_lamps(lp, 30) >>> 0, M = e.memory.buffer, c = new Uint32Array(M, cn, 2);
      var fan = new Float32Array(M.slice(fn, fn + fans * 20)); // shuffled, so fewer fans still fill every section
      for (var i = fans - 1; i > 0; i--) { var j = (i * 7919 + 13) % (i + 1); for (var k = 0; k < 5; k++) { var t = fan[i * 5 + k]; fan[i * 5 + k] = fan[j * 5 + k]; fan[j * 5 + k] = t; } }
      kit = { e: e, a: a, game: room(8192), out: room(920 * 4), sparks: room(1100 * 32), nSparks: 1100 * 8,
        mesh: { verts: new Uint8Array(M.slice(vp, vp + h[1] * 24)), tris: new Uint16Array(M.slice(ip, ip + h[2] * 2)), batter: [h[3], h[4]], pitcher: [h[5], h[6]], park: new Float32Array(M.slice(pv, pv + c[0] * 36)), parkIdx: new Uint32Array(M.slice(pi, pi + c[1] * 4)), fans: fan, fanCount: fans, lamps: new Float32Array(M.slice(lp, lp + lamps * 12)), sparks: 1100 * 8 } };
      [pv, pi, fn, lp].forEach(function (q, n) { e.blood_free(q, [PV * 4, PI * 4, FN * 20, 120][n]); });
      var fp = room(920 * 4); e.d_portrait(a.joints[0], a.joints[1], a.walkAt[0], a.walkAt[1], a.walkTurn[0], a.walkTurn[1], 92, fp, 920); kit.face = new Float32Array(e.memory.buffer.slice(fp, fp + 3680)); e.blood_free(fp, 3680);
      return kit;
    });
    loading.catch(function () { loading = null; });
    return loading;
  }
  function picture(src) { return new Promise(function (ok) { var i = new Image(); setTimeout(function () { ok(null); }, 20000); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = src; }); }
  /* While the player is still choosing a level: fetch the game and its pictures, so there's less to wait for after the tap. Anything that fails here is simply asked for again later. */
  var ART = ['skin1', 'skin2', 'cloth', 'bits', 'grass', 'fans'];
  function artUrl(n) { return HERE + n + '.webp' + tag('derby3d', n + '.webp'); }
  function art3(n) { // one of those pictures, or nothing if it takes too long
    return Promise.race([new Promise(function (ok) { setTimeout(function () { ok(null); }, 20000); }), keep(artUrl(n)).then(function (b) { var u = URL.createObjectURL(b); return picture(u).then(function (i) { URL.revokeObjectURL(u); return i; }); }).catch(function () { return picture(artUrl(n)); })]);
  }
  function warm(load) {
    load().catch(function () {}); var n = navigator.connection; if (n && n.saveData) return;
    function go() { ART.forEach(function (a) { keep(artUrl(a)).catch(function () {}); }); }
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
  }

  /* ---------- painted pictures: jersey, crowd, wall, boards ---------- */
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  var FACE = '"Barlow Condensed","Arial Narrow",Impact,sans-serif', SCRIPT = '"Lobster","Brush Script MT",cursive';
  function fit(g, t, font, size, max) { do { g.font = font.replace('$', size); size -= 2; } while (size > 8 && g.measureText(t).width > max); }
  /* the front (left half) and back of a jersey. The shirt itself, its trim and the logo on the sleeve are painted in draw.js */
  function jersey(look, number, name, badge) {
    var c = canvas(1024, 512), g = c.getContext('2d'), word = ink(look.tp) === '#fff' ? '#d6d2c9' : '#15121c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    function put(t, x, y, font, size, max, line) { g.save(); g.translate(x, y); g.scale(1, .667); fit(g, t, font, size, max); if (line) { g.lineWidth = line; g.strokeStyle = look.ta; g.strokeText(t, 0, 0); } g.fillStyle = word; g.fillText(t, 0, 0); g.restore(); }
    g.save(); g.translate(256, 190); g.rotate(-.1); // the name across the chest, with a tail under it
    g.beginPath(); g.moveTo(-112, 34); g.quadraticCurveTo(10, 46, 128, 26); g.quadraticCurveTo(20, 62, -112, 34); g.fillStyle = look.ta; g.fill(); put(look.short, 0, 0, '$px ' + SCRIPT, 128, 296, 8); g.restore();
    put(String(number), 338, 306, '800 $px ' + FACE, 138, 116, 11);
    if (badge && badge.width) { var k = 142 / Math.max(badge.width, badge.height), w = badge.width * k, h = badge.height * k * .667, e = canvas(1024, 512), q = e.getContext('2d'); // cut out like a stitched patch, with a white edge
      for (var i = 0; i < 16; i++) q.drawImage(badge, 170 - w / 2 + 6 * Math.cos(i * .3927), 308 - h / 2 + 4 * Math.sin(i * .3927), w, h); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#d6d2c9'; q.fillRect(0, 0, 1024, 512); g.drawImage(e, 0, 0); g.drawImage(badge, 170 - w / 2, 308 - h / 2, w, h); }
    put(name.toUpperCase(), 768, 124, '800 $px ' + FACE, 70, 300, 0); put(String(number), 768, 272, '800 $px ' + FACE, 306, 290, 18);
    return c;
  }
  /* the fans are pictures of 3D people; the lower half of the file says which bits are shirt or cap, to dye in team colors */
  function crowd(look, im, wear) {
    var w = im.width, h = im.height / 2, c = canvas(w, h * 2), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); var a = g.getImageData(0, 0, w, h), m = g.getImageData(0, h, w, h).data, d = a.data;
    var tops = [look.tp, look.tp, '#e9e6de', look.ta, look.tp, '#30343f', look.tp, look.ta, '#fff', look.tp, '#e9e6de', look.tp, '#fff', look.tp, look.ta, '#8a8f9b']; if (wear) tops = wear.tops; tops = tops.map(function (x) { return x === '#fff' ? [255, 255, 255] : [1, 3, 5].map(function (i) { return parseInt(x.substr(i, 2), 16); }); }); var caps = (wear ? wear.caps : [look.tp, look.ta]).map(function (x) { return [1, 3, 5].map(function (i) { return parseInt(x.substr(i, 2), 16); }); });
    for (var i = 0, n = w * h; i < n; i++) { var q = i * 4, k = Math.floor(i % w / (w / 16)), v = m[q];
      if (d[q + 3] < 8) { d[q] = d[q + 1] = d[q + 2] = 70; continue; } if (v < 60) continue; var t = v > 190 ? tops[k] : caps[k % 2], l = d[q + 1] / 255 / (v > 190 ? .74 : .62); for (var j = 0; j < 3; j++) d[q + j] = Math.min(255, t[j] * l + 10); }
    return a;
  }
  /* ---------- the player's team card, if this phone has one ---------- */
  function js(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function cutout(key) { // read the photo the app already saved on this phone; nothing is fetched or sent
    return new Promise(function (ok) { try { var q = indexedDB.open('bp-tc', 1); q.onupgradeneeded = function () { q.result.createObjectStore('img'); }; q.onerror = function () { ok(null); }; q.onsuccess = function () { try { var r = q.result.transaction('img').objectStore('img').get(key); r.onsuccess = function () { q.result.close(); ok(r.result || null); }; r.onerror = function () { q.result.close(); ok(null); }; } catch (e) { ok(null); } }; } catch (e) { ok(null); } });
  }
  function myPhoto(P) {
    var id = P.linked && P.data.id; if (!id) return Promise.resolve(null); var last = js('bp-last') || {}, real = window.BP_TEST ? window.BP_REAL : true, org = real && last.org ? last.org : 'sample', L = org === 'sample' ? ((P.team || {}).tc || {}).ph : js('bp-tcl-' + org);
    L = (Array.isArray(L) ? L : []).filter(function (p) { return p && p.who === 'p:' + id; }); var n = L[L.length - 1]; if (!n) return Promise.resolve(null); var hero = L.filter(function (p) { return p.id === n.h; })[0] || n;
    return cutout(org + ':' + hero.id).then(function (u) { return u ? picture(u).then(function (im) { return im && { ph: hero, im: im }; }) : null; });
  }
  var artP = null;
  function cardArt() { return window.CardArt ? Promise.resolve(window.CardArt) : artP || (artP = new Promise(function (ok, no) { var t = document.createElement('script'), m = document.querySelector('meta[name="bp-build"]'); t.src = HERE.replace(/arcade\/derby3d\/$/, '') + 'card-art.js?b=' + (m ? m.content : ''); t.onload = function () { ok(window.CardArt); }; t.onerror = function () { artP = null; no(new Error('cards')); }; document.head.appendChild(t); })); }
  /* has this team put its own logo in the app? Then the park wears it instead of the Basepaths name */
  function own(Z) { return !!Z && (!!Z.bd || /^data:image\//.test(Z.logo || '')); }
  /* The loading screen: the team's logo runs across its own colors. It moves by CSS, so it keeps going while the phone is busy building the park. */
  function loader(menu, look, src) {
    var calm = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches, t0 = performance.now(), over = false;
    menu.className = 'd3m d3ld'; menu.innerHTML = '<div class="ldb" role="status" aria-label="Loading"><i></i><div class="ldr"><img alt=""></div></div>'; var im = menu.querySelector('img'); im.src = src; if (/icon-192/.test(src)) im.style.borderRadius = '18%';
    menu.style.setProperty('--dk', shade(look.tp, .5)); var b = menu.firstChild; void b.offsetWidth; b.classList.add('run');
    return function (then) { if (over) return; over = true; if (calm) { then(); return; }
      setTimeout(function () { b.classList.add('out'); setTimeout(then, 520); }, Math.max(0, 1000 - (performance.now() - t0))); };
  }
  /* words that sit on the team's second color: dark on a light one, white on a dark one */
  /* the second color has to show up on the dark boxes, so a navy or black one is lightened until it does */
  function bright(c, min) { for (var k = 0, o = c; k <= 1; k += .05) { o = lighten(c, k); var v = rgb(o); if (v[0] * .2126 + v[1] * .7152 + v[2] * .0722 >= (min || .112)) break; } return o; }
  function lighten(c, k) { var h = c.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); return '#' + [0, 2, 4].map(function (i) { var x = parseInt(h.slice(i, i + 2), 16); return ('0' + Math.round(x + (255 - x) * k).toString(16)).slice(-2); }).join(''); }
  /* sets a team's colors on a screen. Black with a strong main color, like yellow, trades places: a gray button looks switched off */
  function paint(el, tp, ta) {
    var L = function (c) { var v = rgb(c); return v[0] * .2126 + v[1] * .7152 + v[2] * .0722; }, gap = function (c) { var v = [1, 3, 5].map(function (i) { return parseInt(c.substr(i, 2), 16); }); return Math.max.apply(0, v) - Math.min.apply(0, v); };
    var swap = gap(ta) < 40 && L(ta) < .112 && gap(tp) > 90 && L(tp) > .112, m = swap ? ta : tp, a = bright(swap ? tp : ta);
    [['--tm', m], ['--ac', a], ['--at', bright(a, .32)], ['--on', ink(a)], ['--ot', ink(m)]].forEach(function (x) { el.style.setProperty(x[0], x[1]); });
  }
  function ink(c) { var v = rgb(c); return v[0] * .2126 + v[1] * .7152 + v[2] * .0722 > .2 ? '#15121c' : '#fff'; }
  function wall(look, logo, words) { words = words || ['HIT IT HERE', 'GO DEEP']; var ours = look.own && logo;
    var c = canvas(2048, 205), g = c.getContext('2d'); g.fillStyle = shade(look.tp, .55); g.fillRect(0, 0, 2048, 205); g.fillStyle = look.ta; g.fillRect(0, 0, 2048, 15); g.textAlign = 'center'; g.textBaseline = 'middle';
    [[256, look.name.toUpperCase(), '#fff'], [768, words[0], look.ta], [1280, ours ? look.name.toUpperCase() : 'BASEPATHS', '#fff'], [1792, words[1], look.ta]].forEach(function (t) { g.fillStyle = t[2]; fit(g, t[1], 'italic 800 $px ' + FACE, 120, ours ? 330 : 390); g.fillText(t[1], t[0], 114); });
    if (logo) (ours ? [0, 512, 1024, 1536, 2048] : [512, 1536]).forEach(function (x) { var h = Math.min(150, 116 * logo.height / logo.width * (ours ? 1.3 : 9)), w = h * logo.width / logo.height; g.drawImage(logo, x - w / 2, 109 - h / 2, w, h); });
    return c;
  }
  function ribbon(look, words) {
    var c = canvas(2048, 76), g = c.getContext('2d'); g.fillStyle = shade(look.tp, .5); g.fillRect(0, 0, 2048, 76); g.textBaseline = 'middle'; g.font = 'italic 800 58px ' + FACE; var x = 20, t = words || ['HOME RUN DERBY', look.name.toUpperCase(), 'GOING, GOING, GONE', 'MAKE SOME NOISE'];
    for (var i = 0; x < 2000; i++) { var s = t[i % 4], w = g.measureText(s).width; if (x + w > 2030) break; g.fillStyle = i % 2 ? '#fff' : look.ta; g.fillText(s, x, 41); x += w + 40; g.fillStyle = look.ta; g.fillRect(x, 32, 14, 14); x += 54; } return c;
  }
  function sign(look, logo) {
    var c = canvas(1024, 180), g = c.getContext('2d'), ours = look && look.own && logo, t = ours ? look.short.trim().toUpperCase() + ' PARK' : 'BASEPATHS PARK', x = 512, room = 940; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (ours) { var h = 164, w = h * logo.width / logo.height; if (w > 260) { h *= 260 / w; w = 260; } g.drawImage(logo, 20, 90 - h / 2, w, h); x = (1024 + 20 + w) / 2 + 8; room = 1024 - w - 60; }
    g.shadowColor = '#ffb545'; g.shadowBlur = 22; g.fillStyle = '#ffd98a'; fit(g, t, 'italic 800 $px ' + FACE, 160, room); g.fillText(t, x, 96); g.shadowBlur = 0; g.fillStyle = '#fff3d6'; g.fillText(t, x, 96); return c;
  }
  var bc = canvas(1024, 448);
  function board(look, logo, d) {
    var g = bc.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); var bg = g.createLinearGradient(0, 0, 1024, 448); bg.addColorStop(0, shade(look.tp, .62)); bg.addColorStop(1, '#0a0714'); g.fillStyle = bg; g.fillRect(0, 0, 1024, 448); g.textAlign = 'center'; g.textBaseline = 'middle';
    if (d.big) { g.save(); g.fillStyle = look.ta; for (var i = 0; i < 24; i++) { g.save(); g.translate(512, 224); g.rotate(i / 24 * 6.283); g.globalAlpha = .22; g.beginPath(); g.moveTo(0, 0); g.lineTo(900, -50); g.lineTo(900, 50); g.fill(); g.restore(); } g.restore(); g.fillStyle = '#fff'; fit(g, d.big, 'italic 800 $px ' + FACE, 250, 940); g.lineWidth = 14; g.strokeStyle = shade(look.tp, .5); g.strokeText(d.big, 512, d.sub ? 190 : 236); g.fillText(d.big, 512, d.sub ? 190 : 236); if (d.sub) { g.fillStyle = look.ta; g.font = '800 96px ' + FACE; g.fillText(d.sub, 512, 356); } return bc; }
    if (logo) { var h = 300, w = h * logo.width / logo.height; g.drawImage(logo, 165 - w / 2, 92, w, h); }
    g.fillStyle = look.ta; g.fillRect(330, 40, 4, 368); g.textAlign = 'left'; g.fillStyle = '#fff'; fit(g, d.name.toUpperCase(), '800 $px ' + FACE, 84, 620); g.fillText(d.name.toUpperCase(), 366, 82);
    g.fillStyle = look.ta; g.font = '700 46px ' + FACE; g.fillText('HOME RUNS', 366, 152); g.fillText('SWINGS', 700, 152); g.fillStyle = '#fff'; g.font = '800 220px ' + FACE; g.fillText(d.hr, 362, 284); g.fillText(d.left, 696, 284);
    g.fillStyle = '#cfc7e6'; g.font = '700 46px ' + FACE; g.fillText(d.line, 366, 402); return bc;
  }

  /* ---------- sound, all made here ---------- */
  function Noise(ctx) { var b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0), l = 0; for (var i = 0; i < d.length; i++) { var w = Math.random() * 2 - 1; l = l * .82 + w * .18; d[i] = w * .5 + l * 1.4; } return b; }
  function Audio(S) {
    var a = null, nz, bed, bedG, out, me = {};
    function on() { var c = S.ctx(); if (!c) { if (bedG) bedG.gain.value = 0; return null; } if (!a) { a = c; nz = Noise(a); out = a.createDynamicsCompressor(); var m = a.createGain(); m.gain.value = .84; out.connect(m); m.connect(a.destination);
      bed = a.createBufferSource(); bed.buffer = nz; bed.loop = true; bed.playbackRate.value = .55; var f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 620; f.Q.value = .5; bedG = a.createGain(); bedG.gain.value = 0; bed.connect(f); f.connect(bedG); bedG.connect(out); bed.start(); } return a; }
    function burst(t, dur, type, freq, q, vol, rate) { var s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = nz; s.loop = true; s.playbackRate.value = rate || 1; f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0004, t + dur); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + dur + .02); return f; }
    function ring(t, f, dur, vol, type) { var o = a.createOscillator(), g = a.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0004, t + dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .02); return o; }
    me.crowd = function (x) { if (on()) bedG.gain.setTargetAtTime(.05 + .34 * x * x, a.currentTime, .22); };
    me.crack = function (q) { if (!on()) return; var t = a.currentTime; burst(t, .035, 'highpass', 2400, .7, .9 * (.4 + q)); burst(t, .09, 'bandpass', 1350 + 500 * q, 2.2, 1.5 * (.35 + q)); [[438, .09, .34], [905, .07, .42], [1620, .045, .36], [2550, .03, .2]].forEach(function (r) { ring(t, r[0] * (.9 + .14 * q), r[1] * (1 + q), r[2] * (.3 + q), 'triangle'); }); ring(t, 118, .16, .5 * q); if (q > .7) burst(t + .11, .5, 'bandpass', 900, .8, .16); };
    me.swish = function () { if (!on()) return; var t = a.currentTime, f = burst(t, .22, 'bandpass', 500, 1.2, .30); f.frequency.exponentialRampToValueAtTime(1900, t + .12); };
    me.pop = function () { if (!on()) return; var t = a.currentTime; burst(t, .06, 'lowpass', 900, 1, 1.1); ring(t, 150, .1, .5); };
    me.throwIt = function () { if (!on()) return; burst(a.currentTime, .12, 'bandpass', 1500, 1, .07); };
    me.roar = function (v) { if (!on()) return; var t = a.currentTime; [[520, .9], [980, .75], [1750, .35]].forEach(function (r) { var s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = nz; s.loop = true; s.playbackRate.value = .8; f.type = 'bandpass'; f.frequency.value = r[0]; f.Q.value = .9; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(r[1] * .42 * v, t + .35); g.gain.setTargetAtTime(.0001, t + 1.3, .75); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + 5); });
      for (var i = 0; i < 4 * v; i++) { var o = ring(t + .3 + Math.random() * 1.4, 1700 + Math.random() * 900, .4, .03, 'sine'); o.frequency.linearRampToValueAtTime(2700 + Math.random() * 700, t + 2.2); } };
    me.groan = function () { if (!on()) return; var t = a.currentTime, f = burst(t, 1.1, 'bandpass', 620, 1.4, .26, .6); f.frequency.linearRampToValueAtTime(300, t + 1); };
    me.boom = function () { if (!on()) return; var t = a.currentTime + .1; burst(t, .8, 'lowpass', 170, .8, .75, .5); burst(t + .18, .7, 'highpass', 3000, .5, .05); };
    me.organ = function (up) { if (!on()) return; var t = a.currentTime + .05; (up ? [392, 440, 523, 659, 784] : [330, 392, 330, 262]).forEach(function (f, i) { [1, 2, 3].forEach(function (h) { ring(t + i * .13, f * h, i === 4 ? .9 : .2, .07 / h, 'sine'); }); }); };
    me.step = function (v) { if (!on()) return; var t = a.currentTime; burst(t, .07, 'lowpass', 420, .9, .55 * (v || 1), .7); };
    me.slide = function () { if (!on()) return; var t = a.currentTime, f = burst(t, .75, 'bandpass', 1500, .6, .55, .8); f.frequency.exponentialRampToValueAtTime(500, t + .6); burst(t, .16, 'lowpass', 260, 1, .9, .6); };
    /* somebody yells it: the phone's own voice, when it has one */
    me.yell = function (w) {
      if (!on()) return; var t = a.currentTime; burst(t, .16, 'bandpass', 950, 2.2, .3); var v = window.speechSynthesis; if (!v || S.muted || !window.SpeechSynthesisUtterance) return;
      try { v.cancel(); var u = new window.SpeechSynthesisUtterance(w + '!'); u.lang = 'en-US'; u.rate = 1.35; u.pitch = 1.15; u.volume = 1; v.speak(u); } catch (e) {}
    };
    me.hush = function () { if (bedG) bedG.gain.setTargetAtTime(0, a.currentTime, .05); };
    me.stop = function () { if (bed) { try { bed.stop(); } catch (e) {} bed = null; a = null; } };
    return me;
  }

  /* ---------- one visit to the ballpark ---------- */
  function visit(api, lv) {
    var tok = api.G.tok, el = document.createElement('div'), root = document.getElementById('game'), me = store(), P = api.P;
    var Z = window.ZTC || {}, look = { tp: Z.tp || '#5C068C', ta: Z.ta || '#FFC93D', name: Z.name || 'Basepaths' }; if (Z.bd) { look.tp = '#5C068C'; look.ta = '#F2B632'; look.name = 'BigDawgz'; } look.own = own(Z);
    look.short = look.name.replace(/\s*\d+U$/i, '').slice(0, 14);
    var nm = (P.data.n || me.name || 'Slugger').split(/\s+/), last = (/^\d+$/.test(nm[nm.length - 1]) ? nm.join(' ') : nm[nm.length - 1]).slice(0, 12); me.no = numberOf(me, P); if (me.skin == null) me.skin = 1; me.lefty = me.lefty || 0;
    root.className = 'fxapp'; el.className = 'd3'; paint(el, look.tp, look.ta);
    el.innerHTML = '<canvas class="d3c" aria-label="Home Run Derby. A hitter in a ballpark at night."></canvas><div class="d3h"></div><div class="d3m"></div>';
    document.body.appendChild(el); document.body.classList.add('d3on'); if (/Test copy/.test(document.body.textContent)) el.style.setProperty('--dn', '16px');
    var cv = el.querySelector('canvas'), hud = el.querySelector('.d3h'), menu = el.querySelector('.d3m'), draw = null, snd = Audio(api.S), raf = 0, gone = false, logo = null, mine = null, cardUp = false, H = null, Y = null, seen = 0, playing = false, onOver = null, lob = null, duel = null, hintLeft = me.played ? 0 : 3;
    var stage = Stage(cv, el, { stop: function () { cancelAnimationFrame(raf); snd.hush(); }, go: function () { if (gone || !draw) return; prev = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); }, playing: function () { return playing; }, sorry: function (e) { if (gone) return; cancelAnimationFrame(raf); playing = false; draw = null; sorry(e); } });
    function hush() { if (!document.hidden) return; snd.hush(); if (playing && draw && !el.dataset.fixed) stage.pause(); }
    document.addEventListener('visibilitychange', hush);
    function leave() { if (gone) return; gone = true; document.removeEventListener('visibilitychange', hush); cancelAnimationFrame(raf); if (lob) lob.close(); snd.stop(); if (draw) draw.end(); el.remove(); document.body.classList.remove('d3on'); ['keydown', 'resize'].forEach(function (k, i) { window.removeEventListener(k, [keys, size][i]); }); window.__d3 = null; }
    function quit() { leave(); location.href = './'; }
    function toMenu() { if (lob) { lob.close(); lob = null; } setup(); }
    var lvMine = lv; // a team game can be on another level; his own comes back after it
    function level(n) { lvMine = n; BPToday.level('derby3', n); api.S.ctx(); setup(); }
    function sorry(e) { if (window.console) console.error(e); menu.className = 'd3m'; menu.innerHTML = wontLoad(e); }

    var state = { team: rgb(look.tp), gold: rgb(look.ta), skin: TINT[me.skin], dark: me.skin > 2, ghost: 0, blur: 0, coachSkin: TINT[2], fire: 0, flying: 0, crowd: 1, flash: 0, hit: 0, trail: [.5, .5, .55], fat: 1, exposure: 1.10 };
    var prev = 0, pace = Pace(state, size);
    function size() { if (!draw) return; var d = Math.min(window.devicePixelRatio || 1, 2) * pace.scale; draw.size(Math.max(2, Math.round(cv.clientWidth * d)), Math.max(2, Math.round(cv.clientHeight * d))); }
    function arr(T, at) { return new T(kit.e.memory.buffer, at[0], at[1]); }
    function tick(now) {
      if (gone) return; if (!api.alive(tok)) return leave(); raf = requestAnimationFrame(tick);
      var dt = Math.max(0, Math.min((now - prev) / 1000 || .016, .1)); // the first frame's time can be a hair before prev
      prev = now; advance(dt);
      if (document.visibilityState === 'visible' && !el.dataset.fixed) pace.tick(dt);
    }
    function advance(dt) {
      var e = kit.e, a = kit.a; e.d_frame(kit.game, dt, cv.clientWidth / Math.max(1, cv.clientHeight), a.joints[0], a.joints[1], a.swingAt[0], a.swingAt[1], a.swingTurn[0], a.swingTurn[1], a.pitchAt[0], a.pitchAt[1], a.pitchTurn[0], a.pitchTurn[1], a.walkAt[0], a.walkAt[1], a.walkTurn[0], a.walkTurn[1], kit.sparks, kit.nSparks, kit.out, 920);
      var o = arr(Float32Array, [kit.out, 920]); H = o.subarray(844, 896); Y = o.subarray(912, 915); words();
      state.flying = H[0] === 4 ? 1 : 0; state.blur = playing && H[0] === 7 ? 1 : 0; state.ghost += ((playing && H[0] >= 1 && H[0] <= 3 && !H[43] && !Y[1] ? .92 : 0) - state.ghost) * Math.min(1, dt * (H[43] ? 22 : 9)); var hot = H[16] >= 3; state.fire += ((hot && playing ? 1 : 0) - state.fire) * Math.min(1, dt * 4); state.hit *= Math.exp(-dt * 6); state.flash *= Math.exp(-dt * 2.2);
      state.trail = H[0] !== 4 ? [.10, .10, .12] : hot ? [2.2, .7, .10] : H[17] ? [1.8, 1.0, .15] : H[3] > 95 ? [.95, .88, .62] : [.35, .35, .4]; state.fat = H[0] === 4 ? 1.5 : .8; snd.crowd(o[58]); cast(o, dt); if (eye && eye.cut) vanish(o); draw.frame(o, arr(Float32Array, [kit.sparks, kit.nSparks]), state);
    }

    /* ---------- real at-bats: a rival club in the field behind a real pitcher, and your own teammates on base ---------- */
    var nine = null, nineWait = null, prints = new Float32Array(36), crew = null, foes = null, clubId = '';
    function callNine() { // the players' moves come from Gold Glove's engine, fetched the first time they are needed
      if (nineWait) return nineWait; if (!window.S3Field) return nineWait = Promise.resolve();
      return nineWait = Promise.all([get('../diamond3d/diamond.wasm').then(function (b) { return WebAssembly.instantiate(b, {}); }), get('../diamond3d/moves.bin'), get('../steal3d/moves.bin')]).then(function (r) {
        if (gone || !draw) return; var e = r[0].instance.exports; if (e.__wasm_call_ctors) e.__wasm_call_ctors();
        function room(n) { var p = e.blood_alloc(n, 16) >>> 0; if (!p) throw new Error('memory'); new Uint8Array(e.memory.buffer, p, n).fill(0); return p; }
        function open(b) { var z = new Uint8Array(b), n = z.length, size = z[n - 4] | z[n - 3] << 8 | z[n - 2] << 16 | z[n - 1] << 24, zp = room(n), out = room(size); new Uint8Array(e.memory.buffer, zp, n).set(z); if (e.d_unpack(zp, n, out, size) >>> 0 !== size) throw new Error('poses'); e.blood_free(zp, n); return [out, size]; }
        var s = open(r[2]), sh = new Uint32Array(e.memory.buffer, s[0], 8), la = sh[2], lb = sh[3]; draw.farMesh(new Uint16Array(e.memory.buffer.slice(s[0] + s[1] - (la + lb) * 2, s[0] + s[1]))); e.blood_free(s[0], s[1]);
        var bin = open(r[1])[0], h = new Uint32Array(e.memory.buffer, bin, 8), F = h[1], nb = h[2], p = bin + 32, jp = room(300); new Float32Array(e.memory.buffer, jp, 75).set(new Float32Array(kit.e.memory.buffer, kit.a.joints[0], 75));
        nine = { e: e, a: [jp, 75, p, F * 3, p + F * 12 + nb * 28, F * 96], st: room(8192), info: room(160), out: room(3508 * 4), from: kit.e.blood_alloc(160, 16) >>> 0, far: [[0, la], [la, lb]] };
      }).catch(function () { nineWait = null; }); // without them the at-bat still works, against the pitcher alone
    }
    function club9(id) {
      if (clubId === id || !draw) return; clubId = id; var RO = window.ROSTER, t = RO.team(id), L = RO.players.filter(function (p) { return p.team === id; }), k = { tp: t.tp, ta: t.ta, name: t.name, short: t.short };
      crew = ['P', '1B', '2B', 'SS', '3B', 'LF', 'CF', 'RF'].map(function (pos, i) { return L.filter(function (p) { return p.pos === pos; })[0] || L[i % L.length]; }); foes = { team: rgb(t.tp), gold: rgb(t.ta) };
      draw.picture('foeP', jersey(k, crew[0].num, crew[0].last, RO.badge(id))); for (var i = 0; i < 5; i++) draw.picture('foe' + i, jersey(k, crew[i + 1].num, crew[i + 1].last, RO.badge(id))); draw.picture('them', RO.badge(id)); draw.picture('mate', jersey(look, 12, look.short || look.name.slice(0, 12), capLogo));
    }
    function field9(V) { callNine(); club9(V && V.p ? V.p.team : Math.random() < .5 ? 'rac' : 'gee'); }
    function cast(o, dt) {
      if (!(ab || eye || kn) || !nine || !crew) { state.field = null; return; } var e = nine.e, a = nine.a, i, n = 0, men = [], J = ab && JOBS[H[46] - 1], on = kn ? kn.q ? kn.q.mask : 0 : J ? J[2] : 0;
      kit.e.d_play(kit.game, nine.from, 40); var P = new Float32Array(kit.e.memory.buffer, nine.from, 40); new Float32Array(e.memory.buffer, nine.info, 40).set(P); var fast = H[0] === 4 ? H[39] - (nine.t || 0) : dt; if (fast < 0 || H[0] !== nine.ph) fast = dt; nine.t = H[39]; nine.ph = H[0];
      e.n_frame(nine.st, nine.info, 40, on, Math.min(fast, .3), o[16], o[18], a[0], a[1], a[2], a[3], a[4], a[5], nine.out, 3508); var b = new Float32Array(e.memory.buffer, nine.out, 3508), I = b.subarray(3456);
      for (i = 0; i < 12; i++) { if (!I[i * 4] || I[i * 4 + 3] < 1.6) continue; var q = i > 10 ? crew[5] : crew[i + 1], ours = i > 6 && i < 11; men.push({ at: i * 288, ours: ours, glove: !ours, gear: i === 11, jersey: ours ? i === 10 ? 'jersey' : 'mate' : 'foe' + Math.min(i, 4), skin: i === 10 ? state.skin : TINT[ours ? i - 6 : q.skin], dark: i === 10 ? state.dark : !ours && q.skin > 2 }); prints[n * 3] = I[i * 4 + 1]; prints[n * 3 + 1] = I[i * 4 + 2]; prints[n * 3 + 2] = 1; n++; }
      state.held = P[8]; if (I[48]) { o[52] = I[49]; o[53] = I[50]; o[54] = I[51]; }
      var ran = I[40] > 0 && (H[0] === 4 || H[0] === 5 || H[0] === 8); state.feet = prints; state.feetN = n; state.field = { men: men, bones: b, far: nine.far, team: foes.team, gold: foes.gold, skin: TINT[crew[0].skin], dark: crew[0].skin > 2, gone: ran };
    }

    /* ---------- broadcast words and the aiming circle ---------- */
    var ui = {};
    function buildHud(round) {
      hud.innerHTML = '<div class="d3top"><button class="d3x" data-d="quit" aria-label="Stop and go back"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><div class="d3bug"><span class="d3hr"><b>0</b><small>HR</small></span><span class="d3who"><b>' + esc(last) + '</b><small>' + round + '</small></span><span class="d3pips" role="img"></span></div><button class="d3x" data-d="mute" aria-label="Sound"></button></div>' +
        '<svg class="d3aim" viewBox="-60 -60 120 120" aria-hidden="true"><circle class="ring" r="50"/></svg><i class="d3zone"></i><i class="d3spot"></i>' +
        '<div class="d3foe" aria-live="polite"></div><div class="d3live"><b></b><small>feet</small></div><button class="d3ff" data-d="ff" type="button"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 5l9 7-9 7zM12 5l9 7-9 7z"/></svg><span>Speed up</span></button><button class="d3tn" type="button"><span>Turn away</span></button><div class="d3call" role="status" aria-live="polite"></div><div class="d3tell"></div><div class="d3hint"></div><div class="d3rep"></div>';
      ['hr b', 'pips', 'aim', 'zone', 'spot', 'live', 'call', 'tell', 'hint', 'ff', 'tn', 'foe', 'rep'].forEach(function (k) { ui[k.split(' ')[0]] = hud.querySelector('.d3' + k); }); ui.ring = hud.querySelector('.ring'); mute(); ui.ff.addEventListener('pointerdown', function (ev) { ev.preventDefault(); hurry(); }); ui.tn.addEventListener('pointerdown', function (ev) { ev.preventDefault(); ev.stopPropagation(); duck(); });
    }
    function mute() { var b = hud.querySelector('[data-d=mute]'); if (b) b.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>' + (api.S.muted ? '<path d="M17 9l5 6M22 9l-5 6"/>' : '<path d="M17 8.5a5 5 0 0 1 0 7M19.6 6a8.5 8.5 0 0 1 0 12"/>') + '</svg>'; }
    var total = 0, need = '';
    function pips() { var left = H[1], n = Math.max(total, left), h = ''; for (var i = n - 1; i >= 0; i--) h += '<i class="' + (i < left ? 'on' : '') + (i === 0 ? ' gold' : '') + '"></i>'; if (ui.pips._h !== h) { ui.pips._h = h; ui.pips.innerHTML = h; ui.pips.setAttribute('aria-label', left + ' swings left'); } }
    function call(t, sub, cls) { ui.call.className = 'd3call'; void ui.call.offsetWidth; ui.call.style.setProperty('--n', Math.max(9, t.length)); ui.call.innerHTML = '<b>' + t + '</b>' + (sub ? '<small>' + sub + '</small>' : ''); ui.call.className = 'd3call on ' + (cls || ''); }
    function say(d) { draw.picture('screen', board(look, logo, d)); }
    function tally(line) { say({ name: last, hr: H[2], left: H[1], line: line || need }); }
    /* the one thing to take from a round of swings */
    var cuts = [];
    function lesson() {
      var n = cuts.length; if (n < 3) return ''; function c(k) { return cuts.filter(function (s) { return s === k; }).length; }
      var T = { early: ['You were early on ', 'Hold on longer. Let the ball get closer before you let go.'], late: ['You were late on ', 'Let go sooner.'], top: ['Your bat was over the ball on ', 'Slide it down to the pitch.'], under: ['Your bat was under the ball on ', 'Slide it up to the pitch.'], side: ['The ball was off the end or the handle on ', 'Slide the bat across to the pitch.'] };
      var k = Object.keys(T).sort(function (a, b) { return c(b) - c(a); })[0], m = c(k), g = c('');
      return '<p class="d3tip">' + (m >= Math.max(2, n * .3) ? '<b>' + T[k][0] + (m === n ? 'every swing' : m + ' of ' + n + ' swings') + '.</b> ' + T[k][1] : g >= n * .6 ? '<b>On time and square on ' + (g === n ? 'every swing' : g + ' of ' + n + ' swings') + '.</b> Keep that up.' : '<b>A bit of everything.</b> Get the bat to the pitch first, then think about when to let go.') + '</p>';
    }
    function feedback() {
      var late = H[9], a = Math.abs(late), q = H[8], aim = H[7], w = [74, 56, 45, 36][lv], word = q > .93 ? 'Perfect' : late < 0 ? (a > w * 1.1 ? 'Very early' : 'Early') : (a > w * 1.1 ? 'Very late' : 'Late');
      // where on the barrel the ball hit
      var w0 = cv.clientWidth, h0 = cv.clientHeight, r0 = H[12] * h0, bx = Math.max(-1.7, Math.min(1.5, (H[13] - H[10]) * w0 / (r0 * 1.35))) * (me.lefty ? -1 : 1), by = Math.max(-1.6, Math.min(1.6, (H[14] - H[11]) * h0 / r0));
      cuts.push(aim <= .6 && (q > .6 || aim < q) ? Math.abs(by) >= Math.abs(bx) ? by > 0 ? 'top' : 'under' : 'side' : q <= .6 ? late < 0 ? 'early' : 'late' : '');
      ui.tell.innerHTML = '<svg class="d3bat" viewBox="0 0 200 56" aria-hidden="true"><path d="M4 23q-3 0-3 5t3 5l5-2 62 0q30 0 52 7 44 5 66 2 8-2 8-12t-8-12q-22-3-66 2-22 7-52 7L9 25z"/><circle cx="' + (156 + bx * 24) + '" cy="' + (28 + by * 15) + '" r="8"/></svg><div class="d3bar" aria-hidden="true"><i style="left:' + Math.max(3, Math.min(97, 50 + late / w * 22)) + '%"></i></div><p><span>Timing <b class="' + (q > .93 ? 'p' : q > .6 ? 'g' : 'o') + '">' + word + '</b></span><span>Contact <b class="' + (aim > .9 ? 'p' : aim > .6 ? 'g' : 'o') + '">' + (H[3] <= 0 ? 'None' : aim > .9 ? 'Perfect' : aim > .6 ? 'Solid' : 'Off the mark') + '</b></span></p>' + (H[3] > 0 ? '<p class="n"><span><b>' + Math.round(H[3]) + '</b> mph</span><span><b>' + Math.round(H[4]) + '°</b> launch</span></p>' : '');
      ui.tell.className = 'd3tell on';
    }
    function event(k) {
      if (k === 4 || k === 5) BPToday.add('derby3');
      if (eye && eyeEvent(k)) return;
      if (ab && abEvent(k)) return;
      if (k === 1) { ui.tell.className = 'd3tell'; ui.call.className = 'd3call'; tally(); if (H[17]) call('Gold ball', 'Homer and you keep swinging', 'gold sm'); }
      if (k === 2) snd.throwIt();
      if (k === 3) snd.swish();
      if (k === 4) { tally(); var q = H[7] * H[8]; snd.crack(Math.min(1, q)); state.hit = q; if (navigator.vibrate) try { navigator.vibrate(q > .8 ? 40 : 15); } catch (x) {} feedback(); if (H[7] > .9 && H[8] > .93) call('Perfect Perfect', '', 'pp sm'); if (H[5] > 370) snd.roar(.45); hintLeft = Math.max(0, hintLeft - 1); }
      if (k === 5) { feedback(); call('Swing and a miss', H[7] ? '' : '', 'bad sm'); snd.pop(); snd.groan(); hintLeft = Math.max(0, hintLeft - 1); }
      if (k === 6) { snd.pop(); call('Let it go', 'No swing used', 'sm'); }
      if (k === 7) { snd.roar(1); state.flash = 1; ui.hr.textContent = H[2]; }
      if (k === 8 && H[25] || k === 11) { var f = Math.round(H[5]), over = Math.round(H[40]); call(k === 11 ? 'Off the scoreboard' : f >= 450 ? 'Out of this world' : f >= 425 ? 'Crushed' : H[16] === 3 ? 'On fire' : 'Home run', f + ' feet' + (over >= 1 ? '<em>Over the wall by ' + over + ' ft</em>' : '<em>Just cleared the wall</em>'), 'hr'); say({ big: k === 11 ? 'OFF THE BOARD!' : 'HOME RUN!', sub: f + ' FT' }); if (H[16] === 3) snd.organ(true); }
      if (k === 9 && !H[25] && H[41] && H[19] > 9.9) { call('Bounced over', 'Ground-rule double', 'sm bad'); snd.groan(); }
      else if (k === 9 && !H[25]) { call(H[4] > 48 ? 'Popped up' : H[4] < 9 ? 'On the ground' : H[5] > 330 ? 'Just short' : 'In the park', Math.round(H[5]) + ' feet', 'sm bad'); snd.groan(); }
      if (k === 10) { call('Foul ball', '', 'sm bad'); snd.groan(); }
      if (k === 13) { snd.boom(); state.flash = 1; }
      if (k === 12 && onOver) { var fn = onOver; onOver = null; fn(H[2], H[20]); }
    }
    function words() {
      var n = H[29]; if (n - seen > 8) seen = n - 8; if (playing) { for (; seen < n; seen++) event(H[30 + seen % 8]); } else seen = n;
      if (!playing) return; flight = H[0] === 3 ? Math.max(flight, H[44]) : 0; if (duel) duel.watch(); if (cardUp && H[0] !== 7) dropCard(); var ph = H[0], w = cv.clientWidth, h = cv.clientHeight, aim = ph >= 1 && ph <= 3 && !H[43] && !Y[1]; if (eye) eyeTop(); else if (ab) abTop(); else pips(); hud.classList.toggle('walk', ph === 7); ui.ff.classList.toggle('on', !eye && (ph === 4 || ph === 5 && H[3] > 0 && H[43])); ui.ff.classList.toggle('go', !!H[42]); ui.tn.classList.toggle('on', !!ab && !eye && !!Y[2]); ui.tn.classList.toggle('now', lv === 0 && ph === 3 && !!Y[0] && !Y[1]);
      ui.aim.style.opacity = aim && !eye ? 1 : 0; var zone = aim || eye && ph > 0 && ph < 6; var R = H[12] * h; ui.aim.style.transform = 'translate(' + (H[13] * w) + 'px,' + (H[14] * h) + 'px) scale(' + R / 50 + ')';
      // green once the barrel is on the ball
      var ox = (H[13] - H[10]) * w / (R * 1.35), oy = (H[14] - H[11]) * h / R, on = ph === 3 && ox * ox + oy * oy < .3; hud.classList.toggle('lined', on && !eye);
      ui.zone.style.cssText = 'opacity:' + (zone ? 1 : 0) + ';left:' + H[21] * w + 'px;top:' + H[22] * h + 'px;width:' + (H[23] - H[21]) * w + 'px;height:' + (H[24] - H[22]) * h + 'px';
      // the closing ring (Easy and Medium) and the mark where the ball will cross (Easy)
      var k = H[15]; ui.ring.style.opacity = !bunting() && lv < 2 && k > -.25 && ph === 3 ? 1 : 0; ui.ring.setAttribute('r', 21 + Math.max(0, k) * 78); ui.ring.classList.toggle('now', k < .13);
      ui.spot.style.opacity = eye ? ph === 5 ? 1 : 0 : ph === 3 && lv === 0 && k > -.3 ? .95 : ph === 3 && lv === 1 && k < .6 && k > -.3 ? .8 : 0; ui.spot.style.transform = 'translate(' + H[13] * w + 'px,' + H[14] * h + 'px)';
      var fly = ph === 4 && H[5] > 250 && !(H[25] && H[39] < .3); ui.live.style.opacity = ph === 4 && H[18] > 60 && !(ab && (H[4] < 18 || state.held)) ? 1 : 0; if (fly || ph === 4) ui.live.firstChild.textContent = Math.round(Math.min(H[18], H[5]));
      ui.hint.innerHTML = eye ? hintLeft > 0 && ph >= 1 && ph <= 3 ? (eye.cut ? 'It <b>disappears</b> partway.<br>Strike? Tap. Ball? Do nothing.' : '<b>Strike?</b> Tap to swing.<br><b>Ball?</b> Do nothing.') : '' : bunting() ? ph >= 1 && ph <= 3 && !H[43] ? 'Slide the <b>bat</b> to the top of the ball.<br>A ball? <b>Let go</b> to pull back.' : '' : hintLeft > 0 && ph >= 1 && ph <= 3 ? (finger == null && !matchMedia('(hover:hover)').matches ? '<b>Hold</b> your thumb down<br>to get the bat ready.' : 'Slide to move the <b>bat</b>.<br><b>Let go</b> when the ' + (lv < 2 ? 'ring closes' : 'ball gets there') + '.' + (ab ? ' A ball? Keep holding.' : '')) : '';
    }

    /* ---------- real at-bats: a count, balls to take, changeups, and a job to do ---------- */
    var ab = null, JOBS = [['Nobody on', 'Get a pitch you like and hit it hard.', 0], ['Runner on third, one out', 'The infield is back. A fly ball or a ground ball up the middle scores him.', 4], ['Runner on second, nobody out', 'Move him to third. Hit it to the right side.', 2], ['Runner on third, infield in', 'A ground ball gets him thrown out at home. Hit it in the air.', 4], ['Two strikes', 'Protect the plate. If it’s close, swing.', 0], ['Hit and run', 'The runner on first leaves with the pitch. Swing no matter where it is, and hit it on the ground.', 1], ['Ahead 3 and 1', 'He has to throw a strike. Swing only if it’s the pitch you want.', 0], ['Sacrifice bunt', 'Runner on first, nobody out. Give up your out to move him to second. Hold the bat at the top of the zone and only go down, so it stays on the ground.', 1], ['Nobody on', 'Hit it where it’s pitched. Inside, meet it out front and pull it. Outside, let it get deep and hit it the other way.', 0]], BUNT = 8, WHERE = 9;
    function bunting() { return !!ab && H[46] === BUNT; }
    var OUTS = ['', 'Home run', 'Base hit', 'Ground out', 'Fly out', 'Lined out', 'Popped up', 'Struck out swinging', 'Struck out looking', 'Walk', 'Runner thrown out at second', 'Good bunt, runner at second', 'Popped up the bunt', 'Bunted foul, strike three', 'Hit by the pitch, take your base', 'Hit by the pitch, take your base'], WORK = { turn: 'turning away when a pitch is coming at you', stay: 'staying in on strikes',  bunt: 'getting the bat on top of the ball when you bunt', pull: 'pulling the bat back when the bunt pitch is a ball', chase: 'letting balls go by', look: 'swinging at strikes when you have two on you', change: 'keeping your hands back on the changeup', early: 'letting the ball get deeper', late: 'starting your swing sooner', under: 'keeping the bat up on the ball', top: 'getting the bat under the ball', job: 'hitting it where the team needs it', run: 'swinging at every pitch on a hit and run', roll: 'hitting the outside pitch the other way', jam: 'meeting the inside pitch out in front' };
    function bases(on) { return '<svg class="d3dia" viewBox="0 0 46 34" aria-hidden="true">' + [[34, 20, 1], [23, 9, 2], [12, 20, 4]].map(function (b) { return '<rect x="' + (b[0] - 6) + '" y="' + (b[1] - 6) + '" width="12" height="12" transform="rotate(45 ' + b[0] + ' ' + b[1] + ')" class="' + (on & b[2] ? 'on' : '') + '"/>'; }).join('') + '</svg>'; }
    function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
    var MAN = ['first', 'second', 'short', 'third', 'left', 'center', 'right'];
    function whoGot(r) { // the man who made the play, the way a scorebook says it
      if (!nine) return ''; var w = MAN[new Float32Array(kit.e.memory.buffer, nine.from, 40)[3]]; return w ? ' to ' + w : ''; }
    function abTop() {
      var b = Math.floor(H[47] / 10), k = H[47] % 10, h = '<b>' + Math.min(b, 3) + '-' + Math.min(k, 2) + '</b>'; if (ui.pips._h !== h) { ui.pips._h = h; ui.pips.innerHTML = h; ui.pips.className = 'd3pips count'; ui.pips.setAttribute('aria-label', plural(b, 'ball') + ', ' + plural(k, 'strike')); }
      var g = String(H[51]); if (ui.hr.textContent !== g) ui.hr.textContent = g; var t = Math.min(ab.n, ab.n - H[1] + 1) + ' of ' + ab.n; if (ab.t !== t) { ab.t = t; hud.querySelector('.d3who b').textContent = t; } var j = H[46] ? ['Nobody on', 'Man on third', 'Man on second', 'Infield in', 'Two strikes', 'Hit and run', 'Ahead 3 and 1', 'Sacrifice bunt', 'Inside, outside'][H[46] - 1] : ''; if (ab.mix && j) j = 'Changeups'; if (ab.j !== j) { ab.j = j; hud.querySelector('.d3who small').textContent = j; }
    }
    function where(p) { return p.y > 1 ? 'low' : p.y < 0 ? 'high' : (p.x > 1) === !me.lefty ? 'outside' : 'inside'; }
    /* each pitch keeps the count it was thrown on. keep: close enough, with two strikes, that swinging was right. by, bx: where the ball was from the middle of the bat */
    function pitched(k) { var r0 = H[12] * cv.clientHeight || 1, p = { b: ab.b, k: ab.k, run: H[46] === 6, bunt: H[46] === BUNT, bx: (H[13] - H[10]) * cv.clientWidth / (r0 * 1.35), by: (H[14] - H[11]) * cv.clientHeight / r0, x: (H[13] - H[21]) / (H[23] - H[21]), y: (H[14] - H[22]) / (H[24] - H[22]), zone: !!H[49], ch: !!H[48], swung: k !== 6, hit: k === 4, late: H[9], t: H[8], la: H[4], ev: H[3], spray: H[6] }; p.him = !!Y[0]; p.away = Y[1]; p.keep = !p.bunt && p.swung && !p.zone && p.k === 2 && Math.max(-p.x, p.x - 1, 0) * .5 < .15 && Math.max(-p.y, p.y - 1, 0) * .6 < .15; ab.cur.push(p); if (k === 6) BPToday.add('derby3');
      if (k === 6 && p.him) return; if (k === 6 && !p.zone) ab.b++; else ab.k = k === 4 ? Math.min(2, ab.k + 1) : ab.k + 1; }
    function abEvent(k) {
      if (k === 16) { ui.tell.className = 'd3tell'; ui.call.className = 'd3call'; ab.cur = []; var J = ab.duck ? ['Nobody on', 'Hit the strikes. If one is coming at you, turn away from it.', 0] : ab.mix ? ['Fastball or changeup', 'About half of each. Be ready for the fastball every time, and keep your hands back when it’s slower.', 0] : JOBS[H[46] - 1], b = Math.floor(H[47] / 10), c = H[47] % 10; ab.b = b; ab.k = c; say({ big: J[0].toUpperCase().split(',')[0], sub: b + '-' + c + ' COUNT' });
        ui.rep.innerHTML = '<header>' + bases(J[2]) + '<h3>' + J[0] + '</h3></header><p>' + J[1] + '</p><p class="s">' + (b || c ? 'The count is ' + plural(b, 'ball') + ' and ' + plural(c, 'strike') + '.' + (b > c && H[46] < 6 ? ' That’s a hitter’s count, so look for a good one.' : '') : 'No balls, no strikes. The box is the strike zone.') + '</p><button type="button" class="d3go" data-d="on">Step in</button>'; ui.rep.className = 'd3rep on'; return true; }
      if (k === 1) { ui.tell.className = 'd3tell'; if (!/ on /.test(ui.call.className + ' ')) ui.call.className = 'd3call'; return true; }
      if (k === 4 || k === 5 || k === 6) pitched(k);
      if (k === 4 && bunting()) { snd.crack(.22); state.hit = .2; if (navigator.vibrate) try { navigator.vibrate(12); } catch (x) {} hintLeft = Math.max(0, hintLeft - 1); if (H[4] > 0) call('Popped up', 'Your bat was under it', 'bad sm'); else if (H[27]) call('It’s down', '', 'pp sm'); return true; }
      if (k === 5 && bunting()) { snd.pop(); snd.groan(); hintLeft = Math.max(0, hintLeft - 1); call('Missed it', H[49] ? '' : 'That was a ball', 'bad sm'); return true; }
      if (k === 4) { snd.crack(Math.min(1, H[7] * H[8])); state.hit = H[7] * H[8]; if (navigator.vibrate) try { navigator.vibrate(H[7] * H[8] > .8 ? 40 : 15); } catch (x) {} feedback(); hintLeft = Math.max(0, hintLeft - 1); return true; }
      if (k === 5) { feedback(); snd.pop(); snd.groan(); call('Swing and a miss', H[46] === 6 ? 'The runner is on his own' : Y[0] ? 'That was coming at you' : H[49] ? H[48] ? 'Changeup' : '' : 'That was a ball', 'bad sm'); return true; }
      if (k === 6 && Y[0]) { snd.pop(); if (navigator.vibrate) try { navigator.vibrate(30); } catch (x) {} if (Y[1] !== 2) snd.groan(); call('Hit by the pitch', Y[1] === 2 ? 'Good turn' : Y[1] ? 'You turned too late' : 'You have to turn', Y[1] === 2 ? 'pp sm' : 'bad sm'); return true; }
      if (k === 6 && Y[1] && H[46] !== 6) { snd.pop(); call(H[49] ? 'Strike' : 'Ball', H[49] ? 'You turned away from a strike' : 'That one wasn’t going to hit you', H[49] ? 'bad sm' : 'sm'); return true; }
      if (k === 6 && H[46] === 6) { snd.pop(); call('You took it', 'The runner is on his own', 'bad sm'); return true; }
      if (k === 6) { snd.pop(); call(H[49] ? 'Strike' : 'Ball', H[49] ? 'It caught the zone' : bunting() ? 'Nothing to bunt there' : 'Good eye', H[49] ? 'bad sm' : 'pp sm'); return true; }
      if (k === 9 || k === 14) return true;
      if (k === 15) { report(); return true; }
      return false;
    }
    /* what happened and the one thing to do about it */
    function judge() {
      var r0 = H[50], job = H[46] - 1, L = ab.cur[ab.cur.length - 1] || {}, good = H[51] > ab.good, right = L.spray > 3, w = [74, 56, 45, 36][lv], a = Math.abs(L.late) > w * .55, t = r0 === 3 && job === 3 ? 'Runner out at home' : OUTS[r0] + (r0 > 1 && r0 < 7 ? whoGot(r0) : ''), fix, why = '', just = 'just ' + (L.zone ? '' : SPOT[where(L)]);
      if (r0 === 10) return [good, t, L.swung ? 'He was running and you missed it. Just get the bat on the ball, even if it’s a weak grounder.' : 'He left with the pitch and you let it go, so the catcher had an easy throw. On a hit and run you swing, ball or strike.', L.swung ? '' : 'run'];
      if (job === 5 && (r0 === 7 || r0 === 8)) return [good, t, r0 === 7 ? 'You’re out, and the catcher can throw him out too. With the runner going, shorten your swing and just get the bat on the ball.' : 'You’re out, and the catcher can throw him out too. On a hit and run you swing, ball or strike.', r0 === 7 ? '' : 'run'];
      if (job === 7) {
        var top = H[24] > H[22] && L.y < .3;
        if (r0 === 11) return [good, t, 'You’re out at first, and that was the plan. ' + (L.zone ? 'The bat was on top of the ball, so it stayed down.' : 'That pitch was ' + where(L) + ', though. Pull it back and take the ball.') + ' One hit can score him now.', L.zone ? '' : 'pull'];
        if (r0 === 12) return [good, t, 'The bat was under the ball. ' + (top ? 'That pitch was up, so start the bat even higher.' : 'Start it at the top of the zone and bend your knees to go down.') + ' In the air, the runner can get doubled off first.', 'bunt'];
        if (r0 === 13) return [good, t, 'A foul bunt with two strikes is an out. That’s the rule, and it’s why most teams swing away once there are two strikes.', 'bunt'];
        if (r0 === 7) return [good, 'Missed the bunt, strike three', L.zone ? 'You were ' + (L.by > 0 ? 'over' : 'under') + ' it. Bend your knees and keep the bat level with your eyes as the ball comes in.' : 'That pitch was ' + where(L) + '. When it’s a ball, pull the bat back.', L.zone ? 'bunt' : 'pull'];
        if (r0 === 8) return [good, t, 'You pulled the bat back on a strike. On a sacrifice, bunt the strikes and pull back on the balls.', 'look'];
      }
      if (job === 8 && L.zone && L.hit) { // where it was pitched against where it went
        var px = me.lefty ? 1 - L.x : L.x, side = px > .67 ? 1 : px < .33 ? -1 : 0, ow = L.spray * (me.lefty ? -1 : 1), far = me.lefty ? 'left' : 'right', near = me.lefty ? 'right' : 'left', went = side > 0 ? ow > -6 ? 1 : -1 : ow < -1 ? -1 : 1;
        if (good) return [good, r0 > 2 ? r0 === 3 ? 'Good swing, ' + t.charAt(0).toLowerCase() + t.slice(1) : 'Good swing, right at somebody' : t, side > 0 ? 'The pitch was outside. You let it get deep and ' + (ow > 14 ? 'hit it to the ' + far + ' side.' : 'hit it back up the middle.') : side < 0 ? 'The pitch was inside. You met it out front and pulled it.' : Math.abs(ow) < 12 ? 'It was over the middle and you hit it back up the middle.' : 'It was over the middle and you hit it hard.', ''];
        if (side > 0 && went < 1) return [good, t, (r0 === 2 ? 'That one found a hole. The pitch was outside and you pulled it, and that’s usually an easy out.' : 'The pitch was outside and you tried to pull it. That’s how you get a weak grounder.') + ' Wait a little longer and hit it to the ' + far + ' side.', 'roll'];
        if (side < 0 && went > -1) return [good, t, 'The pitch was inside and it got in on your hands. Start sooner, meet it out front and pull it to the ' + near + ' side.', 'jam'];
      }
      if (r0 === 14) return [good, t, 'You turned your back to the pitch and tucked in, so it missed your hands and face. You tried to get out of the way, so first base is yours.', ''];
      if (r0 === 15) return [good, t, (L.away ? 'You turned, but too late, so it got you in front. ' : 'You stood there and let it hit you. If you don’t try to get out of the way, an umpire can call it just a ball. ') + 'As soon as it’s coming at you, turn your front shoulder in toward the catcher, tuck your chin and drop the bat.', 'turn'];
      if (L.him && L.swung) return [good, t, 'That pitch was coming at you. When you swing at it, it’s a strike, even if it hits you. Turn away and take first base.', 'turn'];
      if (L.away && r0 === 8) return [good, t, 'You turned away from a strike. Watch it a little longer. The one that hits you starts at you and keeps coming.', 'stay'];
      if (r0 === 9) return [good, 'You walked', 'You made him throw strikes and he couldn’t. A walk is as good as a single.', ''];
      var took = ab.cur.filter(function (p) { return p.zone && !p.swung && !p.him; }).length, cuts = ab.cur.filter(function (p) { return p.swung && !p.him; });
      if (r0 === 8 && took > 1 && !cuts.length) return [good, t, 'You let every strike go by and never swung. Be ready to hit the first good one, and only stop if it’s a ball.' + (job === 1 || job === 3 ? ' Put it in play and the runner has a chance to score.' : ''), 'look'];
      if (r0 === 8) return [good, t, 'With two strikes, swing at anything close. That one was in the zone.' + (job === 1 || job === 3 ? ' Put it in play and the runner has a chance to score.' : ''), 'look'];
      if (good && r0 > 2) t = job === 1 ? r0 === 4 ? 'Sacrifice fly, run scores' : 'Ground ball, run scores' : job === 3 ? 'Sacrifice fly, run scores' : job === 2 ? 'You moved him to third' : job === 4 ? 'You put it in play' : job === 5 ? 'Ground ball, runner safe at second' : 'Hit hard, right at somebody';
      if (good && r0 <= 2) return [good, t, (job === 5 ? 'You put it in play with the runner moving, so he takes an extra base.' : L.zone ? L.ch && !a ? 'That was a changeup, and you kept your hands back.' : 'Good swing at a good pitch.' : L.keep ? 'It was ' + just + ', but with two strikes you have to swing at a close one. Good battle.' : 'You got away with one. That pitch was ' + where(L) + '.') + (job === 2 && right ? ' To the right side, just like you needed.' : job === 3 || job === 1 ? ' The run scores.' : ''), L.zone || L.keep || job === 5 ? '' : 'chase'];
      if (job === 5 && !good) { fix = r0 === 5 ? 'A line drive right at somebody can double him off. Hit the top half of the ball and put it on the ground.' : 'In the air, he has to run all the way back to first. Hit the top half of the ball and put it on the ground.'; why = 'job'; }
      else if (L.keep) fix = 'It was ' + just + '. With two strikes you have to swing at a close one, so that’s the right idea. ' + (r0 === 7 ? 'Shorten your swing and just get a piece of it.' : 'Foul it off and make him throw another.');
      else if (L.b === 3 && !L.zone) { fix = 'At 3 and ' + L.k + ' that pitch was ' + where(L) + '. Let it go and you’re on first base.'; why = 'chase'; }
      else if (!L.zone) { fix = 'That pitch was ' + where(L) + (r0 === 7 ? ' and you swung anyway. ' : ', so there wasn’t much to hit. ') + 'Let it go and make him throw you a strike.'; why = 'chase'; }
      else if (a && L.ch && L.late < 0) { fix = 'That was a changeup and you were ' + (-L.late / 1000).toFixed(2) + ' seconds early. Keep your hands back until you see how fast it is.'; why = 'change'; }
      else if (job === 2 && !good && !right && r0 !== 7) { fix = me.lefty ? 'To pull it to the right side, meet the ball out in front.' : 'To hit it to the right side, let the ball get a little deeper before you swing.'; why = 'job'; }
      else if (job === 1 && !good && r0 === 3) { fix = 'You hit it to the corner, so the runner had to stay at third. Up the middle or deep in the air scores him.'; why = 'job'; }
      else if (job === 3 && !good && r0 === 3) { fix = 'With the infield in, a ground ball doesn’t score him. Keep the bat a little lower and drive it in the air.'; why = 'job'; }
      else if (a && cuts.length > 1 && cuts.every(function (p) { return p.late * L.late > 0 && Math.abs(p.late) > w * .55; })) { fix = 'You were ' + (L.late < 0 ? 'early' : 'late') + ' on every swing, this one by ' + Math.abs(L.late / 1000).toFixed(2) + ' seconds. ' + (L.late < 0 ? 'Watch the ball out of his hand before you start.' : 'Get your front foot down before he lets go, so you’re ready to swing.'); why = L.late < 0 ? 'early' : 'late'; }
      else if (a) { fix = L.late < 0 ? 'You were ' + (-L.late / 1000).toFixed(2) + ' seconds early. Let it get deeper.' : 'You were ' + (L.late / 1000).toFixed(2) + ' seconds late' + (ab.mix && !L.ch ? ' on the fastball. Be ready for it every pitch. You can wait on a slow one, but you can’t catch up to a fast one.' : '. Let go sooner.'); why = L.late < 0 ? 'early' : 'late'; }
      else if (r0 === 7) { if (Math.abs(L.by) >= Math.abs(L.bx)) { fix = L.by > 0 ? 'You were on time, but your bat was over the ball. Move it down to the pitch.' : 'You were on time, but your bat was under the ball. Move it up to the pitch.'; why = L.by > 0 ? 'top' : 'under'; } else fix = 'You were on time, but the ball was too far to the ' + (L.bx > 0 ? 'right' : 'left') + ' of your bat. Slide it over to the pitch.'; }
      else if (L.la > 30) { fix = 'Your bat was under the ball. Move it up a little.'; why = 'under'; } else if (L.la < 6) { fix = 'Your bat was on top of the ball. Move it down a little.'; why = 'top'; }
      else fix = 'Good swing. Do that again and it finds a hole.';
      if (good) fix = (job === 4 ? 'You didn’t strike out, and that puts pressure on the defense. ' : job === 0 || job === 6 ? 'Keep swinging like that. ' : job === 5 ? 'You’re out, but there’s no double play and he’s in scoring position. ' : 'That’s the job, even though you’re out. ') + (why === 'chase' && job !== 5 ? 'That pitch was ' + where(L) + ', though.' : ''); return [good, t, fix, why];
    }
    function plot(L, bare) { // where each pitch crossed: filled ones he swung at
      return '<svg class="d3plot" viewBox="-46 -46 192 232" role="img" aria-label="Where each pitch crossed"><rect x="0" y="0" width="100" height="140" rx="3"/>' + L.map(function (p, i) { var x = Math.max(-32, Math.min(132, p.x * 100)), y = Math.max(-32, Math.min(172, p.y * 140)); return '<g class="' + (p.swung ? 'sw' : '') + '" transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"><circle r="13"/>' + (bare ? '' : '<text y="6">' + (i + 1) + '</text>') + '</g>'; }).join('') + '</svg>';
    }
    function report() {
      var J = judge(), wk = H[50] > 13 ? 6 : ab.mix ? 5 : [0, 0, 2, 2, 2, 3, 2, 0, 1, 4][H[46]]; if (wk) BPToday.tally('derby3', 'ab' + wk, H[51] > ab.good); ab.good = H[51]; if (J[3]) ab.why[J[3]] = (ab.why[J[3]] || 0) + 1; ab.all = ab.all.concat(ab.cur); if (vs) vs.each(); snd[J[0] ? 'roar' : 'groan'](.6); ui.tell.className = 'd3tell'; ui.call.className = 'd3call';
      var lines = ab.cur.map(function (p, i) { return '<li>' + (i + 1) + '. ' + (p.ch ? 'Changeup' : 'Fastball') + ', <b class="' + ((p.him ? p.away === 2 : p.away && p.zone ? false : H[46] === 6 ? p.swung : p.swung === p.zone && !(p.bunt && p.swung && !p.hit) || p.keep) ? 'y' : p.zone && !p.bunt && p.b === 3 && p.k < 2 ? '' : 'n') + '">' + (p.him ? p.swung ? 'swung at one coming at you' : p.away === 2 ? 'turned away in time' : p.away ? 'turned too late' : 'stood there and got hit' : p.away && p.zone ? 'turned away from a strike' : p.bunt ? p.swung ? p.zone ? p.hit ? 'bunted a strike' : 'missed a strike' : 'bunted at a ball' : p.zone ? 'pulled back on a strike' : 'let a ball go' : p.swung ? p.zone ? 'swung at a strike' : H[46] === 6 ? 'swung at a ball, like you should' : p.keep ? 'protected the plate' : 'chased a ball' : p.zone ? 'took a strike' : 'let a ball go') + '</b></li>'; });
      ui.rep.innerHTML = '<h3 class="' + (J[0] ? 'y' : 'n') + '">' + J[1] + '</h3><p>' + J[2] + '</p><div class="d3pl">' + plot(ab.cur) + '<ol>' + lines.slice(-6).join('') + '</ol></div><button type="button" class="d3go" data-d="on">' + (H[1] <= 1 ? 'See how you did' : 'Next at-bat') + '</button>'; BPToday.words(ui.rep); ui.rep.className = 'd3rep on';
    }
    function goOn() { if (!ab || !H || H[0] !== 8 && H[0] !== 9) return; ui.rep.className = 'd3rep'; kit.e.d_go(kit.game); }
    function pct(a, b) { return b ? Math.round(100 * a / b) + '%' : '–'; }
    /* ---------- a drill sent as a link: ?set=ab.which.count or ?set=eye.how much you see.count ---------- */
    var sent = '';
    function coach(k) { var h = '<button class="d3me" data-d="send:' + k + '">' + (sent || 'Coaches: <u>send this one to your players</u>') + '</button>'; sent = ''; return h; }
    function sendIt(k) {
      var ab2 = k === 'ab', w = WHICH.filter(function (x) { return x[0] === (me.abT || 0); })[0];
      BPToday.send({ q: 'g=derby3&set=' + (ab2 ? ['ab', me.abT || 0, me.abN] : ['eye', me.eyC || 0, me.eyN]).join('.'), title: 'Home Run Derby', text: ab2 ? plural(me.abN, 'real at-bat') + (me.abT ? ', ' + w[1].toLowerCase() : '') : 'Ball or strike, ' + me.eyN + ' pitches', box: menu.querySelector('.d3box'), done: function () { if (!menu.querySelector('[data-d="send:' + k + '"]')) return; sent = 'Link copied. Paste it to your team.'; if (ab2) realPage(); else eyePage(); } });
    }
    function workOn(w) { // from the drills page: ab and the kind of at-bat, eye and how much of the pitch he sees, or know
      var t = /^(ab|eye)(\d)$/.exec(w), k = t && +t[2], a0 = me.abT, n0 = me.abN, c0 = me.eyC, e0 = me.eyN, q0 = me.knN;
      if (w === 'know') { me.knN = 10; knowIt(); } else if (t && t[1] === 'ab' && WHICH.some(function (x) { return x[0] === k; })) { me.abT = k; me.abN = 8; playReal(); } else if (t && t[1] === 'eye' && k < SEEN.length) { me.eyC = k; me.eyN = 20; playEye(); }
      me.abT = a0; me.abN = n0; me.eyC = c0; me.eyN = e0; me.knN = q0;
    }
    function fromLink() {
      var t = /^(ab|eye)\.(\d)\.(\d\d?)$/.exec(new URLSearchParams(location.search).get('set') || ''); if (!t) return; var k = +t[2], n = +t[3];
      if (t[1] === 'ab') { if (!WHICH.some(function (x) { return x[0] === k; })) return; me.abT = k; me.abN = Math.max(3, Math.min(30, n)); realPage(); } else { if (k >= SEEN.length) return; me.eyC = k; me.eyN = Math.max(10, Math.min(60, Math.round(n / 5) * 5)); eyePage(); }
      var p = menu.querySelector('.lbh p'); if (p) p.textContent = 'Your coach picked this one for you.';
    }
    function realPage() {
      me.abN = me.abN || 5; sheet('<header class="lbh"><button type="button" class="lbx" data-d="home" aria-label="Back">' + BACK + '</button><div><h2>Real at-bats</h2><p>Hit like it’s a game.</p></div></header><ol class="d3how"><li>Every at-bat has a <b>job</b>, like moving a runner to third.</li><li>Swing at <b>strikes</b>. Let <b>balls</b> go by. The box is the strike zone.</li><li>Watch for the <b>changeup</b>. It looks the same and gets there later.</li></ol><div class="d3row"><span>How many at-bats</span><div class="d3num"><button data-d="abn:-1" aria-label="Fewer at-bats">−</button><b>' + me.abN + '</b><button data-d="abn:1" aria-label="More at-bats">+</button></div></div><p class="d3wh">What to work on</p><div class="d3seg d3wk">' + WHICH.map(function (w) { return '<button data-d="abt:' + w[0] + '" aria-pressed="' + ((me.abT || 0) === w[0]) + '">' + w[1] + '</button>'; }).join('') + '</div>' + (me.rb && me.rb.n ? '<p class="rva">' + plural(me.rb.n, 'at-bat') + ' so far. You swing at ' + pct(me.rb.ss, me.rb.s) + ' of strikes and ' + pct(me.rb.bs, me.rb.b) + ' of balls.</p>' : '') + '<button class="d3go" data-d="real">Step in</button>' + coach('ab'));
    }
    function playReal(V, all) {
      var n = V ? V.n : me.abN || 5; only = V || all ? 0 : me.abT || 0; var mix = only === 5, dk = only === 6; field9(V); begin(n, Math.floor(Math.random() * 50000) + 1, '', 1); vs = V || null; ab = { n: n, mix: mix, duck: dk, cur: [], all: [], why: {}, good: 0 }; hud.classList.add('real'); hud.querySelector('.d3hr small').textContent = 'good';
      clearTimeout(soonT); onOver = function () {
        var A = ab, good = A.good, s = A.all.filter(function (p) { return p.zone; }), b = A.all.filter(function (p) { return !p.zone && !p.keep && !p.run && !p.him; }), ss = s.filter(function (p) { return p.swung; }).length, bs = b.filter(function (p) { return p.swung; }).length, on = A.all.filter(function (p) { return p.hit && p.zone && !p.bunt; }), avg = on.length ? on.reduce(function (m, p) { return m + p.late; }, 0) / on.length / 1000 : 0, top = Object.keys(A.why).sort(function (x, y) { return A.why[y] - A.why[x]; })[0];
        var R0 = me.rb = me.rb || { n: 0, good: 0, s: 0, ss: 0, b: 0, bs: 0 }; R0.n += n; R0.good += good; counted(s.length, ss, b.length, bs); ab = null; kit.e.d_real(kit.game, 0); if (V) return faced(V, good, top && A.why[top] > 1 ? 'Work on ' + WORK[top] + '.' : ''); var g = paid(Math.round(good * 10 / Math.max(10, n)), Math.min(10, n) + good * 3), k = good / n; snd.organ(k >= .5); var GD = BPToday.over(good, n); if (GD) return sheet(GD);
        sheet('<p class="d3k">Real at-bats</p><h2>' + (k >= .8 ? 'Tough out' : k >= .6 ? 'Good at-bats' : k >= .4 ? 'Getting there' : 'Keep swinging') + '</h2><div class="d3vs"><span class="w"><small>Good at-bats</small><b>' + good + '</b><small>of ' + n + '</small></span><span><small>Balls you let go</small><b>' + (b.length - bs) + '</b><small>of ' + b.length + '</small></span></div><p class="rva">You swung at ' + ss + ' of ' + s.length + ' strikes.' + (on.length > 1 ? ' Your contact was ' + (Math.abs(avg) < .012 ? 'right on time' : Math.abs(avg).toFixed(2) + ' seconds ' + (avg < 0 ? 'early' : 'late') + ' on average') + '.' : '') + '</p>' + (top && A.why[top] > 1 ? '<p class="s3work"><b>Work on ' + WORK[top] + '.</b> It came up ' + A.why[top] + ' times.</p>' : '') + '<p class="rva">+' + g.xp + ' XP.' + (g.up ? ' Level up: ' + esc(g.up) + '!' : '') + '</p>' + BPToday.line('derby3', k) + '<button class="d3go" data-d="real">Go again</button><div class="d3two"><button data-d="realpage">Change it up</button><button data-d="home">Done</button></div>');
      };
    }

    /* ---------- know it first: one question before the pitch, over the view from the plate ---------- */
    var kn = null, KQ = window.HitKnow;
    function mix(s) { return function () { s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    function know(o) { // { n, seed, title, each, done }
      field9(); begin(1, o.seed % 50000 + 1, o.title, 1); advance(0); playing = false; hud.classList.add('know'); hud.querySelector('.d3hr small').textContent = 'right';
      kn = { n: o.n, i: 0, good: 0, row: 0, top: 0, rnd: mix(o.seed), lately: [], miss: [], o: o, q: null }; ui.ask = document.createElement('div'); ui.ask.className = 's3ask'; hud.appendChild(ui.ask); askNext();
    }
    function askNext() {
      var A = BPToday.again, want = kn.o.mine ? A.want('derby3', kn.lately) : '', q = want && KQ.ask(kn.rnd, A.rest(KQ.names, want)); if (q && q.topic === want) q.back = 1; else q = KQ.ask(kn.rnd, kn.lately); kn.q = q; var B = [1, 2, 3].filter(function (b) { return q.mask & (1 << (b - 1)); }).map(function (b) { return ['', 'first', 'second', 'third'][b]; }); kn.lately.unshift(q.topic); kn.lately.length = Math.min(kn.lately.length, 6); kn.got = null;
      ui.hr.textContent = kn.good; hud.querySelector('.d3who b').textContent = kn.i + 1 + ' of ' + kn.n;
      ui.ask.innerHTML = '<div class="s3sit">' + bases(q.mask) + '<div><h3>' + (B.length === 3 ? 'Bases loaded' : B.length === 2 ? 'Runners on ' + B.join(' and ') : B.length ? 'Runner on ' + B[0] : 'Nobody on') + '</h3><p>' + (q.outs ? q.outs + (q.outs === 1 ? ' out' : ' outs') : 'No outs') + ', ' + q.balls + '-' + q.strikes + ' count</p></div></div>' + (q.back ? '<p class="g3back">You missed one like this before.</p>' : '') + '<p class="g3ask">' + q.q + '</p><div class="g3ans n' + (q.opts.some(function (x) { return x[1].length > 20; }) ? 3 : q.opts.length) + '">' + q.opts.map(function (x) { return '<button type="button" data-d="know:' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div><div class="g3why" aria-live="polite"></div>';
    }
    function answer(v) {
      if (!kn || kn.got !== null) return; var q = kn.q, ok = q.ok.indexOf(v) >= 0; kn.got = v; kn.i++; if (ok) kn.good++; kn.row = ok ? kn.row + 1 : 0; kn.top = Math.max(kn.top, kn.row); if (!ok) kn.miss.push(q); var learnt = BPToday.again.mark('derby3', q.topic, ok); BPToday.tally('derby3', 'know', ok); BPToday.add('derby3'); ui.hr.textContent = kn.good;
      ui.ask.querySelectorAll('.g3ans button').forEach(function (b) { var w = +b.dataset.d.split(':')[1]; b.disabled = true; b.className = q.ok.indexOf(w) >= 0 ? 'y' : w === v ? 'n' : 'x'; });
      ui.ask.querySelector('.g3why').innerHTML = '<p><b>' + (ok ? kn.row > 2 ? kn.row + ' in a row. ' : 'Right. ' : 'Not that one. ') + '</b>' + (learnt ? '<b>You’ve got this one now.</b> ' : '') + q.why + '</p><button type="button" class="d3go" data-d="asknext">' + (kn.i >= kn.n ? 'See how you did' : 'Next') + '</button>'; BPToday.words(ui.ask.querySelector('.g3why'));
      if (ok) snd.crack(.6); else snd.groan(); if (navigator.vibrate) try { navigator.vibrate(ok ? 12 : [20, 50, 20]); } catch (x) {} if (kn.o.each && kn.i < kn.n) kn.o.each();
    }
    function onAsk() { if (!kn || kn.got === null) return; if (kn.i < kn.n) return askNext(); var k = kn; kn = null; hud.classList.remove('know'); kit.e.d_real(kit.game, 0); k.o.done(k); }
    function knowIt() {
      know({ mine: 1, n: me.knN || 10, seed: 1 + Math.floor(Math.random() * 1e6), title: 'Know it first', done: function (k) {
        var g = paid(Math.round(k.good * 10 / Math.max(10, k.n)), Math.min(5, k.n) + k.good), by = {}, had = {}, top, r = k.good / k.n; snd.organ(r >= .7); k.miss.forEach(function (q) { by[q.topic] = (by[q.topic] || 0) + 1; }); top = Object.keys(by).sort(function (a, b) { return by[b] - by[a]; })[0];
        var L = k.miss.filter(function (q) { if (had[q.why]) return false; return had[q.why] = 1; }).slice(0, 3);
        sheet('<p class="d3k">Know it first</p><h2>' + (r >= .9 ? 'You know the game' : r >= .7 ? 'Smart hitter' : r >= .5 ? 'Getting there' : 'Keep learning') + '</h2><div class="d3vs"><span class="w"><small>Right</small><b>' + k.good + '</b><small>of ' + k.n + '</small></span><span><small>Longest streak</small><b>' + k.top + '</b><small>in a row</small></span></div>' + (by[top] > 1 ? '<p class="s3work"><b>Work on ' + KQ.names[top] + '.</b> It came up ' + by[top] + ' times.</p>' : '') + (L.length ? '<h3 class="g3rem">Remember</h3><ul class="g3miss">' + L.map(function (q) { var t = KQ.names[q.topic]; return '<li><b>' + t.charAt(0).toUpperCase() + t.slice(1) + ':</b> ' + q.why + '</li>'; }).join('') + '</ul>' : '<p class="rva">You didn’t miss one. Now do it with a pitch coming at you.</p>') + '<p class="rva">+' + g.xp + ' XP.' + (g.up ? ' Level up: ' + esc(g.up) + '!' : '') + '</p>' + BPToday.line('derby3', r) + '<button class="d3go" data-d="knowit">Go again</button><div class="d3two"><button data-d="realpage">Real at-bats</button><button data-d="home">Done</button></div>');
      } });
    }

    /* ---------- ball or strike: one decision after another, as many as you like ---------- */
    var eye = null, SPOT = { low: 'below your knees', high: 'above your hands', inside: 'inside', outside: 'outside' };
    /* see it early: the ball goes away partway, so he has to decide from what he saw out of the hand */
    var CUT = [0, .66, .5], SEEN = ['All', 'Most', 'Half'];
    function vanish(o) {
      if (H[0] !== 3) { eye.far = 0; return; } eye.far = Math.max(eye.far || 0, H[44]);
      if (H[44] < eye.far * (1 - CUT[eye.cut])) { o[55] = 0; for (var i = 0; i < 48; i++) o[655 + i * 4] = 0; }
    }
    function eyeTop() {
      var k = String(H[51]), t = 'Pitch ' + Math.min(eye.n, eye.n - H[1] + (H[0] === 5 ? 0 : 1)) + ' of ' + eye.n, r = eye.row > 1 ? eye.row + ' right in a row' : 'Ball or strike'; if (ui.hr.textContent !== k) ui.hr.textContent = k; if (eye.t !== t) hud.querySelector('.d3who b').textContent = eye.t = t; if (eye.r !== r) hud.querySelector('.d3who small').textContent = eye.r = r;
    }
    function eyeEvent(k) {
      if (k === 1) { ui.call.className = 'd3call'; ui.spot.className = 'd3spot'; return true; }
      if (k !== 17) return k !== 2 && k !== 3 && k !== 12;
      var p = { x: (H[13] - H[21]) / (H[23] - H[21]), y: (H[14] - H[22]) / (H[24] - H[22]), zone: !!H[49], ch: !!H[48], swung: !!H[43], hit: H[3] > 0, late: H[9] }, ok = p.swung === p.zone, w = where(p); p.w = w; eye.all.push(p); eye.row = ok ? eye.row + 1 : 0; eye.top = Math.max(eye.top, eye.row); BPToday.tally('derby3', 'eye' + eye.cut, ok); BPToday.add('derby3'); if (vs) vs.each();
      var what = p.ch ? 'Changeup' : 'Fastball', s = Math.abs(p.late / 1000).toFixed(2) + ' seconds ' + (p.late < 0 ? 'early' : 'late'); if (p.swung && p.hit) { snd.crack(.8); if (navigator.vibrate) try { navigator.vibrate(20); } catch (x) {} } else snd.pop(); if (!ok) snd.groan();
      call(ok ? p.swung ? 'Good swing' : 'Good eye' : p.swung ? 'That was a ball' : 'That was a strike', p.zone ? p.swung ? what + (p.hit ? Math.abs(p.late) < [40, 30, 25, 20][lv] ? ', right on time' : ', ' + s : ', but ' + s) : what + ' in the zone' : what + ', ' + SPOT[w], (ok ? 'pp' : 'bad') + ' sm');
      ui.spot.className = 'd3spot mark ' + (ok ? 'y' : 'n'); hintLeft = Math.max(0, hintLeft - 1); return true;
    }
    function eyeKey(c) { return c ? c + '-' + lv : lv; }
    function eyePage() {
      me.eyN = me.eyN || 20; var C = me.eyC || 0, B = me.eye && me.eye[eyeKey(C)];
      sheet('<header class="lbh"><button type="button" class="lbx" data-d="home" aria-label="Back">' + BACK + '</button><div><h2>Ball or strike</h2><p>Make up your mind, one pitch after another.</p></div></header><ol class="d3how"><li>Tap to swing at a <b>strike</b>. Do nothing on a <b>ball</b>.</li><li>The bat finds the ball by itself, so just watch the pitch.</li><li>Look at his <b>hand</b> before he lets go. See the ball early.</li></ol><div class="d3row"><span>How many pitches</span><div class="d3num"><button data-d="eyn:-5" aria-label="Fewer pitches">−</button><b>' + me.eyN + '</b><button data-d="eyn:5" aria-label="More pitches">+</button></div></div><div class="d3row"><span>You see</span><div class="d3seg">' + SEEN.map(function (t, i) { return '<button data-d="eyc:' + i + '" aria-pressed="' + (i === C) + '">' + t + '</button>'; }).join('') + '</div></div>' + (C ? '<p class="rva">The ball disappears partway. Picture where it’s going and decide.</p>' : '') + (B ? '<p class="rva">Your best ' + (C ? 'this way' : 'on this level') + ' is ' + B + '% right.</p>' : '') + '<button class="d3go" data-d="eye">Step in</button>' + coach('eye'));
    }
    /* strikes and balls seen and swung at, older ones fading out so the numbers say how he's doing lately */
    function counted(s, ss, b, bs) {
      var R0 = me.rb = me.rb || { n: 0, good: 0, s: 0, ss: 0, b: 0, bs: 0 }; if (R0.s + R0.b > 80) { R0.s /= 2; R0.ss /= 2; R0.b /= 2; R0.bs /= 2; } R0.s += s; R0.ss += ss; R0.b += b; R0.bs += bs;
      for (var i = 0; i < b; i++) BPToday.hit('ball', i >= bs); for (i = 0; i < s; i++) BPToday.hit('strike', i < ss);
    }
    function playEye(V) {
      var n = V ? V.n : me.eyN || 20; field9(V); begin(n, V && V.seed || Math.floor(Math.random() * 50000) + 1, '', 2); vs = V || null; eye = { n: n, all: [], row: 0, top: 0, cut: V ? 0 : me.eyC || 0 }; hintLeft = 3; hud.classList.add('eye'); hud.querySelector('.d3hr small').textContent = 'right';
      clearTimeout(soonT); onOver = function () {
        var A = eye.all, good = A.filter(function (p) { return p.swung === p.zone; }).length, top = eye.top, k = good / n, s = A.filter(function (p) { return p.zone; }), b = A.filter(function (p) { return !p.zone; }), bad = b.filter(function (p) { return p.swung; }), took = s.filter(function (p) { return !p.swung; }), by = {}, C = eye.cut, K = eyeKey(C); eye = null; kit.e.d_real(kit.game, 0); hud.classList.remove('eye'); if (V && V.done) { vs = null; return V.done(good, top); } if (V) return faced(V, good, fixEye(A));
        var fix = fixEye(A); if (C < 2 && k >= .9 && n >= 10) fix = 'You see it well. Now try seeing only ' + SEEN[C + 1].toLowerCase() + ' of each pitch.';
        var M = me.eye = me.eye || {}, q = Math.round(k * 100), best = n >= 10 && q > (M[K] || 0); if (best) M[K] = q; counted(s.length, s.length - took.length, b.length, bad.length); var g = paid(Math.round(k * 5 * Math.min(1, n / 20)), Math.round(good * Math.min(1, 20 / n))); store(me); snd.organ(k >= .7);
        var wrong = bad.concat(took).slice(-12);
        sheet('<p class="d3k">' + (C ? 'Saw ' + SEEN[C].toLowerCase() + ' of each pitch' : 'Ball or strike') + '</p><h2>' + (k >= .9 ? 'Great eye' : k >= .75 ? 'Good eye' : k >= .6 ? 'Getting there' : 'Keep looking') + '</h2><div class="d3vs"><span class="w"><small>Right</small><b>' + good + '</b><small>of ' + n + '</small></span><span><small>Longest streak</small><b>' + top + '</b><small>' + (best ? 'New best, ' + q + '%' : 'in a row') + '</small></span></div>' + (wrong.length ? '<div class="d3pl">' + plot(wrong, 1) + '<ol><li><i class="k sw"></i>' + plural(bad.length, 'ball') + ' you swung at</li><li><i class="k"></i>' + plural(took.length, 'strike') + ' you let go</li></ol></div>' : '') + '<p><b>' + fix + '</b></p><p class="rva">+' + g.xp + ' XP.' + (g.up ? ' Level up: ' + esc(g.up) + '!' : '') + '</p>' + BPToday.line('derby3', k) + '<button class="d3go" data-d="eye">Go again</button><div class="d3two"><button data-d="eyepage">Change it up</button><button data-d="home">Done</button></div>');
      };
    }

    /* ---------- hands ---------- */
    var finger = null, fx = 0, fy = 0;
    function E() { return kit && kit.e; }
    // from the first touch, and tapping again never slows it back down
    function hurry() { if (H && (H[0] === 4 || H[0] === 5)) E().d_fast(kit.game, 1); }
    function duck() { if (ab && !eye) E().d_turn(kit.game); }
    var moved = 0, downAt = 0;
    /* Hold to get the bat ready, slide to move it, let go to swing. Every touch is judged by the picture it was answering: phones show each frame a little late. */
    var LAG = .035, EARLY = .8, flight = 0; // letting go in the first fifth of the pitch is a slip, not a swing
    function swing(ev, at) { var ago = ev && ev.timeStamp > 0 ? (prev - (at || ev.timeStamp)) / 1000 : 0; E().d_swing(kit.game, el.dataset.fixed ? 0 : Math.max(-.02, Math.min(.2, ago)) + (ev && ev.pointerType === 'touch' ? LAG : LAG / 2)); }
    function pitchOn() { return !!H && H[0] === 3; }
    cv.addEventListener('pointerdown', function (ev) {
      ev.preventDefault(); if (!playing) return; if (H && H[0] === 7) { E().d_skip(kit.game); return; } if (finger != null) return;
      if (eye) return swing(ev); // ball or strike: there is no bat to hold, so a tap is the answer
      finger = ev.pointerId; fx = ev.clientX; fy = ev.clientY; moved = 0; downAt = ev.timeStamp; landed = pitchOn() && !bunting() && H[44] < .2; try { cv.setPointerCapture(finger); } catch (e) {} E().d_hold(kit.game, 1);
      // a new touch just as the ball gets there can only mean one thing
      if (landed) swing(ev);
    });
    cv.addEventListener('pointermove', function (ev) {
      if (!playing || !H) return; var h = cv.clientHeight; if (ev.pointerType === 'mouse') { E().d_hold(kit.game, 1); E().d_slide(kit.game, (ev.clientX / h - H[10] * cv.clientWidth / h), ev.clientY / h - H[11]); return; }
      if (ev.pointerId !== finger) return; var dx = ev.clientX - fx, dy = ev.clientY - fy; moved += Math.abs(dx) + Math.abs(dy); fx = ev.clientX; fy = ev.clientY; E().d_slide(kit.game, dx / h * 1.2, dy / h * 1.2);
    });
    var landed = false;
    function letGo(ev, off) {
      if (ev.pointerId !== finger) return; finger = null; if (!playing) return; if (ev.pointerType !== 'mouse') E().d_hold(kit.game, 0); if (off || landed || eye || !pitchOn()) return;
      // onto the Turn away button: that's what he wants
      if (ui.tn.classList.contains('on')) { var r = ui.tn.getBoundingClientRect(); if (ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) return duck(); }
      var tap = moved < 12 && ev.timeStamp - downAt < 260; if (!tap && H[44] > EARLY * flight && !bunting()) return; swing(ev, tap ? downAt : 0); // a quick tap counts from when it landed
    }
    cv.addEventListener('pointerup', function (ev) { letGo(ev); }); cv.addEventListener('pointercancel', function (ev) { letGo(ev, true); });
    function keys(ev) { if (!playing || stage.up) return; var m = { ArrowLeft: [-.02, 0], ArrowRight: [.02, 0], ArrowUp: [0, -.02], ArrowDown: [0, .02] }[ev.key]; if (m) { E().d_hold(kit.game, 1); E().d_slide(kit.game, m[0], m[1]); ev.preventDefault(); } if (ev.target.closest && ev.target.closest('button')) return; if (ev.key === 'f' || ev.key === 'F') hurry(); if (ev.key === 't' || ev.key === 'T') duck(); if (ev.key === ' ' || ev.key === 'Enter') { if (H && H[0] === 7) E().d_skip(kit.game); else if (H && H[0] >= 8) goOn(); else swing(); ev.preventDefault(); } }
    window.addEventListener('keydown', keys); window.addEventListener('resize', size);

    /* ---------- walking up: the team card, or one made from the 3D hitter ---------- */
    function makeCard() {
      var shot = null; try { shot = draw.portrait(kit.face, state); } catch (e) {}
      mine = Promise.all([cardArt().then(function (A) { return A.ready().then(function () { return A; }); }), myPhoto(P)]).then(function (r) {
        var A = r[0], own = r[1], ph = own ? own.ph : {}, im = own ? own.im : shot; if (!im) return null;
        var pk = (Array.isArray(ph.pk) ? ph.pk : []).filter(function (k) { return A.list.some(function (d) { return d.key === k; }); }), id = pk[0] || A.list[0].key;
        return A.render(id, A.photo(own ? ph.id : 'derby-' + me.skin + me.no + Math.random(), im, ph.b), { n: own && ph.n || nm.join(' '), num: own && ph.num || me.no, pos: own ? ph.pos : 'DH', yr: (P.team && P.team.tc || {}).yr || new Date().getFullYear(), x: ph.x, y: ph.y, z: ph.z, q: ph.q }, A.team({ tp: look.tp, ta: look.ta, name: look.name, bd: !!Z.bd, logo: logo }), 1.4);
      }).catch(function (e) { if (window.console) console.warn('card', e); return null; });
      return mine;
    }
    function showCard() {
      cardUp = true; var box = document.createElement('div'); box.className = 'd3card'; box.innerHTML = '<div class="d3cw"></div><div class="d3now"><small>Now batting</small><b>' + esc(last) + '</b><span>Number ' + me.no + '</span></div>'; hud.appendChild(box);
      (mine || makeCard()).then(function (c) { if (!c || !box.isConnected) return; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Team card for ' + nm.join(' ')); var w = box.querySelector('.d3cw'); w.appendChild(c); w.insertAdjacentHTML('beforeend', '<i></i>'); box.classList.add('on'); }); snd.organ(true); snd.roar(.5);
      say({ big: last.toUpperCase(), sub: 'NUMBER ' + me.no });
    }
    /* the result comes up a moment after the last ball, unless something else has started by then */
    var soonT = 0; function soon(f, ms) { clearTimeout(soonT); soonT = setTimeout(function () { if (!gone) f(); }, ms); }
    function dropCard() { cardUp = false; var b = hud.querySelector('.d3card'); if (b) { b.classList.add('off'); setTimeout(function () { b.remove(); }, 260); } }

    /* ---------- the tournament ---------- */
    var RO = window.ROSTER, seed, R;
    function newDerby() { seed = Math.floor(Math.random() * 50000) + 1; var L = RO.players.slice(), f = []; while (f.length < 7) f.push(L.splice(Math.floor(Math.random() * L.length), 1)[0]); R = { n: 0, hr: 0, best: 0, field: f.map(function (p) { return { n: p.n, p: .4 + .6 * Math.max(0, Math.min(1, (p.pow * .6 + p.con * .4 - 48) / 34)) }; }) }; }
    newDerby();
    function roll(r, k) { return kit.e.d_rival(lv, SWINGS[k], r.p, seed + r.n.length * 977 + r.n.charCodeAt(1) * 31 + k * 4001) >>> 0; }
    function playRound(k) { cuts = [];
      R.n = k; total = SWINGS[k]; var foe = R.foe; need = k ? foe.n.split(' ')[1] + ' hit ' + foe.s : 'Top 4 move on'; menu.className = 'd3m off'; buildHud(ROUND[k] + (k ? ' · beat ' + foe.s : '')); playing = true; duel = null; ab = eye = null; hud.classList.remove('eye'); kit.e.d_real(kit.game, 0); kit.e.d_plain(kit.game, 0);
      kit.e.d_start(kit.game, lv, me.lefty ? 1 : 0, total, (seed + k * 131) % 60000); if (k !== 1) { kit.e.d_walk(kit.game); showCard(); } clearTimeout(soonT); onOver = function (hr, best) { R.hr += hr; R.best = Math.max(R.best, best); soon(function () { roundOver(k, hr); }, 900); };
    }
    function row(p, i, on, cut) { return '<li class="' + (p.me ? 'me ' : '') + (on ? 'in' : 'out') + (cut ? ' cut' : '') + '"><i>' + (i + 1) + '</i><span>' + esc(p.n) + '</span><b>' + p.s + '</b></li>'; }
    function sheet(html) { idle('derby3'); playing = false; cardUp = false; finger = null; hud.innerHTML = ''; menu.className = 'd3m low'; menu.innerHTML = '<div class="d3box">' + html + '</div>'; }
    function roundOver(k, hr) {
      if (k === 0) {
        var all = R.field.map(function (r) { return { n: r.n, p: r.p, s: roll(r, 0) }; }); all.push({ n: last, me: 1, s: hr }); all.sort(function (a, b) { return b.s - a.s || (b.me || 0) - (a.me || 0); }); var at = all.findIndex(function (p) { return p.me; }); R.left = all.slice(0, 4).filter(function (p) { return !p.me; }); var ok = at < 4; if (ok) { var f = R.left[Math.min(R.left.length - 1, 2 - Math.min(at, 2))]; R.foe = { n: f.n, p: f.p, s: Math.max(3, roll(f, 1)) }; R.other = R.left.filter(function (p) { return p.n !== f.n; }); }
        snd.organ(ok); sheet('<p class="d3k">Round 1</p><h2>' + (ok ? 'You’re through' : at < 6 ? 'So close' : 'Out in round 1') + '</h2><ol class="d3tab">' + all.map(function (p, i) { return row(p, i, i < 4, i === 3); }).join('') + '</ol>' + lesson() + (ok ? '<button class="d3go" data-d="next">On to the semifinal</button>' : '<button class="d3go" data-d="done">See your score</button>')); return;
      }
      var won = hr > R.foe.s || (hr === R.foe.s && (R.best > 430 || k === 1)); var nxt = null; if (won && k === 1) { var o = R.other.map(function (r) { return { n: r.n, p: r.p, s: roll(r, 2) }; }).sort(function (a, b) { return b.s - a.s; })[0]; nxt = { n: o.n, p: o.p, s: Math.max(4, o.s) }; }
      var was = R.foe; if (nxt) R.foe = nxt; R.won = won && k === 2; snd.organ(won); if (R.won) snd.roar(1);
      sheet('<p class="d3k">' + ROUND[k] + '</p><h2>' + (R.won ? 'Derby champion' : won ? 'Winner' : 'Knocked out') + '</h2><div class="d3vs"><span class="' + (won ? 'w' : '') + '"><small>' + esc(last) + '</small><b>' + hr + '</b></span><span class="' + (won ? '' : 'w') + '"><small>' + esc(was.n) + '</small><b>' + was.s + '</b></span></div>' + (hr === was.s ? '<p>A tie goes to the longest homer.</p>' : '') + lesson() + (won && k === 1 ? '<button class="d3go" data-d="next">Play the final</button>' : '<button class="d3go" data-d="done">See your score</button>'));
    }
    function done() { var hr = R.hr, w = R.won, b = Math.round(R.best), n = R.n; me.played = 1; me.titles = (me.titles || 0) + (w ? 1 : 0); me.long = Math.max(me.long || 0, b); store(me); leave(); api.finish(hr, Math.min(80, 10 + hr * 2 + n * 6 + (w ? 20 : 0)), w ? 'Derby champion!' : n ? 'You made the ' + ROUND[n].toLowerCase() + '!' : 'Good cuts!', [hr + ' home runs', 'Longest: ' + (b ? b + ' ft' : '—')].concat(me.titles ? [me.titles + (me.titles === 1 ? ' title' : ' titles')] : [])); }

    /* ---------- a quick match: five swings each against somebody from the roster ---------- */
    var BACK = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>', foe = null, shots = {}, capLogo = null;
    function feet(a) { return a.reduce(function (m, f) { return Math.max(m, f); }, 0); }
    function outs(a) { return a.filter(function (f) { return f > 0; }).length; }
    function club(p) { var t = RO.team(p.team); return { tp: t.tp, ta: t.ta, name: t.name, short: t.short }; }
    /* a rival's card: their picture on a team card */
    function rivalCard(p) {
      if (shots[p.id]) return shots[p.id]; var k = club(p), badge = RO.badge(p.team);
      function stand() { var shot = null; try { // no picture (offline, say): the game's own hitter in their uniform
         draw.picture('jersey', jersey(k, p.num, p.last, badge)); draw.picture('logo', badge); shot = draw.portrait(kit.face, Object.assign({}, state, { team: rgb(k.tp), gold: rgb(k.ta), skin: TINT[p.skin], dark: p.skin > 2 })); } catch (e) {} draw.picture('jersey', jersey(look, me.no, last, capLogo)); draw.picture('logo', capLogo); return shot; }
      return shots[p.id] = Promise.all([cardArt(), RO.photo(p.id).catch(stand)]).then(function (r) { var A = r[0], shot = r[1]; return A.ready().then(function () { return shot && A.render(A.list[(p.num + p.first.length) % A.list.length].key, A.photo('rival-' + p.id, shot), { n: p.n, num: p.num, pos: p.pos, yr: new Date().getFullYear() }, A.team({ tp: k.tp, ta: k.ta, name: k.name, logo: badge }), 1.2); }); }).catch(function (e) { if (window.console) console.warn('rival card', e); return null; });
    }
    function bars(p) { return '<dl class="rvb">' + RO.stats.map(function (t) { return '<div><dt>' + t[1] + '</dt><dd><i style="width:' + p[t[0]] + '%"></i></dd><b>' + p[t[0]] + '</b></div>'; }).join('') + '</dl>'; }
    function record(p) { var c = RO.rec('derby3', p.id); return c.w + c.l ? 'You’re ' + c.w + '-' + c.l + ' against ' + p.first : 'First time facing ' + p.first; }
    function meet(p) {
      foe = p; sheet('<div class="rvm" style="--rp:' + club(p).tp + ';--ra:' + club(p).ta + '"><div class="rvc"></div><div class="rvi"><p class="d3k">' + esc(club(p).name) + '</p><h2>' + esc(p.n) + '</h2><p class="rvp">Number ' + p.num + ', bats ' + (p.bats === 'L' ? 'left' : 'right') + '</p>' + bars(p) + '</div></div><blockquote>“' + esc(p.say.hi) + '”</blockquote><p class="rva">' + esc(p.about) + ' ' + esc(record(p)) + '.</p><p class="d3vq">Beat ' + esc(p.first) + ' at</p><div class="d3seg d3vsg">' + FACE.map(function (f) { return '<button data-d="vs:' + f[0] + '" aria-pressed="' + (f[0] === (me.vs || 0)) + '"><b>' + f[1] + '</b><small>' + f[2] + '</small></button>'; }).join('') + '</div><button class="d3go" data-d="match">Play ' + esc(p.first) + '</button><div class="d3two"><button data-d="quick">Someone else</button><button data-d="home">Back</button></div>');
      var at = menu.querySelector('.rvc'); setTimeout(function () { if (gone || !at.isConnected) return; rivalCard(p).then(function (c) { if (c && at.isConnected) { c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Card for ' + p.n); at.appendChild(c); at.classList.add('on'); } }); }, 30);
    }
    var only = 0, WHICH = [[0, 'All of them'], [2, 'Runners on'], [3, 'Two strikes'], [4, 'Inside, outside'], [5, 'Changeups'], [6, 'Coming at you'], [1, 'Bunts']];
    function begin(n, sd, title, real) { idle('derby3'); ab = eye = null; cuts = []; hud.classList.remove('eye'); kit.e.d_real(kit.game, real || 0); kit.e.d_only(kit.game, only); only = 0; total = n; menu.className = 'd3m off'; buildHud(title); playing = true; kit.e.d_plain(kit.game, 1); kit.e.d_start(kit.game, lv, me.lefty ? 1 : 0, n, sd % 60000); }
    function dots(a, n) { var h = ''; for (var i = 0; i < n; i++) h += '<i class="' + (i < a.length ? a[i] > 0 ? 'y' : 'n' : '') + '"></i>'; return h; }
    /* the two drills against a rival: the same number each, and if it's tied you keep going until somebody's ahead */
    var vs = null, FACE = [[0, 'Homers', '5 swings'], [1, 'Eye', '15 pitches'], [2, 'At-bats', '5 each']];
    function odds(p, kind) { return kind === 1 ? Math.min(.92, .46 + p.con * .004 - lv * .03) : Math.min(.82, .24 + p.con * .0055 - lv * .03); } // a good hitter sees it better
    function faceOff(kind, old) {
      var p = foe, V = { p: p, kind: kind, n: old ? kind === 1 ? 3 : 1 : kind === 1 ? 15 : 5, me: old ? old.me : 0, his: old ? old.his : 0, turns: old ? old.turns : 0, row: [], extra: !!old }, k = odds(p, kind), say = old ? 'Tied. Keep going until somebody’s ahead.' : p.say.hi;
      V.strip = function (t, good) { ui.foe.innerHTML = RO.face(p.id) + '<b>' + esc(p.first) + '</b><strong>' + (V.his + outs(V.row)) + '</strong>' + (V.n < 8 ? '<span class="rvd">' + dots(V.row, V.n) + '</span>' : '') + '<small>' + esc(t) + '</small>'; ui.foe.className = 'd3foe on' + (good == null ? '' : good ? ' hit' : ' out'); };
      V.each = function () { var g = Math.random() < k ? 1 : 0; V.row.push(g); V.strip(kind === 1 ? g ? 'Got that one too' : 'Missed that one' : g ? 'Good at-bat' : 'Made an out', g); };
      (kind === 1 ? playEye : playReal)(V); V.strip(say);
    }
    function fixEye(A) { // the one thing to work on after a set of pitches
      var s = A.filter(function (p) { return p.zone; }), bad = A.filter(function (p) { return !p.zone && p.swung; }), took = s.filter(function (p) { return !p.swung; }), by = {}; bad.forEach(function (p) { by[p.w] = (by[p.w] || 0) + 1; });
      var most = Object.keys(by).sort(function (x, y) { return by[y] - by[x]; })[0], ch = s.filter(function (p) { return p.swung && p.ch; }), soon = ch.filter(function (p) { return p.late < -[40, 30, 25, 20][lv]; });
      return bad.length > took.length && by[most] > 1 ? 'You chased ' + by[most] + ' pitches ' + SPOT[most] + '. Let those go by.' : took.length > bad.length && took.length > 1 ? 'You let ' + took.length + ' strikes go by. Be ready to swing at every pitch, then stop if it’s a ball.' : ch.length > 1 && soon.length > ch.length / 2 ? 'You were early on ' + soon.length + ' of ' + ch.length + ' changeups. Keep your hands back until you see how fast it is.' : s.length + bad.length && !bad.length && !took.length ? 'You didn’t miss one. Try the next level.' : 'You see it well. Now take that into real at-bats.';
    }
    function faced(V, good, fix) {
      var p = V.p, a = V.me += good, b = V.his += outs(V.row), eyes = V.kind === 1; V.turns += V.n; if (fix) V.fix = fix; vs = null;
      if (a === b) return sheet('<p class="d3k">' + (eyes ? 'Ball or strike' : 'Real at-bats') + '</p><h2>Tied at ' + a + '</h2><p>' + (eyes ? 'Three more pitches each.' : 'One more at-bat each.') + ' You keep going until somebody’s ahead.</p><button class="d3go" data-d="more">Keep going</button>'), void (tied = V);
      var won = a > b, g = paid(Math.round(a * 5 / V.turns * (eyes ? 1 : 1.4)), (eyes ? Math.round(a * .7) : a * 3) + (won ? 10 : 0)); RO.result('derby3', p.id, won, 0); snd.organ(won); if (won) snd.roar(.9); var beat = RO.players.filter(function (x) { return RO.rec('derby3', x.id).w; }).length, of = '<small>of ' + V.turns + '</small>';
      sheet('<p class="d3k">' + (won ? 'Winner' : esc(p.first) + ' wins') + '</p><h2>' + (won ? 'You beat ' + esc(p.first) : 'Next time') + '</h2><div class="d3vs"><span class="' + (won ? 'w' : '') + '"><small>' + esc(last) + '</small><b>' + a + '</b>' + of + '</span><span class="' + (won ? '' : 'w') + '">' + RO.face(p.id) + '<small>' + esc(p.first) + '</small><b>' + b + '</b>' + of + '</span></div><blockquote>“' + esc(won ? p.say.lose : p.say.win) + '”</blockquote>' + (V.fix ? '<p><b>' + V.fix + '</b></p>' : '') + '<p class="rva">+' + g.xp + ' XP. ' + esc(record(p)) + '. You’ve beaten ' + beat + ' of 18.' + (g.up ? ' Level up: ' + esc(g.up) + '!' : '') + '</p>' + BPToday.line('derby3') + '<button class="d3go" data-d="quick">Next rival</button><div class="d3two"><button data-d="again">Rematch</button><button data-d="home">Done</button></div>');
    }
    var tied = null;
    function playMatch() {
      if (me.vs) return faceOff(me.vs);
      var p = foe, sd = Math.floor(Math.random() * 50000) + 1, his = [], shown = 0, all = []; for (var i = 0; i < MATCH; i++) all.push(Math.round(kit.e.d_duel(lv, p.pow, p.con, sd + i * 613)));
      begin(MATCH, sd, 'Against ' + p.first); need = p.first + ' swings after you';
      function strip(t) { ui.foe.innerHTML = RO.face(p.id) + '<b>' + esc(p.first) + '</b><strong>' + outs(his) + '</strong><span class="rvd">' + dots(his, MATCH) + '</span><small>' + (t || esc(p.say.hi)) + '</small>'; ui.foe.className = 'd3foe on'; }
      strip(); var used = 0;
      duel = { watch: function () { // they swing once my ball is down
        var u = MATCH - H[1]; if (u > used && (H[0] === 5 || H[0] === 6 || H[0] <= 1)) { used = u; } if (his.length < used && his.length < MATCH) { var f = all[his.length]; his.push(f); strip(f > 0 ? 'Home run, ' + f + ' ft' : f ? 'In the park, ' + -f + ' ft' : 'Swung and missed'); ui.foe.classList.add(f > 0 ? 'hit' : 'out'); need = p.first + ' has ' + outs(his); tally(); }
      } };
      clearTimeout(soonT); onOver = function (hr, best) { var b = Math.round(best); soon(function () { matchOver(p, hr, b, outs(all), feet(all)); }, 1100); };
    }
    function paid(hr, xp) { var g = api.tally(hr, xp); me.played = 1; store(me); return g; }
    function matchOver(p, hr, b, h2, b2) {
      var won = hr > h2 || hr === h2 && b >= b2, tie = hr === h2, g = paid(hr, 10 + hr * 2 + (won ? 10 : 0)); RO.result('derby3', p.id, won, hr); me.long = Math.max(me.long || 0, b); store(me); snd.organ(won); if (won) snd.roar(.9); duel = null;
      var beat = RO.players.filter(function (x) { return RO.rec('derby3', x.id).w; }).length;
      sheet('<p class="d3k">' + (won ? 'Winner' : p.first + ' wins') + '</p><h2>' + (won ? tie ? 'By a longer homer' : 'You beat ' + esc(p.first) : tie ? 'Lost on distance' : 'Next time') + '</h2><div class="d3vs"><span class="' + (won ? 'w' : '') + '"><small>' + esc(last) + '</small><b>' + hr + '</b><small>' + (b ? b + ' ft' : 'No homers') + '</small></span><span class="' + (won ? '' : 'w') + '">' + RO.face(p.id) + '<small>' + esc(p.first) + '</small><b>' + h2 + '</b><small>' + (b2 ? b2 + ' ft' : 'No homers') + '</small></span></div><blockquote>“' + esc(won ? p.say.lose : p.say.win) + '”</blockquote><p class="rva">+' + g.xp + ' XP. ' + esc(record(p)) + '. You’ve beaten ' + beat + ' of 18.' + (g.up ? ' Level up: ' + esc(g.up) + '!' : '') + '</p>' + lesson() + BPToday.line('derby3') + '<button class="d3go" data-d="quick">Next rival</button><div class="d3two"><button data-d="again">Rematch</button><button data-d="home">Done</button></div>');
    }
    /* everybody, and how you've done against them */
    function league() {
      sheet('<header class="lbh"><button type="button" class="lbx" data-d="home" aria-label="Back">' + BACK + '</button><div><h2>The rivals</h2><p>Beat all 18.</p></div></header>' + RO.teams.map(function (t) { return '<h3 class="rvt" style="--rp:' + t.tp + ';--ra:' + t.ta + '"><span data-badge="' + t.id + '"></span>' + esc(t.name) + '</h3><div class="rvg" style="--rp:' + t.tp + ';--ra:' + t.ta + '">' + RO.players.filter(function (p) { return p.team === t.id; }).map(function (p) { var c = RO.rec('derby3', p.id); return '<button type="button" data-d="face:' + p.id + '" class="' + (c.w ? 'won' : '') + '">' + RO.face(p.id) + '<span><b>' + esc(p.n) + '</b><small>Power ' + p.pow + ', contact ' + p.con + '</small></span><em>' + (c.w + c.l ? c.w + '-' + c.l : 'New') + '</em></button>'; }).join('') + '</div>'; }).join(''));
      menu.querySelectorAll('[data-badge]').forEach(function (s) { s.appendChild(RO.badge(s.dataset.badge)); });
    }
    /* ---------- the team lobby ---------- */
    function lobby() {
      var lv0 = lv; sheet('');
      lob = window.Lobby.open({ game: 'derby3', host: el, P: P, lv: lv, unit: 'HR', kinds: [['derby3', 'Homers'], ['derby3e', 'Ball or strike', { turns: 'pitches', Turns: 'Pitches', tie: 'Ties go to the longest streak.' }, 'right'], ['derby3k', 'Know it first', { turns: 'questions', Turns: 'Questions', same: 'Everyone gets the same questions', tie: 'Ties go to the longest streak.' }, 'right answers']], tap: function () { api.S.ctx(); }, snd: function (w) { snd.organ(w); if (w) snd.roar(.9); },
        box: function () { return menu.querySelector('.d3box'); }, show: function (h) { if (playing || menu.classList.contains('off') || !menu.querySelector('.d3box')) sheet(h); else menu.querySelector('.d3box').innerHTML = h; }, back: function () { lob.close(); lob = null; lv = api.G.lv = lv0; setup(); },
        board: function (r) { if (!playing || !ui.foe) return; ui.foe.className = 'd3foe on many'; ui.foe.innerHTML = r.seats.slice(0, 4).map(function (s) { return '<span class="' + (s.me ? 'me' : '') + '">' + esc(s.me ? 'You' : s.n.split(' ')[0]) + ' <b>' + s.score + '</b></span>'; }).join(''); },
        play: function (r, from, report) {
          lv = api.G.lv = r.lv; var had = from ? from.used : 0, sc = from ? from.score : 0, far = from ? from.tie : 0, used = 0, n = r.turns - had; if (r.game === 'derby3e') return eyes(); if (r.game === 'derby3k') { report(sc, far, had, false); return know({ n: n, seed: r.seed + had * 389, title: r.kind === 'week' ? 'Team Cup' : 'Team game', each: function () { report(sc + kn.good, Math.max(far, kn.top), had + kn.i, false); }, done: function (k) { paid(Math.round(k.good * 5 / Math.max(5, n)), 5 + k.good); report(sc + k.good, Math.max(far, k.top), r.turns, true); } }); } begin(n, r.seed + had * 7, r.kind === 'week' ? 'Team Cup' : 'Team game'); need = 'Good luck'; report(sc, far, had, false);
          duel = { watch: function () { var u = n - H[1]; if (u > used && u < n && H[0] !== 4) { used = u; report(sc + H[2], Math.max(far, H[20]), had + u, false); } } };
          clearTimeout(soonT); onOver = function (hr, best) { soon(function () { duel = null; playing = false; paid(hr, 10 + hr * 2); report(sc + hr, Math.max(far, best), r.turns, true); }, 1100); };
          function eyes() {
            report(sc, far, had, false); function right(A) { return A.filter(function (p) { return p.swung === p.zone; }).length; }
            playEye({ n: n, seed: r.seed + had * 7, each: function () { used++; if (used < n) report(sc + right(eye.all), Math.max(far, eye.top), had + used, false); }, done: function (good, top) { playing = false; paid(Math.round(good / 4), 5 + good); report(sc + good, Math.max(far, top), r.turns, true); } });
            hud.querySelector('.d3who small').textContent = eye.r = r.kind === 'week' ? 'Team Cup' : 'Team game';
          }
        } });
    }

    function setup() { BPToday.leave(); idle('derby3', true); lv = api.G.lv = lvMine;
      playing = false; duel = null; ab = eye = vs = kn = null; onOver = null; clearTimeout(soonT); hud.classList.remove('eye'); kit.e.d_menu(kit.game); hud.innerHTML = ''; menu.className = 'd3m start'; var beat = RO.players.filter(function (x) { return RO.rec('derby3', x.id).w; }).length;
      menu.innerHTML = '<button class="d3x d3back" data-d="quit" aria-label="Back to the arcade">' + BACK + '</button><h1><small>Under the lights</small>Home Run Derby</h1><div class="d3box d3home">' + levels(def, lv) + '<button class="d3go" data-d="quick">Quick match<small>Homers, eye or at-bats against a rival</small></button><div class="d3two"><button data-d="eyepage"><b>Ball or strike</b><small>Quick reads</small></button><button data-d="realpage"><b>Real at-bats</b><small>Situations</small></button></div><div class="d3two"><button data-d="knowit"><b>Know it first</b><small>What would you do?</small></button><button data-d="lobby"><b>Team Lobby</b><small>Play for prizes</small></button></div><div class="d3two"><button data-d="league"><b>Rivals</b><small>' + beat + ' of 18 beaten</small></button><button data-d="play"><b>Full derby</b><small>3 rounds, 8 hitters</small></button></div><button class="d3me" data-d="look">' + esc(last) + ', number ' + me.no + ', bats ' + (me.lefty ? 'left' : 'right') + ' <u>Change</u></button></div>';
    }
    function dressing() {
      sheet('<h2>Your hitter</h2><div class="d3row"><span>Bats</span><div class="d3seg"><button data-d="bat:0" aria-pressed="' + !me.lefty + '">Right</button><button data-d="bat:1" aria-pressed="' + !!me.lefty + '">Left</button></div></div>' +
        '<div class="d3row"><span>Number</span><div class="d3num"><button data-d="no:-1" aria-label="Lower number">−</button><b>' + me.no + '</b><button data-d="no:1" aria-label="Higher number">+</button></div></div><div class="d3row"><span>Hitter</span><div class="d3sk">' + SKIN.map(function (c, i) { return '<button data-d="skin:' + i + '" style="background:' + c + '" aria-label="Skin tone ' + (i + 1) + '" aria-pressed="' + (i === me.skin) + '"></button>'; }).join('') + '</div></div><button class="d3go" data-d="home">Done</button>');
    }
    function dress() { state.skin = TINT[me.skin]; state.dark = me.skin > 2; draw.picture('jersey', jersey(look, me.no, last, capLogo)); mine = null; store(me); }
    el.addEventListener('click', function (ev) {
      var l = ev.target.closest('[data-a^="lv:"]'); if (l && draw) return level(+l.dataset.a.slice(3)); var b = ev.target.closest('[data-d]'); if (!b || !draw && b.dataset.d !== 'quit' && b.dataset.d !== 'retry') return; var d = b.dataset.d.split(':'), v = +d[1]; api.S.ctx(); if (playing && !kn) b.blur(); // or the space bar would press it again
      if (d[0] === 'quit') return b.closest('.d3h') ? toMenu() : quit(); if (d[0] === 'retry') return go();
      if (d[0] === 'mute') { api.S.setMuted(!api.S.muted); return mute(); } if (d[0] === 'ff') return hurry(); if (d[0] === 'play') { newDerby(); window.__d3 && (window.__d3.R = R); return playRound(0); } if (d[0] === 'quick') return meet(RO.random({ not: foe && foe.id, by: 'pow' })); if (d[0] === 'face') return meet(RO.get(d[1])); if (d[0] === 'match' || d[0] === 'again') return playMatch(); if (d[0] === 'league') return league(); if (d[0] === 'lobby') return lobby(); if (d[0] === 'home') return setup(); if (d[0] === 'look') return dressing(); if (d[0] === 'on') return goOn(); if (d[0] === 'send') return sendIt(d[1]); if (d[0] === 'realpage') return realPage(); if (d[0] === 'real') return playReal(); if (d[0] === 'eyepage') return eyePage(); if (d[0] === 'eye') return playEye(); if (d[0] === 'more') return tied && faceOff(tied.kind, tied); if (d[0] === 'vs') { me.vs = v; store(me); menu.querySelectorAll('.d3vsg button').forEach(function (q) { q.setAttribute('aria-pressed', q === b); }); return; } if (d[0] === 'eyc') { me.eyC = v; store(me); return eyePage(); } if (d[0] === 'eyn') { me.eyN = Math.max(10, Math.min(60, (me.eyN || 20) + v)); store(me); return eyePage(); } if (d[0] === 'abn') { me.abN = Math.max(3, Math.min(30, (me.abN || 5) + v)); store(me); return realPage(); } if (d[0] === 'knowit') return knowIt(); if (d[0] === 'know') return answer(v); if (d[0] === 'asknext') return onAsk(); if (d[0] === 'abt') { me.abT = v; store(me); return realPage(); } if (d[0] === 'next') return playRound(R.n + 1); if (d[0] === 'done') return done();
      if (d[0] === 'bat') me.lefty = v; if (d[0] === 'skin') me.skin = v; if (d[0] === 'no') me.no = (me.no + v + 100) % 100, me.noSet = 1; dress(); dressing();
    });

    function go() {
      var fonts = document.fonts ? Promise.race([Promise.all(['800 40px "Barlow Condensed"', 'italic 800 40px "Barlow Condensed"', '700 40px "Barlow Condensed"', '40px Lobster'].map(function (f) { return document.fonts.load(f); })).catch(function () {}), new Promise(function (r) { setTimeout(r, 2500); })]) : 0;
      var src = !Z.logo || Z.logo === 'TEAMLOGO' ? api.IMG + 'team-logo.png' : Z.logo;
      var loaded = loader(menu, look, src), art = ['skin1', 'skin2', 'cloth', 'bits', 'grass', 'fans'];
      Promise.all([load(), picture(src), fonts].concat(art.map(function (n) { return art3(n); }))).then(function (r) {
        if (gone || !api.alive(tok)) return leave(); logo = r[1]; var pic = {}; art.forEach(function (n, i) { if (!r[3 + i]) throw new Error(n); pic[n] = r[3 + i]; }); var lc = canvas(256, 256); if (logo) { var k = 246 / Math.max(logo.width, logo.height); lc.getContext('2d').drawImage(logo, 128 - logo.width * k / 2, 128 - logo.height * k / 2, logo.width * k, logo.height * k); }
        capLogo = lc; if (draw) return; draw = stage.draw({ assets: kit.mesh, field: window.S3Field, keep: !!window.__keep, pics: { logo: lc, them: lc, foeP: canvas(4, 4), foe0: canvas(4, 4), foe1: canvas(4, 4), foe2: canvas(4, 4), foe3: canvas(4, 4), foe4: canvas(4, 4), mate: canvas(4, 4), jersey: jersey(look, me.no, last, lc), coach: jersey(look, 42, 'Coach', lc), fans: crowd(look, pic.fans), skin1: pic.skin1, skin2: pic.skin2, cloth: pic.cloth, bits: pic.bits, grass: pic.grass, wall: wall(look, logo), led: ribbon(look), sign: sign(look, logo), screen: board(look, logo, { big: 'HOME RUN DERBY', sub: look.name.toUpperCase() }) } });
        size(); loaded(function () { if (gone || !draw) return; setup(); callNine(); var T = BPToday.day('derby3'), n0 = me.eyN; if (T) { if (T.drill === 'work') workOn(T.w); else if (T.drill === 'game') { var a0 = me.abN; me.abN = T.n; playReal(null, 1); me.abN = a0; } else if (T.drill === 'real') playReal(null, 1); else if (T.drill === 'knowit') { var q0 = me.knN; me.knN = T.n; knowIt(); me.knN = q0; } else { if (T.drill === 'fix') { var wk = BPToday.weak(), take = !wk || wk[0] !== 'derby3' || /go by/.test(wk[1]); BPToday.aim(take ? 'ball' : 'strike', take ? 'Letting balls go by' : 'Swinging at strikes'); } me.eyN = T.drill === 'fix' ? 20 : T.n; playEye(); me.eyN = n0; } } else fromLink(); prev = performance.now(); raf = requestAnimationFrame(tick);
        window.__d3 = { kit: kit, state: state, draw: draw, advance: advance, start: playRound, hold: function () { cancelAnimationFrame(raf); el.dataset.fixed = 1; }, real: playReal, eye: playEye, auto: function (v) { kit.e.d_auto(kit.game, v); }, card: function () { return mine || makeCard(); }, get H() { return H; }, over: roundOver, R: R, meet: function (id) { meet(RO.get(id)); } }; });
      }).catch(sorry);
    }
    go();
  }

  function css() { ['https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,600;0,700;0,800;1,800&family=Lobster&display=swap'].forEach(function (h) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = h; document.head.appendChild(l); }); }
  css();
  var def = { name: 'Home Run Derby', icon: 'derby', blurb: 'A real ballpark at night. Aim, time it, and hit it into the seats.', unit: 'home runs',
    lv: ['Slow pitches and a ring that shows when to swing.', 'A little quicker, a little less help.', 'Real batting practice speed. No ring.', 'Fast, with movement. Every inch counts.'] };
  /* the ballpark, players, pictures and sounds, for the other 3D games */
  /* what to say when a game can't start: the download, the phone running out of room, or a phone that can't draw it */
  function wontLoad(e) {
    var m = String(e && e.message || e || ''), net = navigator.onLine === false || /fetch|load failed|network|^(skin\d|cloth|bits|grass|fans)$|\b[45]\d\d\b/i.test(m);
    return '<div class="d3box"><h2>The park won’t load</h2><p>' + (net ? 'Part of the game didn’t download. Check your connection, then try again.' : m === 'lost' || m === 'memory' ? 'Your phone ran low on memory. Close a few other apps, then try again.' : 'This phone or browser may be too old for the 3D games. Update it, or try another phone.') + '</p><button class="d3go" data-d="retry">Try again</button><a class="d3sub" href="./">Back to the Arcade</a></div>';
  }
  /* the number he picked, 0 too; until he picks one, the one on the team's roster */
  function numberOf(s, P) { return s.no != null && (s.noSet || s.no !== 7) ? +s.no : P.data.num || 7; }
  /* the same player in every 3D game: his number and skin are kept with the Derby's */
  function Self(P) {
    function read() { try { return JSON.parse(localStorage.getItem('bp-derby3d') || '{}') || {}; } catch (e) { return {}; } }
    function keep(k, v) { var s = read(); s[k] = v; if (k === 'no') s.noSet = 1; try { localStorage.setItem('bp-derby3d', JSON.stringify(s)); } catch (e) {} }
    var s0 = read(), me = { no: numberOf(s0, P), skin: s0.skin == null ? 1 : s0.skin };
    me.html = function (rows) { return '<h2>Your player</h2>' + (rows || '') + '<div class="d3row"><span>Number</span><div class="d3num"><button type="button" data-d="myno:-1" aria-label="Lower number">−</button><b>' + me.no + '</b><button type="button" data-d="myno:1" aria-label="Higher number">+</button></div></div><div class="d3row"><span>Skin</span><div class="d3sk">' + SKIN.map(function (c, i) { return '<button type="button" data-d="myskin:' + i + '" style="background:' + c + '" aria-label="Skin tone ' + (i + 1) + '" aria-pressed="' + (i === me.skin) + '"></button>'; }).join('') + '</div></div><p class="s3q">This is your player in all four games.</p><button class="d3go" data-d="home">Done</button>'; };
    me.number = function (by) { me.no = (me.no + by + 100) % 100; keep('no', me.no); }; me.tone = function (v) { me.skin = v; keep('skin', v); };
    return me;
  }
  /* a call or another app in the middle of a play: everything waits, and goes on where it was after a tap. Phones also throw a page's
     picture away while it's out of sight, so it's painted again from the same pieces instead of ending the game */
  function Stage(cv, el, o) {
    var box = null, real = null, made = null, far = null, dots = null, over = false, t = 0, pics = {}, me = { up: false };
    function shut() { if (box) box.remove(); box = null; }
    function show(html) { shut(); me.up = true; o.stop(); box = document.createElement('div'); box.className = 'd3pz'; box.innerHTML = '<div class="d3box">' + html + '</div>'; el.appendChild(box); }
    function off() { shut(); clearTimeout(t); t = setTimeout(function () { if (!box && me.up) { me.up = false; o.go(); } }, 450); }
    me.pause = function () { if (me.up || over) return; show('<h2>Paused</h2><p>Your play is right where you left it.</p><button type="button" class="d3go">Keep going</button>'); box.querySelector('button').onclick = off; };
    me.end = function () { over = true; clearTimeout(t); shut(); cv.removeEventListener('webglcontextlost', lost); cv.removeEventListener('webglcontextrestored', back); };
    function lose() { if (document.hidden) { t = setTimeout(lose, 4000); return; } me.end(); me.up = false; o.sorry('lost'); }
    function lost(ev) { ev.preventDefault(); if (over) return; real = null; me.was = o.playing(); show('<h2>One moment</h2><p>Setting the field again.</p>'); clearTimeout(t); t = setTimeout(lose, 6000); }
    function back() {
      if (over) return; clearTimeout(t);
      try { real = new window.Derby3DDraw(cv, made); for (var k in pics) real.picture(k, pics[k]); if (far) real.farMesh(far); if (dots) real.size(dots[0], dots[1]); } catch (e) { real = null; return lose(); }
      if (me.was) { me.up = false; me.pause(); } else off();
    }
    me.draw = function (opts) {
      made = opts; real = new window.Derby3DDraw(cv, opts); cv.addEventListener('webglcontextlost', lost); cv.addEventListener('webglcontextrestored', back);
      return { picture: function (k, p) { pics[k] = p; if (real) real.picture(k, p); }, farMesh: function (x) { far = x; if (real) real.farMesh(x); }, size: function (w, h) { dots = [w, h]; if (real) real.size(w, h); },
        frame: function (a, b, c) { if (real) return real.frame(a, b, c); }, play: function (a, b, c) { if (real) return real.play(a, b, c); }, portrait: function (a, b) { if (!real) throw new Error('lost'); return real.portrait(a, b); }, end: function () { me.end(); if (real) real.end(); } };
    };
    return me;
  }
  /* a phone that falls behind gets fewer dots and a simpler picture, a step at a time. An iPhone in Low Power Mode holds every page
     to 30 pictures a second however little there is to draw, so if two steps change nothing, the sharp picture comes back.
     The first second and a half doesn't count: the phone is still getting ready */
  function Pace(state, size) {
    var n = -90, slow = 0, even = 0, sum = 0, steps = 0, held = false, me = { scale: 1, tick: tick }; try { held = sessionStorage.getItem('bp-30') === '1'; } catch (e) {}
    function set(k, lean, crowd) { me.scale = k; state.lean = lean; state.crowd = crowd; size(); }
    function tick(dt) {
      if (++n <= 0) return; sum += dt; if (dt > .026) slow++; if (dt > .029 && dt < .038) even++; if (n <= 70) return;
      var behind = slow > 42, at30 = even > 60 && sum / n < .037; n = slow = even = sum = 0; if (!behind || held && at30) return;
      if (held) { held = false; steps = 9; try { sessionStorage.removeItem('bp-30'); } catch (e) {} } // slower than 30: it really is behind
      else if (steps === 2 && at30) { held = true; try { sessionStorage.setItem('bp-30', '1'); } catch (e) {} return set(1, 0, 1); }
      if (me.scale > .5) { steps++; set(Math.max(.5, me.scale * .8), 1, Math.max(.5, state.crowd - .15)); }
    }
    return me;
  }
  /* how hard it is, picked right on each game's menu. The buttons carry the same names the old level screen used */
  function levels(d, lv) {
    return '<p class="s3q">Level</p><div class="d3seg s3seg n4 lvs3">' + ['Easy', 'Medium', 'Hard', 'Expert'].map(function (n, i) { return '<button type="button" data-a="lv:' + i + '" aria-pressed="' + (i === lv) + '">' + n + '</button>'; }).join('') + '</div><p class="lvw">' + d.lv[lv] + '</p>';
  }
  /* an update may refresh the page while he's on a menu, never while he's playing (auto-update.js looks at this) */
  function idle(key, on) { if (on) delete document.documentElement.dataset.game; else document.documentElement.dataset.game = key; }
  window.BP3D = { levels: levels, idle: idle, Self: Self, Pace: Pace, Stage: Stage, wontLoad: wontLoad, own: own, loader: loader, ink: ink, paint: paint, load: load, warm: warm, tag: tag, grab: grab, art: art3, get: function (f) { return get(f); }, here: HERE, picture: picture, canvas: canvas, jersey: jersey, crowd: crowd, wall: wall, ribbon: ribbon, sign: sign, board: board, Audio: Audio, fit: fit, face: FACE, rgb: rgb, shade: shade, esc: esc, skin: SKIN, tint: TINT };
  window.FX_EXTRA = window.FX_EXTRA || {};
  window.FX_EXTRA.derby3 = { def: def, run: visit, menu: true };
  if (/[?&]g=derby2\b/.test(location.search)) location.replace(location.search.replace('g=derby2', 'g=derby3'));
  if (/[?&]g=derby3\b/.test(location.search)) warm(load);
})();
