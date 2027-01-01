/* Drill clips: the player around the picture. Loads a clip, runs the clock, shows the step you're watching, and lets you slow it down or walk around him.
   window.ProClip(element, { clip: 'v7', look: {...} }) */
(function () {
  var me = document.currentScript && document.currentScript.src || '', HERE = me.replace(/clip\.js.*$/, ''), TAG = (me.match(/\?.*$/) || [''])[0];
  var SKIN = [[1.10, 1.07, 1.03, 0], [1.02, .88, .74, 0], [.70, .50, .33, 0], [2.05, 2.1, 1.7, 1], [1.45, 1.42, 1.28, 1]], HAIR = [[.105, .058, .030], [.018, .012, .009], [.012, .009, .008], [.30, .175, .075], [.008, .007, .007]];
  /* the team: number, skin, hair. The same drill always gets the same player, a partner is somebody else, and a mirror shows the player himself */
  var TEAM = [[7, 1, 1], [3, 0, 0], [24, 2, 2], [11, 0, 3], [5, 4, 4], [18, 1, 0], [21, 0, 1], [9, 3, 4], [14, 2, 1], [2, 0, 0], [27, 1, 1], [16, 4, 2]];
  function cast(men, id) {
    var h = 7; String(id).replace(/[a-e]$/, '').split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) % 9973; }); var me = TEAM[h % TEAM.length], n = h % TEAM.length, used = [me[0]];
    men.forEach(function (q, j) {
      if (q.look) return; if (!j || q.flip) { q.look = me; return; }
      do { n = (n + 5) % TEAM.length; } while (used.indexOf(TEAM[n][0]) >= 0 && used.length < TEAM.length); used.push(TEAM[n][0]); q.look = TEAM[n];
    });
  }
  /* glove leathers: saddle tan with blond backs, black with tan laces, walnut with tan */
  var HIDE = [[[.36, .125, .038], [.68, .46, .22], [.58, .30, .095]], [[.020, .018, .018], [.026, .024, .024], [.50, .27, .09]], [[.17, .060, .024], [.42, .19, .065], [.60, .36, .15]]];
  var LOOK = { name: 'Big Dawgz', short: 'Dawgz', tp: '#4b1f8c', ta: '#f2b01e', logo: null };
  function rgb(h) { return [1, 3, 5].map(function (i) { return Math.pow(parseInt(h.substr(i, 2), 16) / 255, 2.2); }); }
  /* the new look keeps its own player, cloth and clips here; everything else is shared with the folder above */
  var OWN = /^(kid|cloth|clips|drill)/, UP = HERE + '../';
  function get(f, k) { return fetch((OWN.test(f) ? HERE : UP) + f + TAG).then(function (r) { if (!r.ok) throw new Error(f + ' ' + r.status); if (BIG[f]) return count(f, r); return k === 'json' ? r.json() : r.arrayBuffer(); }); }
  /* how far the first big download is, from 0 to 1 */
  var BIG = { 'kid.bin': 1393, 'cloth.bin': 2332, 'props.bin': 354, 'drill.wasm': 144 }, got = {}, told = [];
  function count(f, r) {
    if (!r.body || !r.body.getReader) { got[f] = BIG[f]; tell(); return r.arrayBuffer(); } var rd = r.body.getReader(), L = [], n = 0;
    return (function next() { return rd.read().then(function (x) { if (x.done) { var a = new Uint8Array(n), o = 0; L.forEach(function (c) { a.set(c, o); o += c.length; }); got[f] = BIG[f]; tell(); return a.buffer; } L.push(x.value); n += x.value.length; got[f] = Math.min(BIG[f], n / 1000); tell(); return next(); }); })();
  }
  function tell() { var a = 0, b = 0; for (var k in BIG) { a += got[k] || 0; b += BIG[k]; } told.forEach(function (f) { f(a / b); }); }
  /* the next clip, fetched ahead so it opens right away. Keeps the last few only */
  var ahead = {}, order = [];
  function both(id) { var p = ahead[id]; if (!p) { p = ahead[id] = Promise.all([get('clips/' + id + '.json', 'json'), get('clips/' + id + '.bin')]); order.push(id); if (order.length > 4) delete ahead[order.shift()]; p.catch(function () { if (ahead[id] === p) { delete ahead[id]; order.splice(order.indexOf(id), 1); } }); } return p; }
  function pic(src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { no(new Error(src)); }; i.src = src + TAG; }); }
  function gun(b) { return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }
  var once = {}; function load(n, f) { return once[n] || (once[n] = f().catch(function (e) { once[n] = null; throw e; })); }
  function wasm() { return load('wasm', function () { return get('drill.wasm').then(function (b) { return WebAssembly.instantiate(b, {}); }).then(function (r) { var x = r.instance.exports, e = {}; Object.keys(x).forEach(function (k) { e[k] = x[k]; }); if (e.__wasm_call_ctors) e.__wasm_call_ctors(); e.room = function (n) { var p = e.blood_alloc(n, 16) >>> 0; if (!p) throw new Error('memory'); return p; }; return e; }); }); }
  function kit() {
    return load('kit', function () {
      return Promise.all([get('kid.json', 'json'), get('kid.bin'), get('props.json', 'json'), get('props.bin'), get('set.json', 'json'), wasm(), get('cloth.bin')]).then(function (r) {
        return Promise.all([unzip(r[5], r[1]), unzip(r[5], r[3]), unzip(r[5], r[6])]).then(function (z) {
          var h = new Uint32Array(z[0], 0, 4), nv = h[1], ni = h[2], p = r[2]; var jo = new Float32Array(r[0].joints), sh = new Float32Array(r[0].shapes), e = r[5];
          var jp = e.room(jo.byteLength), sp = e.room(sh.byteLength); new Float32Array(e.memory.buffer, jp, jo.length).set(jo); new Float32Array(e.memory.buffer, sp, sh.length).set(sh);
          /* the cloth: resting points, sizes, triangles and fold shapes live in Blood's memory; how the drawn points hang on it goes to the painter */
          var cz = z[2], ch = new Uint32Array(cz, 0, 8), nc = ch[0], q = 32; function put(bytes, pad) { var a = e.room(bytes), v = new Uint8Array(cz, q, bytes); new Uint8Array(e.memory.buffer, a, bytes).set(v); q += bytes; return a; }
          var cl = { n: nc, split: ch[1], shirt: ch[4], folds: ch[4] + ch[5], tris: ch[2] * 3 }; cl.rest = put(nc * 24); cl.size = put(cl.folds * 4); cl.tri = put(cl.tris * 2); var hang = new Uint8Array(nv * 12); hang.set(new Uint8Array(cz, q, ch[3] * 12)); /* points added after the cloth was made hang on nothing */ q += ch[3] * 12; cl.shapesN = cl.split * 3 * ch[4] + (nc - cl.split) * 3 * ch[5]; cl.shapes = put(cl.shapesN); cl.out = []; cl.outN = Math.ceil(nc / 128) * 1024;
          outward(hang, new Float32Array(e.memory.buffer, cl.rest, nc * 3), new Uint16Array(e.memory.buffer, cl.tri, cl.tris), new DataView(z[0], 16));
          return { e: e, cloth: cl, rig: r[0], j: [jp, jo.length], s: [sp, sh.length], sets: r[4], things: p.things, mesh: { hang: hang, verts: new Uint8Array(z[0], 16, nv * 32), tris: new Uint16Array(z[0].slice(16 + nv * 32, 16 + nv * 32 + ni * 2)), propV: new Uint8Array(z[1], 0, p.nv * 24), propI: new Uint16Array(z[1].slice(p.nv * 24, p.nv * 24 + p.nt * 2)) } };
        });
      });
    });
  }
  /* marks each drawn point of the cloth as outside (1) or lining (2), from the resting shape, so a deep fold can't turn its light around */
  function outward(hang, P, T, V) {
    var N = new Float32Array(P.length), H = new Uint16Array(hang.buffer);
    for (var i = 0; i < T.length; i += 3) {
      var a = T[i] * 3, b = T[i + 1] * 3, c = T[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      [a, b, c].forEach(function (j) { N[j] += n[0]; N[j + 1] += n[1]; N[j + 2] += n[2]; });
    }
    for (var v = 0; v * 6 < H.length; v++) if (H[v * 6 + 3]) { var d = 0; for (var k = 0; k < 3; k++) for (var q = 0; q < 3; q++) d += N[H[v * 6 + k] * 3 + q] * V.getInt8(v * 32 + 16 + q) * hang[v * 12 + 8 + k]; H[v * 6 + 3] = d < 0 ? 2 : 1; }
  }
  function unzip(e, b) { if (window.DecompressionStream) return gun(b); return load('unzip', function () { return new Promise(function (ok, no) { var t = document.createElement('script'); t.src = UP + 'unzip.js' + TAG; t.onload = ok; t.onerror = function () { no(new Error('unzip')); }; document.head.appendChild(t); }); }).then(function () { return window.DrillUnzip(b); }); }
  /* ---------- the shirt ---------- */
  var FACE = '"Barlow Condensed","Archivo","Arial Narrow",Impact,sans-serif';
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function jersey(look, number, home) {
    var c = canvas(1024, 512), g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    function put(t, x, y, font, size, max, line) { g.save(); g.translate(x, y); g.scale(1, .667); do { g.font = font.replace('$', size); size -= 2; } while (size > 8 && g.measureText(t).width > max); if (line) { g.lineWidth = line; g.strokeStyle = look.ta; g.strokeText(t, 0, 0); } g.fillStyle = home ? look.tp : '#fff'; g.fillText(t, 0, 0); g.restore(); }
    g.save(); g.translate(256, 190); g.rotate(-.1); g.beginPath(); g.moveTo(-112, 34); g.quadraticCurveTo(10, 46, 128, 26); g.quadraticCurveTo(20, 62, -112, 34); g.fillStyle = look.ta; g.fill(); put(look.short, 0, 0, '$px Yellowtail,"Lobster","Brush Script MT",cursive', 128, 290, 8); g.restore();
    put(String(number), 338, 306, '800 $px ' + FACE, 138, 116, 11); put(look.name.toUpperCase(), 768, 124, '800 $px ' + FACE, 62, 290, 0); put(String(number), 768, 272, '800 $px ' + FACE, 306, 290, 18); return c;
  }
  function badge(look) { var c = canvas(256, 256), g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; if (look.logo) { var k = 246 / Math.max(look.logo.width, look.logo.height); g.drawImage(look.logo, 128 - look.logo.width * k / 2, 128 - look.logo.height * k / 2, look.logo.width * k, look.logo.height * k); return c; } g.font = '190px Yellowtail,cursive'; g.lineJoin = 'round'; g.lineWidth = 26; g.strokeStyle = '#fff'; g.strokeText(look.short[0], 124, 140); g.lineWidth = 12; g.strokeStyle = look.tp; g.strokeText(look.short[0], 124, 140); g.fillStyle = look.ta; g.fillText(look.short[0], 124, 140); return c; }
  /* ---------- one painter for the whole page ---------- */
  function Player(el, opt) {
    /* the dirt he kicks up, at clip time t */
    function puffs(i, t) { if (!i.puffs || !i.act) return null; var a = i.act, k = 1; while (k < a.length - 1 && a[k][0] <= t) k++; var p = a[k - 1], q = a[k], cut = q[0] - p[0] < .05, now = cut ? q[1] : p[1] + (q[1] - p[1]) * (t - p[0]) / (q[0] - p[0]), out = [];
      for (k = 0; k < i.puffs.length && out.length < 40; k++) { var d = i.puffs[k], g = (now - d[3]) / (.6 + d[2] * 2.2); if (g <= 0 || g >= 1) continue; var r = d[2] * (.5 + 1.9 * Math.pow(g, .45)); var m = 1; i.puffs.forEach(function (e, j) { if (j !== k && e[3] <= now && now - e[3] < .5 && Math.hypot(e[0] - d[0], e[1] - d[1]) < .6) m++; }); out.push([d[0], r * .30 + g * d[2] * .5, d[1], Math.min(r, .42 + r * .25), .62 / Math.sqrt(m) * Math.min(1, g * 14) * Math.pow(1 - g, 1.5), (k * .618) % 1, (k * .377) % 1]); } return out; }
    var self = this, cv = document.createElement('canvas'), look = Object.assign({}, LOOK, opt.look || {}), K = null, S = null, stage = null, C = null, raf = 0, last = 0, t = 0, dead = false, playing = false, rate = 1, yaw = 0, up = 0, near = 1, have = {}, out = 0, dirty = true, slowest = 0, lawn = 1, lefty = false, home = opt.home !== false, scale = Math.min(window.devicePixelRatio || 1, 2);
    el.appendChild(cv); self.canvas = cv; self.on = opt.on || function () {};
    function floats(p, n) { return new Float32Array(K.e.memory.buffer, p, n); }
    self.ready = kit().then(function (k) {
      K = k; out = K.e.room(4400 * 4); stage = new window.ProStage(cv, K.mesh, opt.keep); self.stage = stage;
      var face = new FontFace('Yellowtail', 'url(' + UP + '../fonts/cards/yellowtail.woff2)'), A = UP + '../arcade/derby3d/'; 
      return Promise.all([pic(A + 'skin1.webp'), pic(A + 'skin2.webp'), pic(A + 'cloth.webp'), pic(A + 'bits.webp'), pic(HERE + 'glove_n.webp'), pic(HERE + 'glove_m.webp'), face.load().then(function (f) { document.fonts.add(f); }, function () {})]);
    }).then(function (p) { stage.picture('skin1', p[0], { wrap: 1 }); stage.picture('skin2', p[1], { wrap: 1 }); stage.picture('cloth', p[2], { wrap: 1 }); stage.picture('bits', p[3], { wrap: 1 }); stage.picture('glove_n', p[4]); stage.picture('glove_m', p[5]); stage.picture('logo', badge(look)); });
    function shirt(no) { var n = 'j' + no + (home ? 'h' : 'a'); if (!stage.has(n)) stage.picture(n, jersey(look, no, home)); return n; }
    self.home = function (v) { if (v != null && v !== home) { home = !!v; dirty = true; if (!playing && C) draw(); } return home; };
    if (opt.progress) told.push(opt.progress);
    self.warm = function (id) { self.ready.then(function () { both(id).catch(function () {}); }); };
    self.load = function (id) {
      var want = id; self.want = id; self.pause();
      return self.ready.then(function () { return both(id); }).then(function (r) {
        if (self.want !== want || dead) return; var info = r[0], z = new Uint8Array(r[1]), e = K.e, raw = z[z.length - 4] | z[z.length - 3] << 8 | z[z.length - 2] << 16, set = K.sets[info.set];
        var zp = e.room(z.length), rp = e.room(raw), cp = e.room(raw); new Uint8Array(e.memory.buffer, zp, z.length).set(z); var n = e.c_unpack(zp, z.length, rp, raw, cp, raw / 2) >>> 0; e.blood_free(zp, z.length); e.blood_free(rp, raw); if (!n) throw new Error('clip'); if (C) e.blood_free(C.p, C.size);
        var fl = info.floor || set.floor, need = [['pano_' + set.id, 0], ['floor_' + set.floor, 2]]; if (info.dirt && info.dirt.length || fl === 'dirt') need.push(['floor_dirt', 2]);
        C = { p: cp, n: n, size: raw, info: info, set: set, len: info.len }; self.info = info; t = opt.at || 0; yaw = up = 0; near = 1;
        return Promise.all(need.filter(function (q) { return !stage.has(q[0]); }).map(function (q) { return pic(UP + q[0] + '.webp').then(function (i) { stage.picture(q[0], i, { wrap: q[1] || 1 }); }); })).then(function () { dirty = true; self.on('load', info); draw(); });
      });
    };
    function parts(m) { var P = K.rig.parts, n = ['head', 'arms', 'handR', 'jersey', 'pants', 'belt', 'shoes', 'eyes', 'brows'], o = []; if (m.hand !== 'mitt' && m.hand !== 'glove') n.push('handL'); else n.push(m.hand); (m.hat === 'none' ? ['hair'] : ['hair', m.hat || 'cap']).forEach(function (h) { n.push(h); }); if (C.set.floor === 'grass') n.push('cleats'); if (m.gear) m.gear.forEach(function (g) { n.push(g); }); n.forEach(function (k) { if (P[k]) o.push({ r: P[k], over: k === 'chest' ? .03 : 0, shade: k !== 'eyes' && k !== 'brows' }); }); return o; }
    function cloth(j) { var c = K.cloth, e = K.e; if (self.stiff) return null; if (!c.out[j]) c.out[j] = e.room(c.outN * 4); return e.c_cloth(C.p, C.n, j, t, c.rest, c.n * 6, c.size, c.folds, c.tri, c.tris, c.shapes, c.shapesN, c.split, c.shirt, c.out[j], c.outN) ? floats(c.out[j], c.outN) : null; }
    /* where a player's eyes point, apart from his head: on the ball when it's in front of him, otherwise small glances. And he blinks. [left, up, how closed] */
    function rnd(a) { a = Math.sin(a * 127.1 + 11.7) * 43758.5; return a - Math.floor(a); }
    var gz = [];
    function gaze(o, at, j, things) {
      var a = at + 60, x = 0, y = -.03, best = 9, k = Math.hypot(o[a], o[a + 4], o[a + 8]) || 1, E = [0, 1.425, .124], w = [0, 4, 8].map(function (r) { return o[a + r] * E[0] + o[a + r + 1] * E[1] + o[a + r + 2] * E[2] + o[a + r + 3]; });
      things.forEach(function (n, i) { var b = 64 + i * 12; if (!/ball|tennis|sock|wiffle/.test(n) || !o[b] && !o[b + 1]) return; var d = [o[b + 3] - w[0], o[b + 7] - w[1], o[b + 11] - w[2]], l = [0, 1, 2].map(function (c) { return (o[a + c] * d[0] + o[a + 4 + c] * d[1] + o[a + 8 + c] * d[2]) / k; }), q = Math.hypot(d[0], d[1], d[2]), h = Math.atan2(l[0], l[2]), v = Math.atan2(l[1], Math.hypot(l[0], l[2])); if (l[2] > 0 && Math.abs(h) < .95 && v > -1.15 && v < .8 && q < best) { best = q; x = h; y = v; } });
      if (best > 8) { var s = Math.floor(t / 1.3 + j * .37); x = (rnd(s + j * 7) - .5) * .16; y = -.04 + (rnd(s + j * 7 + 3) - .5) * .08; }
      x = Math.max(-.42, Math.min(.42, x)); y = Math.max(-.34, Math.min(.22, y)); var g = gz[j]; if (g && playing) { x = g[0] + (x - g[0]) * .35; y = g[1] + (y - g[1]) * .35; } gz[j] = [x, y];
      var n = Math.floor(t / 2.9), z = (t - n * 2.9) - .5 - rnd(n + j * 13) * 1.9, c = playing && z > 0 && z < .2 ? (z < .07 ? z / .07 : z < .10 ? 1 : 1 - (z - .10) / .10) : 0; if (!j) C.info.steps.forEach(function (q) { if (/eyes closed/.test(q[2])) { var u = q[0] + (q[1] - q[0]) * .35; if (t >= u && t < q[1]) c = Math.max(c, Math.min(1, (t - u) / .15)); } }); return [x, y, c];
    }
    function draw() {
      if (!C || dead) return; var e = K.e, i = C.info, w = cv.clientWidth || 360, h = cv.clientHeight || 360; stage.size(w * scale, h * scale);
      e.c_frame(C.p, C.n, K.j[0], K.j[1], K.s[0], K.s[1], t, w / h, lefty ? -yaw : yaw, up, near, out, 4400); var o = floats(out, 4400), s = C.set, half = i.wide || 3.2, m = i.mid || [o[56], .7, o[58]]; if (!i.mid) m = [o[56], .7, o[58]]; if (lefty) m = [-m[0], m[1], m[2]];
      e.c_light(m[0], m[1], m[2], s.sun[0], s.sun[1], s.sun[2], half, out + 80, 16); o = floats(out, 4400);
      cast(i.men, i.id || self.want); var men = i.men.map(function (q, j) { var who = q.look, k = SKIN[who[1]]; return { at: 384 + j * 648, flip: !q.flip === !lefty ? 1 : -1, parts: q.p || (q.p = parts(q)), jersey: shirt(who[0]), team: rgb(q.team || look.tp), gold: rgb(look.ta), skin: k.slice(0, 3), dark: k[3], hair: HAIR[who[2]], hide: HIDE[who[0] % 3][0], hide2: HIDE[who[0] % 3][1], lace: HIDE[who[0] % 3][2], home: home, away: q.away, hat: q.hat !== 'none', gear: q.gear && q.gear.indexOf('shins') >= 0, cloth: cloth(j) }; }); o = floats(out, 4400); men.forEach(function (q, j) { q.gaze = gaze(o, q.at, j, i.things); });
      var th = i.things.map(function (n, j) { return { at: 64 + j * 12, mesh: K.things[n], n: n }; }).filter(function (t) { return t.n !== 'node'; }), bl = [], ln = [], tr = [], mk = [], mc = [];
      men.forEach(function (q) { [15 + 0, 18, 22, 0, 10, 15].forEach(function (b, z) { if (!z) return; var B = K.rig.joints, a = q.at + b * 12, x = B[b * 3], y = B[b * 3 + 1], c = B[b * 3 + 2]; bl.push((o[a] * x + o[a + 1] * y + o[a + 2] * c + o[a + 3]) * q.flip, o[a + 8] * x + o[a + 9] * y + o[a + 10] * c + o[a + 11], Math.max(0, o[a + 4] * x + o[a + 5] * y + o[a + 6] * c + o[a + 7] - (z < 3 ? .06 : .05)), z === 3 ? 1 : z < 3 ? .9 : .45); }); });
      th.forEach(function (q) { if (/ball|tennis|sock|wiffle/.test(q.n) && o[q.at] && bl.length < 92) bl.push(o[q.at + 3], o[q.at + 11], Math.max(0, o[q.at + 7] - .035), .35); });
      function spot(q) { if (q.length === 3) return function () { return q; }; var a = (q[0] < 0 ? 64 + (-1 - q[0]) * 12 : 384 + (q[0] / 100 | 0) * 648 + (q[0] % 100) * 12), p = [0, 4, 8].map(function (r) { return o[a + r] * q[1] + o[a + r + 1] * q[2] + o[a + r + 2] * q[3] + o[a + r + 3]; }); return function () { return p; }; }
      (i.lines || []).forEach(function (l) { if (l.t && (t < l.t[0] || t > l.t[1])) return; var P = l.p.map(function (q) { return spot(q)(); }), sag = l.sag || 0, N = P.length - 1, H = l.h || l.w || .004;
        if (l.over) {   /* a band pulled tight lies across the chest instead of going through it */
          var A = P[0], B = P[N], f0 = spot(l.fw[0])(), f1 = spot(l.fw[1])(), F = [0, 1, 2].map(function (k) { return (f1[k] - f0[k]) * 10; }), D = [0, 1, 2].map(function (k) { return B[k] - A[k]; }), dd = D[0] * D[0] + D[1] * D[1] + D[2] * D[2];
          var mid = l.over.map(function (q) { var O = spot(q)(), u = Math.max(.04, Math.min(.96, ((O[0] - A[0]) * D[0] + (O[1] - A[1]) * D[1] + (O[2] - A[2]) * D[2]) / dd)), L = [0, 1, 2].map(function (k) { return A[k] + D[k] * u; }), k = Math.max(0, (O[0] - L[0]) * F[0] + (O[1] - L[1]) * F[1] + (O[2] - L[2]) * F[2]); return [L[0] + F[0] * k, L[1] + F[1] * k, L[2] + F[2] * k, u]; }).sort(function (a, b) { return a[3] - b[3]; });
          P = [A].concat(mid, [B]); N = P.length - 1;
        }
        if (l.rest) { var len = 0; for (var k = 0; k < N; k++) len += Math.hypot(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1], P[k + 1][2] - P[k][2]); H *= Math.sqrt(Math.min(1, l.rest / len)); } ln.push({ cloth: l.cloth, w: l.w || .004, h: H, col: l.col ? rgb(l.col) : [.02, .35, .08], up: l.up, at: function (u) { if (l.curve && N === 2) { var a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u; return [0, 1, 2].map(function (k) { return P[0][k] * a + P[1][k] * b + P[2][k] * c; }); } var x = u * N, j = Math.min(N - 1, x | 0), f = x - j; if (l.cloth || l.over) { var A = P[Math.max(0, j - 1)], B = P[j], C = P[j + 1], E = P[Math.min(N, j + 2)]; return [0, 1, 2].map(function (k) { return .5 * (2 * B[k] + (C[k] - A[k]) * f + (2 * A[k] - 5 * B[k] + 4 * C[k] - E[k]) * f * f + (3 * B[k] - A[k] - 3 * C[k] + E[k]) * f * f * f); }); } return [0, 1, 2].map(function (k) { return P[j][k] + (P[j + 1][k] - P[j][k]) * f - (k === 1 ? sag * 4 * f * (1 - f) : 0); }); } }); });
      (i.trails || []).forEach(function (q) { if (t < q.t || t > q.t + q.d.length / 30 + .5) return; var n = Math.min(q.d.length, Math.floor((t - q.t) * 30) + 1), f = q.d.slice(Math.max(0, n - (q.n || 16)), n), u = (t - q.t) * 30 + 1 - n, g = q.d[n - 1], h = q.d[n]; if (h && u > 0) f.push([g[0] + (h[0] - g[0]) * u, g[1] + (h[1] - g[1]) * u, g[2] + (h[2] - g[2]) * u]); if (f.length > 2) tr.push({ pts: f, w: q.w || .035, col: q.col ? rgb(q.col) : [1, .72, .12] }); });
      (i.marks || []).forEach(function (q) { if (q.t && (t < q.t[0] || t > q.t[1])) return; mk.push(q.p[0], q.p[1], q.p[2], q.p[3] || 0); var c = rgb(q.col || look.ta); mc.push(c[0], c[1], c[2], q.a || .85); });
      var D = puffs(i, t), di = (i.dirt || []).map(function (q) { return q.slice(); }), ch = (i.chalk || []).map(function (q) { return q.slice(); }), mx = i.mid ? i.mid[0] : 0;
      if (lefty) {   /* the same scene in a mirror. The players flip inside the painter, so their shirts still read the right way round */
        [1, 2, 3, 4, 8, 12, 16].forEach(function (k) { o[k] = -o[k]; }); th.forEach(function (q) { for (var k = 0; k < 4; k++) o[q.at + k] = -o[q.at + k]; }); mx = -mx;
        for (var b = 0; b < bl.length; b += 4) if (b >= men.length * 20) bl[b] = -bl[b]; ln.forEach(function (l) { var f = l.at; l.at = function (u) { var p = f(u); return [-p[0], p[1], p[2]]; }; if (l.up) l.up = [-l.up[0], l.up[1], l.up[2]]; });
        tr.forEach(function (q) { q.pts = q.pts.map(function (p) { return [-p[0]].concat(p.slice(1)); }); }); for (b = 0; b < mk.length; b += 4) { mk[b] = -mk[b]; if (mk[b + 3] > 0) mk[b + 3] = Math.PI - mk[b + 3]; } if (D) D.forEach(function (d) { d[0] = -d[0]; });
        di.forEach(function (q) { q[0] = -q[0]; if (q[3] > -50) q[2] = -q[2]; }); ch.forEach(function (q) { q[0] = -q[0]; q[2] = -q[2]; });
      }
      stage.frame(o, { dust: D, set: s, inf: i.floor === 'dirt' ? [mx, i.mid ? i.mid[2] : 0, (i.wide || 3) + 7.5] : null, men: men, things: th, team: rgb(look.tp), gold: rgb(look.ta), lines: ln, trails: tr, blobs: new Float32Array(bl.slice(0, 96)), dirt: new Float32Array([].concat.apply([], di)), chalk: new Float32Array([].concat.apply([], ch)), marks: new Float32Array(mk.slice(0, 32)), markC: new Float32Array(mc.slice(0, 32)) }); dirty = false;
    }
    self.draw = draw; self.time = function (v) { if (v == null) return t; t = Math.max(0, Math.min(C ? C.len : 0, v)); dirty = true; if (!playing) { draw(); self.on('time', t); } return t; };
    function hear(a, b) { var S = window.DrillSound, L = C.info.snd; if (S && L && b > a) L.forEach(function (q) { if (q[0] > a && q[0] <= b) S.play(q[1], q[2], q[3] * rate); }); }
    function tick(n) { raf = 0; if (dead) return; var d = Math.max(0, Math.min(.1, (n - last) / 1000)); last = n; if (playing && C) { var was = t; t += d * rate; if (t >= C.len) t = 0; hear(was, t); dirty = true; slowest = slowest * .95 + d * .05; if (slowest > .034 && (scale > 1 || lawn)) { if (lawn === 1) stage.lawn(lawn = .5); else if (scale > 1) scale = Math.max(1, scale - .25); else stage.lawn(lawn = 0); slowest = .02; } /* a slow phone: thinner grass first, then a softer picture, then no blades */ } if (dirty) draw(); if (playing) { self.on('time', t); go(); } }
    function go() { if (!raf) raf = requestAnimationFrame(tick); }
    self.play = function () { if (!C || playing) return; playing = true; last = performance.now(); go(); self.on('play'); }; self.pause = function () { if (playing) { playing = false; self.on('pause'); } }; self.playing = function () { return playing; };
    self.rate = function (r) { if (r) rate = r; return rate; }; self.turn = function (a, b, z) { yaw = a; up = b; near = z || 1; dirty = true; if (!playing) draw(); }; self.pose = function () { return [yaw, up, near]; };
    self.lefty = function (v) { if (v != null && v !== lefty) { lefty = !!v; gz = []; dirty = true; if (!playing && C) draw(); } return lefty; };
    self.scale = function (k) { scale = k; dirty = true; }; self.bones = function () { return floats(out, 4400).slice(); };
    self.end = function () { dead = true; playing = false; if (C) K.e.blood_free(C.p, C.size); if (out) K.e.blood_free(out, 4400 * 4); if (stage) stage.end(); cv.remove(); };
    var px = 0, py = 0, y0 = 0, u0 = 0, pid = null; cv.addEventListener('pointerdown', function (ev) { pid = ev.pointerId; px = ev.clientX; py = ev.clientY; y0 = yaw; u0 = up; cv.setPointerCapture(pid); }); cv.addEventListener('pointermove', function (ev) { if (ev.pointerId !== pid) return; self.turn(y0 - (ev.clientX - px) * .009, Math.max(-.3, Math.min(1, u0 + (ev.clientY - py) * .006))); self.on('turn'); }); ['pointerup', 'pointercancel'].forEach(function (n) { cv.addEventListener(n, function () { pid = null; }); });
  }
  /* a caption for a left-handed player: left and right change places, but "right after it bounces" stays */
  Player.words = function (s, lefty) { return lefty ? s.replace(/\b(left|right)\b(?! (?:through|into|where|in|at|on|next|back|after|to|over|down|from|around|by)\b)/gi, function (w) { var n = w.toLowerCase() === 'left' ? 'right' : 'left'; return w[0] === w[0].toUpperCase() ? n[0].toUpperCase() + n.slice(1) : n; }) : s; };
  window.ProClip = Player;
})();
