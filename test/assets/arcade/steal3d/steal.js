/* Steal or Stay, the 3D version: baserunning reps through the runner's own eyes. Signs, leads, the pitcher's
   moves, throws, tags and every pose come from Blood: source in the repo's blood/steal3d, built to steal.wasm.
   This file is the screen around it: buttons, words, coaching and the matches. derby3d/draw.js paints it.
   Plugs into fx.js through window.FX_EXTRA (load derby3d/draw.js, derby3d/derby.js and this file before fx.js). */
(function () {
  var HERE = (document.currentScript && document.currentScript.src || '').replace(/steal\.js.*$/, ''), B = window.BP3D, esc = B.esc;
  var TOUCH = ['', 'Cap', 'Nose', 'Ear', 'Chest', 'Belt', 'Arm', 'Leg', 'Clap'], BAG = ['', 'first', 'second', 'third', 'home'], REPS = 10, READS = 20, MATCH = 5;
  var store = function (v) { try { if (v) localStorage.setItem('bp-steal3d', JSON.stringify(v)); return JSON.parse(localStorage.getItem('bp-steal3d') || '{}'); } catch (e) { return v || {}; } };
  var N = 3700, HUD = 3628;
  /* the numbers Blood writes for the screen, in order */
  var K = {}; 'phase rep reps good base on x limit arm act plan lefty cStep cShuf cGo cBack cSlide why ok safe jump margin slide left touch si sn again lead dirt kick moved l0 l1 l2 l3 l4 l5 l6 l7 events t fx fy hx hy bx by shuf slid avg best plate quick jn v s0 s1 s2 s3 s4 s5 s6 snap style guess hand sure slick'.split(' ').forEach(function (k, i) { K[k] = i; });
  var STOLE = 1, CAUGHT = 2, PICKED = 3, BACKOK = 4, MISSED = 5, NOSIGN = 6, HELD = 7, TOOK = 8, OUTDIRT = 9, CAREFUL = 10, STAYED = 11, EARLY = 12, DREAM = 13, RIGHT = 14, WRONG = 15, SLOW = 16;

  var JUMP = 0, STEP = 1, LIFT = 2, SNAP = 3, SPIN = 4, INSIDE = 5, GOOD = 6; // how he throws over

  /* ---------- the Blood module, and the derby's ballpark and players with a 12U infield ---------- */
  var kit = null, loading = null;
  function field(k) { // the derby's park without its big-league bases, screen and bucket, plus bags 70 feet apart
    var P = k.mesh.park, I = k.mesh.parkIdx, ix = [], v = Array.prototype.slice.call(P), i, j;
    for (i = 0; i < I.length; i += 3) { var near = true; for (j = 0; j < 3; j++) { var q = I[i + j] * 9; if (!(Math.abs(P[q]) < 20 && P[q + 1] < 3 && P[q + 2] < -13.5 && P[q + 2] > -39.3)) near = false; } if (!near) ix.push(I[i], I[i + 1], I[i + 2]); }
    function box(x, z, w, d, h, turn) {
      var c = Math.cos(turn), s = Math.sin(turn); function pt(a, y, b) { return [x + a * c + b * s, y, z - a * s + b * c]; }
      [[[-w, 0, d], [w, 0, d], [w, h, d], [-w, h, d], [0, 1]], [[w, 0, -d], [-w, 0, -d], [-w, h, -d], [w, h, -d], [0, -1]], [[w, 0, d], [w, 0, -d], [w, h, -d], [w, h, d], [1, 0]], [[-w, 0, -d], [-w, 0, d], [-w, h, d], [-w, h, -d], [-1, 0]], [[-w, h, d], [w, h, d], [w, h, -d], [-w, h, -d], null]].forEach(function (f) {
        var at = v.length / 9, n = f[4] ? [f[4][0] * c + f[4][1] * s, 0, -f[4][0] * s + f[4][1] * c] : [0, 1, 0]; for (var a = 0; a < 4; a++) { v.push.apply(v, pt.apply(null, f[a])); v.push(n[0], n[1], n[2], 0, 0, 13); } ix.push(at, at + 1, at + 2, at, at + 2, at + 3);
      });
    }
    [[15, -15], [0, -30.17], [-15, -15]].forEach(function (b) { box(b[0], b[1], .19, .19, .075, Math.PI / 4); }); box(0, -15.24, .305, .076, .03, 0);
    var more = window.S3Park.build(v, ix, k.mesh);
    return { park: new Float32Array(v), parkIdx: new Uint32Array(ix), fans: more.fans, fanCount: more.fanCount };
  }
  function ground(src) { // same grass and dirt, 12U distances
    return [['vec2(0,-18.44)', 'vec2(0,-15.24)'], ['dm+edge,29.)', 'dm+edge,21.8)'], ['25.4+edge', '19.7+edge'], [/27\.4/g, '21.3'], [/3\.9\)/g, '3.3)'], [/,29\.\)/g, ',22.5)'], ['dm+edge,2.75', 'dm+edge,2.3'], ['1.-.35*smoothstep(1.,.0', '1.-.0*smoothstep(1.,.0']].reduce(function (s, r) { return s.replace(r[0], r[1]); }, src);
  }
  function load() {
    if (loading) return loading;
    var m = document.querySelector('meta[name="bp-build"]'), tag = '?b=' + (m ? m.content : '');
    function get(f) { return fetch(HERE + f + tag).then(function (r) { if (!r.ok) throw new Error(f + ' ' + r.status); return r.arrayBuffer(); }); }
    loading = Promise.all([B.load(), get('steal.wasm').then(function (b) { return WebAssembly.instantiate(b, {}); }), get('moves.bin')]).then(function (r) {
      var d = r[0], e = r[1].instance.exports, z = new Uint8Array(r[2]); if (e.__wasm_call_ctors) e.__wasm_call_ctors();
      function room(n) { var p = e.blood_alloc(n, 16) >>> 0; if (!p) throw new Error('memory'); new Uint8Array(e.memory.buffer, p, n).fill(0); return p; }
      var n = z.length, size = z[n - 4] | z[n - 3] << 8 | z[n - 2] << 16 | z[n - 1] << 24, zp = room(n), bin = room(size); new Uint8Array(e.memory.buffer, zp, n).set(z);
      if (e.s_unpack(zp, n, bin, size) >>> 0 !== size) throw new Error('poses'); e.blood_free(zp, n);
      var h = new Uint32Array(e.memory.buffer, bin, 8), F = h[1], la = h[2], lb = h[3], p = bin + 32, jp = room(300); new Float32Array(e.memory.buffer, jp, 75).set(new Float32Array(d.e.memory.buffer, d.a.joints[0], 75));
      var a = [jp, 75, p, F * 3]; p += F * 12; var bats = p; p += 56; a.push(p, F * 96, bats, 14); p += F * 192;
      var far = new Uint16Array(e.memory.buffer.slice(p, p + (la + lb) * 2)), T = d.mesh.tris, tris = new Uint16Array(T.length + far.length); tris.set(T); tris.set(far, T.length);
      kit = { e: e, a: a, game: room(8192), out: room(N * 4), mesh: Object.assign({}, d.mesh, field(d), { tris: tris }), farBat: [T.length, la], farGlove: [T.length + la, lb], none: new Float32Array(8) };
      return kit;
    });
    loading.catch(function () { loading = null; });
    return loading;
  }

  /* ---------- one visit ---------- */
  function visit(api, lv) {
    var tok = api.G.tok, el = document.createElement('div'), root = document.getElementById('game'), me = store(), P = api.P, RO = window.ROSTER;
    var Z = window.ZTC || {}, look = { tp: Z.tp || '#5C068C', ta: Z.ta || '#FFC93D', name: Z.name || 'Basepaths' }; if (Z.bd) { look.tp = '#5C068C'; look.ta = '#F2B632'; look.name = 'BigDawgz'; }
    look.own = B.own(Z); look.short = look.name.replace(/\s*\d+U$/i, '').slice(0, 14);
    var her = function () { try { return JSON.parse(localStorage.getItem('bp-derby3d') || '{}'); } catch (e) { return {}; } }(); // the same player as in the derby
    var nm = (P.data.n || 'Runner').split(/\s+/), last = (/^\d+$/.test(nm[nm.length - 1]) ? nm.join(' ') : nm[nm.length - 1]).slice(0, 12), no = her.no || P.data.num || 7, skin = her.skin == null ? 1 : her.skin;
    me.signs = me.signs || [1, 4, 6]; me.hand = me.hand || 0; if (me.base == null) me.base = 1; me.reps = me.reps || 0; me.by = me.by || {};
    root.className = 'fxapp'; el.className = 'd3 s3'; el.style.setProperty('--tm', look.tp); el.style.setProperty('--ac', look.ta);
    el.innerHTML = '<canvas class="d3c" aria-label="Steal or Stay. You are on base, looking at the pitcher."></canvas><div class="d3h"></div><div class="d3m"></div>'; el.style.setProperty('--on', B.ink(look.ta)); el.style.setProperty('--ot', B.ink(look.tp));
    document.body.appendChild(el); document.body.classList.add('d3on'); if (/Test copy/.test(document.body.textContent)) el.style.setProperty('--dn', '16px');
    var cv = el.querySelector('canvas'), hud = el.querySelector('.d3h'), menu = el.querySelector('.d3m'), draw = null, snd = B.Audio(api.S), raf = 0, gone = false, logo = null, H = null, seen = 0, playing = false, mode = null, lob = null, foe = null, clubId = '', ui = {};
    function hush() { if (document.hidden) snd.hush(); }
    document.addEventListener('visibilitychange', hush);
    function leave() { if (gone) return; gone = true; document.removeEventListener('visibilitychange', hush); window.removeEventListener('keydown', keys); window.removeEventListener('resize', size); cancelAnimationFrame(raf); if (lob) lob.close(); snd.stop(); if (draw) draw.end(); el.remove(); document.body.classList.remove('d3on'); window.__s3 = null; }
    function quit() { leave(); api.levels(); }
    function sorry(e) { if (window.console) console.error(e); menu.className = 'd3m'; menu.innerHTML = '<div class="d3box"><h2>The park won’t load</h2><p>This game needs a newer phone or browser, or a better connection.</p><p class="d3why">' + esc(String(e && e.message || e || '').slice(0, 80)) + '</p><button class="d3go" data-d="retry">Try again</button><a class="d3sub" href="game.html?g=steal">Play the old version</a></div>'; }
    function E() { return kit.e; }

    /* ---------- the picture ---------- */
    var mine = { team: B.rgb(look.tp), gold: B.rgb(look.ta) }, them = null, crew = [], feet = new Float32Array(36);
    var state = { team: mine.team, gold: mine.gold, crowd: 1, flash: 0, hit: 0, exposure: 1.12, flying: 0, fire: 0, men: [], feet: feet, feetN: 0, batAt: 3616, batOn: true, lean: 0, soft: .0042, softAt: 44, glow: 15 };
    var scale = 1, slowN = 0, prev = 0, frames = 0;
    function size() { prect = null; if (!draw) return; var d = Math.min(window.devicePixelRatio || 1, 2) * scale; draw.size(Math.max(2, Math.round(cv.clientWidth * d)), Math.max(2, Math.round(cv.clientHeight * d))); }
    /* the other team: the rival club's own players at their own positions, with their names on their backs */
    function field9(id) {
      if (clubId === id) return; clubId = id; var t = RO.team(id), L = RO.players.filter(function (p) { return p.team === id; }), k = { tp: t.tp, ta: t.ta, name: t.name, short: t.short }; them = { team: B.rgb(t.tp), gold: B.rgb(t.ta) };
      crew = []; ['P', 'C', '1B', '2B', 'SS', '3B', 'LF', 'CF', 'RF'].forEach(function (pos) { crew.push(L.filter(function (p) { return p.pos === pos && crew.indexOf(p) < 0; })[0] || null); });
      crew.forEach(function (p, i) { if (!p) crew[i] = L.filter(function (q) { return crew.indexOf(q) < 0; })[0] || L[i % L.length]; });
      for (var i = 0; i < 6; i++) draw.picture('man' + i, B.jersey(k, crew[i].num, crew[i].last)); draw.picture('them', RO.badge(id));
    }
    function battery() { E().s_battery(kit.game, (crew[0].arm + crew[1].arm) / 2, crew[1].fld); }
    function cast(o) {
      var men = [], n = 0;
      for (var i = 0; i < 12; i++) {
        var q = 3520 + i * 8; if (!o[q]) continue; var our = i > 8, near = o[q + 5] < 11 || !i || H[K.phase] === 1 && i === 10, far = o[q + 1] === 1 ? kit.farGlove : kit.farBat, p = our ? null : crew[i], sk = i === 10 ? 2 : i === 9 ? 1 : i === 11 ? skin : p.skin;
        men.push({ at: 64 + i * 288, flip: o[q + 2], near: near, lit: o[q + 5] < 45, jersey: i === 11 ? 'me' : our ? i === 10 ? 'coach' : 'bat' : 'man' + Math.min(i, 5), logo: our ? 'logo' : 'them', team: our ? mine.team : them.team, gold: our ? mine.gold : them.gold, skin: B.tint[sk], dark: sk > 2, bare: i === 10, gear: i === 1, mesh: o[q + 1] === 1 ? kit.mesh.pitcher : kit.mesh.batter, far: far });
        feet[n * 3] = o[q + 3]; feet[n * 3 + 1] = o[q + 4]; feet[n * 3 + 2] = 1; n++;
      }
      state.peek = peek(o); state.men = men; state.feetN = n; state.batOn = !!o[3520 + 9 * 8] && !!o[3520 + 9 * 8 + 6];
    }
    /* your lead, seen from the grass behind you: the bag on the left, you on the right, the way Back and Go are */
    var PX = 2.85, PW = 3.75, BAGS = [0, [15.08, -15.08], [0, -30.17], [-15.08, -15.08], [0, 0]], pfeet = new Float32Array(36), prect = null;
    function peek(o) {
      if (!playing || !ui.peek || !ui.peek._on) return null; if (!prect) { var a = cv.getBoundingClientRect(), b = ui.pic.getBoundingClientRect(), d = cv.width / Math.max(1, a.width); prect = [Math.round((b.left - a.left) * d), Math.round(cv.height - (b.bottom - a.top) * d), Math.round(b.width * d), Math.round(b.height * d)]; }
      var b0 = BAGS[H[K.base]], b1 = BAGS[H[K.base] + 1], l = Math.hypot(b1[0] - b0[0], b1[1] - b0[1]), dx = (b1[0] - b0[0]) / l, dz = (b1[1] - b0[1]) / l, bx = -dz, bz = dx, cx = peekAt();
      var at = [b0[0] + dx * cx, .8, b0[1] + dz * cx], e = [at[0] + bx * 12, 5.6, at[2] + bz * 12], f = [at[0] - e[0], at[1] - e[1], at[2] - e[2]], n = Math.hypot(f[0], f[1], f[2]); f = f.map(function (v) { return v / n; });
      var r = [dx, 0, dz], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], sx = n / PW, sy = sx * prect[2] / prect[3], N0 = 5, F0 = 90, A = -(F0 + N0) / (F0 - N0), B0 = -2 * F0 * N0 / (F0 - N0), m = new Float32Array(16);
      function dt(v) { return -(v[0] * e[0] + v[1] * e[1] + v[2] * e[2]); }
      for (var c = 0; c < 4; c++) { var z = c < 3 ? -f[c] : -dt(f); m[c * 4] = sx * (c < 3 ? r[c] : dt(r)); m[c * 4 + 1] = sy * (c < 3 ? u[c] : dt(u)); m[c * 4 + 2] = A * z + (c === 3 ? B0 : 0); m[c * 4 + 3] = -z; }
      var men = [], who = [11, [0, 2, 4, 5][H[K.base]]];
      who.forEach(function (i, j) { var q = 3520 + i * 8, our = i === 11, p = our ? null : crew[i], sk = our ? skin : p.skin; men.push({ at: 64 + i * 288, flip: o[q + 2], near: true, lit: false, jersey: our ? 'me' : 'man' + i, logo: our ? 'logo' : 'them', team: our ? mine.team : them.team, gold: our ? mine.gold : them.gold, skin: B.tint[sk], dark: sk > 2, bare: false, gear: false, mesh: our ? kit.mesh.batter : kit.mesh.pitcher, far: our ? kit.farBat : kit.farGlove }); pfeet[j * 3] = o[q + 3]; pfeet[j * 3 + 1] = o[q + 4]; pfeet[j * 3 + 2] = 1; });
      return { vp: m, eye: e, rect: prect, men: men, feet: pfeet, feetN: 2, flying: 0, team: mine.team, gold: mine.gold };
    }
    function peekAt() { return Math.max(PX, H[K.x] / 3.28084 - 2.95); } // slides along only when a shuffle would take you out of the picture
    function tick(now) {
      if (gone) return; if (!api.alive(tok)) return leave(); raf = requestAnimationFrame(tick); var dt = Math.max(0, Math.min((now - prev) / 1000 || .016, .1)); prev = now; advance(dt);
      if (document.visibilityState === 'visible' && !el.dataset.fixed) { frames++; if (dt > .026) slowN++; if (frames > 70) { if (slowN > 42 && scale > .5) { scale = Math.max(.5, scale * .8); state.lean = 1; state.crowd = Math.max(.5, state.crowd - .15); size(); } frames = slowN = 0; } }
    }
    function advance(dt) {
      var a = kit.a; E().s_frame(kit.game, dt, cv.clientWidth / Math.max(1, cv.clientHeight), a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7], kit.out, N);
      var o = new Float32Array(E().memory.buffer, kit.out, N); H = o.subarray(HUD, HUD + 72); state.flying = o[55] > 0 ? 1 : 0; state.flash *= Math.exp(-dt * 2.2); cast(o); words(); snd.crowd(playing ? .25 : .1); state.soft = H[K.phase] === 1 ? .0105 : .0042; draw.play(o, kit.none, state);
    }

    /* ---------- words and thumbs ---------- */
    var X = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>', BACK = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
    function buildHud(title) {
      hud.innerHTML = '<div class="d3top"><button class="d3x" data-d="stop" aria-label="Stop and go back">' + X + '</button><div class="d3bug"><span class="d3hr"><b>0</b><small>good</small></span><span class="d3who"><b></b><small>' + esc(title) + '</small></span></div><button class="d3x" data-d="mute" aria-label="Sound"></button></div><div class="d3foe" aria-live="polite"></div>' +
        '<div class="s3sign"><p class="s3book"></p><b class="s3touch" aria-live="polite"></b></div><i class="s3foot s3fore"></i><i class="s3foot s3rear"></i><div class="d3call" role="status" aria-live="assertive"></div><p class="s3tip"></p>' +
        '<div class="s3peek"><div class="pic"></div><p><b></b> ft<small>lead</small></p><div class="s3rule"><i class="z"></i><i class="m"></i>' + [0, 5, 10, 15, 20, 25].map(function (f) { return '<span data-f="' + f + '">' + (f || 'Bag') + '</span>'; }).join('') + '</div></div>' +
        '<div class="s3pad"><button type="button" class="s3b back" data-k="back">Back</button><div class="s3mid"><button type="button" class="s3b out" data-k="out">Step out</button><button type="button" class="s3b in" data-k="in">Step in</button><button type="button" class="s3b shuf" data-k="shuffle">Shuffle</button></div><button type="button" class="s3b go" data-k="go">Go</button><button type="button" class="s3b slide" data-k="slide">Slide</button></div>' +
        '<div class="s3two"><button type="button" class="d3b2" data-d="again">See it again</button><button type="button" class="d3go" data-d="ready">Take your lead</button></div><div class="s3card"></div>';
      function q(s) { return hud.querySelector(s); }
      ui = { good: q('.d3hr b'), rep: q('.d3who b'), foe: q('.d3foe'), sign: q('.s3sign'), book: q('.s3book'), touch: q('.s3touch'), foot: q(".s3fore"), post: q(".s3rear"), sub: q('.d3who small'), call: q('.d3call'), tip: q('.s3tip'), peek: q('.s3peek'), pic: q('.s3peek .pic'), zone: q('.s3rule .z'), mark: q('.s3rule .m'), feet: q('.s3peek b'), ticks: hud.querySelectorAll('.s3rule span'), pad: q('.s3pad'), back: q('.back'), out: q('.out'), inn: q('.in'), shuf: q('.shuf'), go: q('.go'), slide: q('.slide'), two: q('.s3two'), again: q('[data-d=again]'), card: q('.s3card') };
      prect = null; ui.book.innerHTML = book(); ui.pad.addEventListener('pointerdown', function (ev) { var b = ev.target.closest('[data-k]'); if (!b) return; ev.preventDefault(); press(b.dataset.k, ev); }); mute();
      // a click with no finger behind it is a keyboard or a screen reader
      ui.pad.addEventListener('click', function (ev) { var b = ev.target.closest('[data-k]'); if (b && !ev.detail) press(b.dataset.k); });
    }
    function mute() { var b = hud.querySelector('[data-d=mute]'); if (b) b.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>' + (api.S.muted ? '<path d="M17 9l5 6M22 9l-5 6"/>' : '<path d="M17 8.5a5 5 0 0 1 0 7M19.6 6a8.5 8.5 0 0 1 0 12"/>') + '</svg>'; }
    function book() { return '<span><b>' + TOUCH[me.signs[0]] + '</b>, then <b>' + TOUCH[me.signs[1]] + '</b> means steal</span>' + (lv > 1 ? '<span><b>' + TOUCH[me.signs[2]] + '</b> wipes it off</span>' : ''); }
    /* phones show each frame a little late, so a thumb is judged by the picture it was answering */
    function press(k, ev) {
      if (!playing || !H) return; api.S.ctx(); var ago = ev && ev.timeStamp > 0 && !el.dataset.fixed ? Math.max(0, Math.min(.12, (prev - ev.timeStamp) / 1000 + (ev.pointerType === 'touch' ? .035 : .018))) : 0, e = E(), g = kit.game;
      if (k === 'back') e.s_back(g, ago); if (k === 'go') e.s_go(g, ago); if (k === 'slide') e.s_slide(g); if (k === 'out') e.s_lead(g, 1); if (k === 'in') e.s_lead(g, 0); if (k === 'shuffle') e.s_shuffle(g);
      if (navigator.vibrate && (k === 'go' || k === 'back')) try { navigator.vibrate(15); } catch (x) {}
    }
    function keys(ev) {
      if (!playing || !H || ev.target.closest && ev.target.closest('button,input') && (ev.key === ' ' || ev.key === 'Enter')) return; var k = { ArrowLeft: 'back', ArrowRight: 'go', ArrowUp: 'out', ArrowDown: 'in' }[ev.key]; if (ev.repeat) return;
      if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); if (H[K.phase] === 5) return nextRep(); if (H[K.phase] === 1) return E().s_ready(kit.game); k = H[K.cSlide] ? 'slide' : 'shuffle'; } if (k) { ev.preventDefault(); press(k); }
    }
    window.addEventListener('keydown', keys); window.addEventListener('resize', size);
    function show(b, on) { if (b._on !== on) { b._on = on; b.classList.toggle('on', on); } }
    function set(b, h) { if (b._h !== h) { b._h = h; b.innerHTML = h; } }
    function call(t, cls) { ui.call.className = 'd3call sm'; void ui.call.offsetWidth; ui.call.style.setProperty('--n', Math.max(7, t.length)); ui.call.innerHTML = '<b>' + t + '</b>'; ui.call.className = 'd3call sm on ' + (cls || ''); }

    function words() {
      var n = H[K.events]; if (n - seen > 8) seen = n - 8; if (playing) for (; seen < n; seen++) event(H[K.l0 + seen % 8]); else seen = n;
      if (!playing) return; var ph = H[K.phase], quick = H[K.quick], b = H[K.base], w = cv.clientWidth, h = cv.clientHeight, act = H[K.act], sign = ph === 1, run = act === 1 || act === 3;
      set(ui.good, String(H[K.good])); set(ui.rep, Math.min(H[K.rep] + 1, H[K.reps]) + ' of ' + H[K.reps] + ', on ' + BAG[b]);
      show(ui.sign, sign); show(ui.two, sign); ui.again.style.visibility = H[K.sn] && H[K.again] < 2 && lv < 3 ? '' : 'hidden'; ui.book.style.display = H[K.sn] ? '' : 'none';
      set(ui.touch, sign ? !H[K.sn] ? 'Ball gets away, you go' : lv === 0 && H[K.touch] ? TOUCH[H[K.touch]] : '' : '');
      show(ui.pad, ph >= 2 && ph <= 4); ui.pad.classList.toggle('quick', !!quick);
      show(ui.back, !!H[K.cBack]); show(ui.go, !!H[K.cGo] && !run); show(ui.slide, run && !quick && lv > 0 && !H[K.slid]); ui.slide.classList.toggle('now', !!H[K.cSlide] && H[K.left] < 11 && H[K.left] > 6.5 && lv < 3); ui.slide.disabled = !H[K.cSlide];
      show(ui.out, !!H[K.cStep]); show(ui.inn, !!H[K.cStep]); show(ui.shuf, !!H[K.cShuf]);
      show(ui.peek, !quick && ph >= 2 && ph <= 4 && act === 0); var ft = H[K.x], mid = peekAt(), help = lv < 2;
      function px(f) { return ((f / 3.28084 - mid) / PW * .5 + .5) * 100; }
      if (ui.peek._on) { set(ui.feet, String(Math.round(ft))); ui.mark.style.left = px(ft) + '%'; ui.zone.style.left = px(0) + '%'; ui.zone.style.width = (help ? px(H[K.limit]) - px(0) : px(ft) - px(0)) + '%'; ui.peek.classList.toggle('far', help && ph === 2 && ft > H[K.limit] + .4); ui.peek.classList.toggle('blind', !help); ui.zone.parentNode.style.setProperty('--lim', px(H[K.limit]) + '%'); for (var i = 0; i < ui.ticks.length; i++) ui.ticks[i].style.left = px(i * 5) + '%'; }
      // Easy: a ring on each foot, gold for the front one and white for the back; the one that gave him away lights up
      var ring = lv === 0 && (ph === 2 && H[K.arm] === 1 || ph === 3) && act === 0 && H[K.fx] > 0; show(ui.foot, ring); show(ui.post, ring);
      if (ring) { ui.foot.style.transform = 'translate(' + H[K.fx] * w + 'px,' + H[K.fy] * h + 'px)'; ui.post.style.transform = 'translate(' + H[K.hx] * w + 'px,' + H[K.hy] * h + 'px)'; var back = H[K.arm] === 3 && backFirst(); ui.foot.classList.toggle('hot', ph === 3 && !back); ui.post.classList.toggle('hot', ph === 3 && back); }
      set(ui.sub, esc(mode.title) + (sign ? '' : H[K.lefty] ? ', lefty' : ', righty'));
      set(ui.tip, tip(ph, b, quick, act));
    }
    function facing() { var b = H[K.base]; return b === 1 && !!H[K.lefty] || b === 3 && !H[K.lefty]; }
    function backFirst() { var k = H[K.style]; return k === JUMP || k === STEP || k === SNAP || k === SPIN; }
    function watchFor() { // what to look for before he moves
      var b = H[K.base]; if (b === 2) return 'Knee up and straight home: <b>Go</b>. Any turn to second: <b>Back</b>.';
      return facing() ? 'Front foot goes past the back of the rubber: <b>home</b>. If it doesn’t: <b>pickoff</b>.' : 'Front heel first: <b>home</b>. Back foot first: <b>pickoff</b>.';
    }
    function tip(ph, b, quick, act) {
      if (me.reps > 14 || lv > 1) return ''; if (quick) return ph === 2 && H[K.rep] < 4 ? b === 3 ? 'Pickoff or ball caught: <b>Back</b>. Ball gets away: <b>Go</b>.' : watchFor() : '';
      if (ph === 1) return b === 3 ? '' : 'The touch right after <b>' + TOUCH[me.signs[0]] + '</b> is the sign.'; if (act) return '';
      if (ph === 2 && H[K.x] < 5) return 'Step out to your lead.'; if (ph === 2 && H[K.arm] === 1) return watchFor();
      if (ph === 4 && !H[K.on]) return H[K.plate] > 0 ? 'Caught: <b>Back</b>. Got away: <b>Go</b>.' : 'Eyes on the plate.'; return '';
    }
    function event(k) {
      if (k === 16) { ui.card.className = 's3card'; ui.card.innerHTML = ''; ui.call.className = 'd3call'; }
      if (k === 4) snd.throwIt(); if (k === 5) snd.pop(); if (k === 6) snd.step(1.2); if (k === 11) snd.step(.7); if (k === 15) snd.step(1); if (k === 12 || k === 13) snd.slide();
      if (k === 7) { call('Safe', 'pp'); snd.roar(.8); state.flash = .6; } if (k === 8) { call('Out', 'bad'); snd.groan(); }
      if (k === 9 || k === 10) { var ok = k === 9, w = H[K.why]; if (H[K.quick]) { call(ok ? w === RIGHT && H[K.guess] ? 'Good guess' : w === RIGHT && H[K.jump] ? sec(H[K.jump]) : 'Good read' : w === SLOW ? 'Too late' : w === EARLY ? 'Too soon' : H[K.arm] === 3 ? 'Pickoff' : 'Going home', ok ? 'pp' : 'bad'); if (ok) snd.step(1); else snd.groan(); } else if (w === HELD || w === STAYED) call('Good read', 'pp'); else if (w === MISSED) { call('Missed sign', 'bad'); snd.groan(); } else if (w === CAREFUL || w === DREAM) { call(w === DREAM ? 'Get back' : 'You could go', 'bad'); snd.groan(); } count(ok); if (mode && mode.each) mode.each(ok); if (!H[K.quick]) debrief(); }
      if (k === 14) { var m = mode; mode = null; playing = false; setTimeout(function () { if (!gone && m) m.done(H[K.good], H[K.jn] ? H[K.avg] : 0); }, 60); }
    }
    function sec(ms) { return (ms / 1000).toFixed(2) + ' s'; }
    function count(ok) { me.reps++; var b = me.by[H[K.base]] = me.by[H[K.base]] || [0, 0]; b[1]++; if (ok) b[0]++; if (ok && H[K.jump] > 0 && [STOLE, BACKOK, RIGHT].indexOf(H[K.why]) >= 0) { me.js = (me.js || 0) + H[K.jump]; me.jn = (me.jn || 0) + 1; me.best = me.best ? Math.min(me.best, H[K.jump]) : H[K.jump]; } store(me); }

    /* ---------- what a good first-base coach would tell you ---------- */
    function tell() { // what the pitcher showed
      var b = H[K.base], k = H[K.style];
      if (H[K.arm] === 3) return k === JUMP ? 'Back foot first. Both feet hopped and turned, and that’s never a pitch.' : k === STEP ? 'His back foot stepped off behind the rubber. That’s never a pitch.' : k === SNAP ? 'His back foot hopped off the rubber and he flipped it sidearm.' : k === GOOD ? 'Good move. His foot hung over the rubber but never went past the back, so he could still throw to first.' : k === LIFT ? 'His knee came up, but his front foot stayed in front of the rubber and stepped at you.' : k === SPIN ? 'His back foot popped up and he spun all the way to second.' : 'Inside move. His knee came up like a pitch, then he kept turning to second.';
      if (H[K.plan] === 1) return 'Slide step. His front foot went low and straight home, and his back foot stayed down.';
      return b === 2 ? 'His knee came up and he never turned. Back foot down, front foot home.' : facing() ? H[K.slick] ? 'Good move, but then his foot went past the back of the rubber. Now he has to go home or it’s a balk.' : 'His front foot swung back past the rubber. Once it does that, he has to go home or it’s a balk.' : 'His front heel came up first and his back foot stayed down. That’s home.';
    }
    function advice() {
      var w = H[K.why], b = H[K.base], j = H[K.jump], m = H[K.margin], ld = H[K.lead], lim = H[K.limit], sl = H[K.slide], pick = H[K.arm] === 3;
      if (w === MISSED) return 'The steal was on. Find the indicator, then read only the next touch.';
      if (w === NOSIGN) return b === 3 ? 'Wait for the ball. From third you only go when it gets past the catcher.' : 'There was no steal sign. Shuffle, watch the ball, and wait for one that gets away.';
      if (w === EARLY) return 'He still had the ball. Hold your lead until his front foot goes home.';
      if (w === PICKED) return ld > lim + .5 ? 'That lead was longer than you can dive. Try about ' + Math.floor(lim) + ' feet.' : j > 520 ? tell() + ' Get back on the first twitch.' : j ? 'Good read, just late. Dive to the back corner of the bag.' : tell() + ' You never moved.';
      if (w === WRONG) return tell();
      if (w === BACKOK) return tell() + (ld < lim - 4 ? ' You can take a bigger lead than ' + Math.round(ld) + ' feet.' : '');
      if (w === CAREFUL) return 'That ball got ' + Math.round(H[K.kick]) + ' feet away. When you see it going down, be ready to run.';
      if (w === DREAM) return 'The catcher had it. Once he catches it, get right back so he can’t throw behind you.';
      if (w === HELD) return (H[K.shuf] ? 'Good shuffle, eyes on the plate, right back.' : 'Right back. Next time shuffle toward ' + BAG[b + 1] + ' as he throws, so a wild pitch is yours.');
      if (w === STAYED) return 'It hit the dirt but stayed close. The catcher would have had you.';
      if (w === TOOK) return 'You saw it get away and went. That’s a free base.';
      if (w === OUTDIRT) return H[K.kick] < 8 ? 'It never got far enough away. Make sure it’s past the catcher.' : H[K.shuf] ? 'Right idea, slow start. Break as soon as it bounces past him.' : 'Right idea. A shuffle on the pitch gets you 7 feet closer.';
      if (H[K.slid] && sl < 6.3) return 'Slide a little sooner, about 8 feet out.' + (w === STOLE ? ' You had room to spare.' : ''); if (sl > 11.5) return 'You slid too soon and lost speed. Go down about 8 feet out.';
      if (w === CAUGHT) return j > 450 ? tell() + ' Go the moment you see it.' : ld < lim - 3 ? 'Good jump. A lead of ' + Math.floor(lim) + ' feet would have beaten that throw.' : 'Good jump and good lead. That was a great throw.';
      if (H[K.guess] && w === STOLE) return pick ? 'He threw over and you beat the relay. Next time wait for his foot, because a quick first baseman gets you.' : 'You went on his first move and guessed right. Wait for his foot and you’ll know.';
      return j < 330 ? 'Great jump. ' + tell() : tell() + ' Going sooner makes it easy.';
    }
    function row(t, v, ok) { return '<div class="' + (ok === true ? 'y' : ok === false ? 'n' : '') + '"><dt>' + t + '</dt><dd>' + v + '</dd></div>'; }
    function debrief() {
      var w = H[K.why], b = H[K.base], L = [], n = H[K.sn], s = '', ld = H[K.lead], lim = H[K.limit], j = H[K.jump], pick = H[K.arm] === 3;
      if (n) { for (var i = 0, key = -1; i < n; i++) { var t = H[K.s0 + i], hot = t === me.signs[0] || i > 0 && H[K.s0 + i - 1] === me.signs[0] || t === me.signs[2]; s += (i ? ' ' : '') + (hot ? '<b>' + TOUCH[t] + '</b>' : '<span>' + TOUCH[t] + '</span>'); } }
      if (n) L.push(row('Sign', H[K.on] ? 'Steal' : 'No steal', w === MISSED || w === NOSIGN ? false : true));
      L.push(row('Lead', Math.round(ld) + ' ft', ld > lim + .5 || ld < 5 ? false : true));
      if (H[K.guess] && H[K.on]) L.push(row('Jump', 'First move')); else if (j && w !== EARLY && (H[K.on] || pick)) L.push(row(pick ? 'Got back in' : 'Jump', sec(j), j < 480)); if (!pick && !H[K.on] && w !== EARLY) L.push(row('Shuffle', H[K.shuf] ? 'Yes' : 'No', !!H[K.shuf]));
      if (H[K.slid] === 1 && lv) L.push(row('Slide', Math.round(H[K.slide]) + ' ft out', H[K.slide] > 6.2 && H[K.slide] < 11.6));
      if ([STOLE, CAUGHT, PICKED, BACKOK, TOOK, OUTDIRT].indexOf(w) >= 0) { var m = Math.abs(H[K.margin]); L.push(row(H[K.safe] ? 'Beat the tag by' : 'Out by', m > 1.2 ? 'A mile' : sec(m * 1000))); }
      ui.card.innerHTML = '<dl>' + L.join('') + '</dl><p>' + advice() + '</p>' + (n && (w === MISSED || w === NOSIGN) ? '<p class="s3seq">' + s + '</p>' : '') + '<button type="button" class="d3go" data-d="nextrep">' + (H[K.rep] + 1 >= H[K.reps] ? 'See how you did' : 'Next rep') + '</button>';
      var c = ui.card; setTimeout(function () { if (!gone && playing && c.innerHTML && H[K.phase] === 5) c.className = 's3card on'; }, el.dataset.fixed ? 0 : 650);
    }
    function nextRep() { ui.card.className = 's3card'; E().s_next(kit.game); }

    /* ---------- sessions ---------- */
    function club(id) { field9(id); battery(); }
    function begin(o) { // { base, n, quick, seed, title, each, done }
      mode = o; menu.className = 'd3m off'; buildHud(o.title); E().s_book(kit.game, me.signs[0], me.signs[1], me.signs[2]); battery(); E().s_hand(kit.game, o.hand || 0); seen = H ? H[K.events] : 0; playing = true; E().s_start(kit.game, lv, o.base, o.n, o.quick ? 1 : 0, o.seed || 1 + Math.floor(Math.random() * 50000));
    }
    function sheet(html) { playing = false; mode = null; hud.innerHTML = ''; E().s_menu(kit.game); menu.className = 'd3m low'; menu.innerHTML = '<div class="d3box">' + html + '</div>'; }
    function paid(raw, xp) { var g = api.tally(raw, xp); me.played = 1; store(me); return g; }
    function grade(k) { return k >= .9 ? 'Green light' : k >= .7 ? 'Good baserunning' : k >= .5 ? 'Getting there' : 'Keep reading'; }
    function practice(quick) {
      var n = quick ? READS : REPS; club(Math.random() < .5 ? 'rac' : 'gee');
      begin({ base: me.base, hand: me.hand, n: n, quick: quick, title: quick ? 'Quick reads' : 'Full reps', done: function (good, avg) {
        var g = paid(quick ? Math.round(good / 2) : good, quick ? 5 + good : 10 + good * 3); snd.organ(good / n >= .6);
        sheet('<p class="d3k">' + (quick ? 'Quick reads' : 'Full reps') + '</p><h2>' + grade(good / n) + '</h2><div class="d3vs"><span class="w"><small>' + (quick ? 'Right reads' : 'Good reps') + '</small><b>' + good + '</b><small>of ' + n + '</small></span><span><small>Average jump</small><b>' + (avg ? (avg / 1000).toFixed(2) : '–') + '</b><small>seconds</small></span></div>' + '<p class="rva">+' + g.xp + ' XP. ' + lifetime() + (g.up ? ' Level up: ' + esc(g.up) + '!' : '') + '</p><button class="d3go" data-d="' + (quick ? 'reads' : 'reps') + '">Go again</button><div class="d3two"><button data-d="' + (quick ? 'reps' : 'reads') + '">' + (quick ? 'Full reps' : 'Quick reads') + '</button><button data-d="home">Done</button></div>');
      } });
    }
    function lifetime() { return me.reps ? me.reps.toLocaleString() + (me.reps === 1 ? ' rep' : ' reps') + ' so far' + (me.jn ? ', ' + sec(me.js / me.jn) + ' average jump' : '') + '.' : ''; }

    /* ---------- a quick match: five reps each ---------- */
    function record(p) { var c = RO.rec('steal3', p.id); return c.w + c.l ? 'You’re ' + c.w + '-' + c.l + ' against ' + p.first : 'First time facing ' + p.first; }
    function bars(p) { return '<dl class="rvb">' + RO.stats.map(function (t) { return '<div><dt>' + t[1] + '</dt><dd><i style="width:' + p[t[0]] + '%"></i></dd><b>' + p[t[0]] + '</b></div>'; }).join('') + '</dl>'; }
    function meet(p) {
      foe = p; var t = RO.team(p.team); club(p.team); sheet('<div class="rvm s3rv" style="--rp:' + t.tp + ';--ra:' + t.ta + '"><div>' + RO.face(p.id) + '</div><div class="rvi"><p class="d3k">' + esc(t.name) + '</p><h2>' + esc(p.n) + '</h2>' + bars(p) + '</div></div><blockquote>“' + esc(p.say.hi) + '”</blockquote><p class="rva">Five reps each, on every base. ' + esc(crew[0].first) + ' pitches and ' + esc(crew[1].first) + ' catches. ' + esc(record(p)) + '.</p><button class="d3go" data-d="match">Race ' + esc(p.first) + '</button><div class="d3two s3three"><button data-d="quick">Someone else</button><button data-d="league">All 18</button><button data-d="home">Back</button></div>');
    }
    function dots(a) { var h = ''; for (var i = 0; i < MATCH; i++) h += '<i class="' + (i < a.length ? a[i] ? 'y' : 'n' : '') + '"></i>'; return h; }
    function sum(a) { return a.filter(Boolean).length; }
    function playMatch() {
      var p = foe, sd = 1 + Math.floor(Math.random() * 50000), all = [], his = [], avg2 = 640 - p.spd * 3; for (var i = 0; i < MATCH; i++) all.push(!!E().s_rival(sd + i * 613, lv, p.spd));
      function strip(t) { ui.foe.className = 'd3foe on'; ui.foe.innerHTML = RO.face(p.id) + '<b>' + esc(p.first) + '</b><strong>' + sum(his) + '</strong><span class="rvd">' + dots(his) + '</span>' + (t ? '<small>' + t + '</small>' : ''); }
      begin({ base: 0, n: MATCH, seed: sd, title: 'Against ' + p.first, each: function () { his.push(all[his.length]); strip(his[his.length - 1] ? 'Good rep' : 'Out'); }, done: function (good, avg) {
        var h2 = sum(all), tie = good === h2, won = good > h2 || tie && avg > 0 && avg <= avg2, g = paid(good * 2, 10 + good * 3 + (won ? 10 : 0)); RO.result('steal3', p.id, won, good); snd.organ(won); if (won) snd.roar(.9);
        sheet('<p class="d3k">' + (won ? 'Winner' : esc(p.first) + ' wins') + '</p><h2>' + (won ? tie ? 'By a quicker jump' : 'You beat ' + esc(p.first) : tie ? 'Lost on the jump' : 'Next time') + '</h2><div class="d3vs"><span class="' + (won ? 'w' : '') + '"><small>' + esc(last) + '</small><b>' + good + '</b><small>' + (avg ? sec(avg) + ' jump' : 'No jumps') + '</small></span><span class="' + (won ? '' : 'w') + '">' + RO.face(p.id) + '<small>' + esc(p.first) + '</small><b>' + h2 + '</b><small>' + sec(avg2) + ' jump</small></span></div><blockquote>“' + esc(won ? p.say.lose : p.say.win) + '”</blockquote><p class="rva">+' + g.xp + ' XP. ' + esc(record(p)) + '. You’ve beaten ' + beaten() + ' of 18.' + (g.up ? ' Level up: ' + esc(g.up) + '!' : '') + '</p><button class="d3go" data-d="quick">Next rival</button><div class="d3two"><button data-d="match">Rematch</button><button data-d="home">Done</button></div>');
      } }); strip(esc(p.say.hi));
    }
    function beaten() { return RO.players.filter(function (x) { return RO.rec('steal3', x.id).w; }).length; }
    function league() {
      sheet('<header class="lbh"><button type="button" class="lbx" data-d="home" aria-label="Back">' + BACK + '</button><div><h2>The rivals</h2><p>Beat all 18.</p></div></header>' + RO.teams.map(function (t) { return '<h3 class="rvt" style="--rp:' + t.tp + ';--ra:' + t.ta + '"><span data-badge="' + t.id + '"></span>' + esc(t.name) + '</h3><div class="rvg" style="--rp:' + t.tp + ';--ra:' + t.ta + '">' + RO.players.filter(function (p) { return p.team === t.id; }).map(function (p) { var c = RO.rec('steal3', p.id); return '<button type="button" data-d="face:' + p.id + '" class="' + (c.w ? 'won' : '') + '">' + RO.face(p.id) + '<span><b>' + esc(p.n) + '</b><small>Speed ' + p.spd + '</small></span><em>' + (c.w + c.l ? c.w + '-' + c.l : 'New') + '</em></button>'; }).join('') + '</div>'; }).join(''));
      menu.querySelectorAll('[data-badge]').forEach(function (s) { s.appendChild(RO.badge(s.dataset.badge)); });
    }
    /* ---------- the team lobby ---------- */
    function lobby() {
      var lv0 = lv; sheet('');
      lob = window.Lobby.open({ game: 'steal3', host: el, P: P, lv: lv, unit: 'good reps', words: { turns: 'reps', Turns: 'Reps', tie: 'Ties go to the quicker average jump.', same: 'Everyone gets the same pitcher', busy: 'Scores update after every rep' }, tap: function () { api.S.ctx(); }, snd: function (w) { snd.organ(w); if (w) snd.roar(.9); },
        box: function () { return menu.querySelector('.d3box'); }, show: function (h) { if (playing || menu.classList.contains('off') || !menu.querySelector('.d3box')) sheet(h); else menu.querySelector('.d3box').innerHTML = h; }, back: function () { lob.close(); lob = null; lv = api.G.lv = lv0; setup(); },
        board: function (r) { if (!playing || !ui.foe) return; ui.foe.className = 'd3foe on many'; ui.foe.innerHTML = r.seats.slice(0, 4).map(function (s) { return '<span class="' + (s.me ? 'me' : '') + '">' + esc(s.me ? 'You' : s.n.split(' ')[0]) + ' <b>' + s.score + '</b></span>'; }).join(''); },
        play: function (r, from, report) {
          lv = api.G.lv = r.lv; var had = from ? from.used : 0, sc = from ? from.score : 0, t0 = from ? from.tie : 0, used = 0, n = r.turns - had; club(r.seed % 2 ? 'rac' : 'gee'); report(sc, t0, had, false);
          function tie() { return Math.max(t0, H[K.jn] ? Math.max(0, Math.min(560, Math.round(560 - H[K.avg] / 2))) : 0); }
          begin({ base: 0, n: n, seed: r.seed + had * 389, title: r.kind === 'week' ? 'Team Cup' : 'Team game', each: function () { used++; if (used < n) report(sc + H[K.good], tie(), had + used, false); }, done: function (good) { playing = false; paid(good * 10 / Math.max(5, n) | 0, 10 + good * 2); report(sc + good, tie(), r.turns, true); } });
        } });
    }

    /* ---------- the front page and the team's signs ---------- */
    function seg(k, opts, on) { return '<div class="d3seg s3seg">' + opts.map(function (x) { return '<button type="button" data-d="' + k + ':' + x[0] + '" aria-pressed="' + (x[0] === on) + '">' + x[1] + '</button>'; }).join('') + '</div>'; }
    function setup() {
      playing = false; mode = null; E().s_menu(kit.game); hud.innerHTML = ''; menu.className = 'd3m start';
      function way(d, name, sub) { return '<button data-d="' + d + '"><b>' + name + '</b><small>' + sub + '</small></button>'; }
      menu.innerHTML = '<button class="d3x d3back" data-d="quit" aria-label="Back to levels">' + BACK + '</button><div class="d3box d3home"><h1>Steal or Stay</h1><div class="s3set"><p class="s3q">Base</p>' + seg('base', [[1, 'First'], [2, 'Second'], [3, 'Third'], [0, 'Mix']], me.base) + '<p class="s3q">Pitcher</p>' + seg('hand', [[1, 'Righty'], [2, 'Lefty'], [0, 'Mix']], me.hand) + '</div><button class="d3go" data-d="reps">Full reps<small>10 trips, start to finish</small></button><nav class="s3ways">' + way('reads', 'Quick reads', '20 pitcher moves') + way('quick', 'Race a rival', beaten() + ' of 18 beaten') + way('lobby', 'Team Lobby', 'Play for prizes') + way('signs', 'Steal sign', TOUCH[me.signs[0]] + ', then ' + TOUCH[me.signs[1]]) + '</nav>' + (me.reps ? '<p class="s3life">' + lifetime() + '</p>' : '') + '</div>';
    }
    function signs() {
      function pickRow(i, t, sub) { return '<div class="s3pick"><p><b>' + t + '</b> ' + sub + '</p><div>' + TOUCH.slice(1).map(function (n, k) { return '<button type="button" data-d="sign' + i + ':' + (k + 1) + '" aria-pressed="' + (me.signs[i] === k + 1) + '"' + (me.signs.indexOf(k + 1) >= 0 && me.signs[i] !== k + 1 ? ' disabled' : '') + '>' + n + '</button>'; }).join('') + '</div></div>'; }
      sheet('<header class="lbh"><button type="button" class="lbx" data-d="home" aria-label="Back">' + BACK + '</button><div><h2>Your signs</h2><p>Match them to your team’s real ones.</p></div></header>' + pickRow(0, 'Indicator', 'The next touch counts') + pickRow(1, 'Steal', 'Right after the indicator') + pickRow(2, 'Wipe-off', 'Cancels it, on Hard and Expert') + '<button class="d3go" data-d="home">Done</button>');
    }
    el.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-d]'); if (!b || !draw && b.dataset.d !== 'quit' && b.dataset.d !== 'retry') return; var d = b.dataset.d.split(':'), v = +d[1]; api.S.ctx();
      var does = { quit: quit, retry: go, stop: function () { if (lob) { lob.close(); lob = null; } setup(); }, mute: function () { api.S.setMuted(!api.S.muted); mute(); }, again: function () { E().s_again(kit.game); }, ready: function () { E().s_ready(kit.game); }, nextrep: nextRep,
        reps: function () { practice(false); }, reads: function () { practice(true); }, quick: function () { meet(RO.random({ not: foe && foe.id, by: 'spd' })); }, face: function () { meet(RO.get(d[1])); }, match: playMatch, league: league, lobby: lobby, home: setup, signs: signs, base: function () { me.base = v; store(me); setup(); }, hand: function () { me.hand = v; store(me); setup(); },
        sign0: function () { me.signs[0] = v; store(me); signs(); }, sign1: function () { me.signs[1] = v; store(me); signs(); }, sign2: function () { me.signs[2] = v; store(me); signs(); } }[d[0]]; if (does) does();
    });
    cv.addEventListener('webglcontextlost', function (ev) { ev.preventDefault(); if (gone) return; cancelAnimationFrame(raf); playing = false; draw = null; sorry('lost'); });

    function go() {
      var src = !Z.logo || Z.logo === 'TEAMLOGO' ? api.IMG + 'team-logo.png' : Z.logo, loaded = B.loader(menu, look, src);
      var fonts = document.fonts ? Promise.race([Promise.all(['800 40px "Barlow Condensed"', 'italic 800 40px "Barlow Condensed"', '700 40px "Barlow Condensed"', '40px Lobster'].map(function (f) { return document.fonts.load(f); })).catch(function () {}), new Promise(function (r) { setTimeout(r, 2500); })]) : 0;
      var mb = document.querySelector('meta[name="bp-build"]'), art = ['skin1', 'skin2', 'cloth', 'bits', 'grass', 'fans'];
      Promise.all([load(), B.picture(src), fonts].concat(art.map(function (n) { return B.picture(B.here + n + '.webp?b=' + (mb ? mb.content : '')); }))).then(function (r) {
        if (gone || !api.alive(tok)) return leave(); if (draw) return; logo = r[1]; var pic = {}; art.forEach(function (n, i) { if (!r[3 + i]) throw new Error(n); pic[n] = r[3 + i]; });
        var lc = B.canvas(256, 256); if (logo) { var k = 246 / Math.max(logo.width, logo.height); lc.getContext('2d').drawImage(logo, 128 - logo.width * k / 2, 128 - logo.height * k / 2, logo.width * k, logo.height * k); }
        var pics = { logo: lc, them: lc, me: B.jersey(look, no, last), coach: B.jersey(look, 42, 'Coach'), bat: B.jersey(look, 12, 'Slugger'), fans: B.crowd(look, pic.fans, window.S3Park.wardrobe(look)), skin1: pic.skin1, skin2: pic.skin2, cloth: pic.cloth, bits: pic.bits, grass: pic.grass, wall: B.wall(look, logo, ['READ HIS FEET', 'GET DIRTY']), led: B.ribbon(look, ['STEAL OR STAY', look.name.toUpperCase(), 'WATCH HIS FEET', 'MAKE SOME NOISE']), sign: B.sign(look, logo), screen: B.board(look, logo, { big: 'STEAL OR STAY', sub: look.name.toUpperCase() }) }, tiny = B.canvas(4, 4); for (var i = 0; i < 6; i++) pics['man' + i] = tiny;
        draw = new window.Derby3DDraw(cv, { assets: kit.mesh, ground: ground, shaders: window.S3Park.shaders, keep: !!window.__keep, pics: pics }); size(); field9(Math.random() < .5 ? 'rac' : 'gee'); E().s_menu(kit.game); advance(.001); // builds the picture behind the loading screen
        loaded(function () { if (gone || !draw) return; setup(); prev = performance.now(); raf = requestAnimationFrame(tick);
        window.__s3 = { kit: kit, draw: draw, state: state, K: K, advance: advance, hold: function () { cancelAnimationFrame(raf); el.dataset.fixed = 1; }, auto: function (ms) { E().s_auto(kit.game, ms); }, press: press, begin: begin, get H() { return H; } }; });
      }).catch(sorry);
    }
    go();
  }

  var def = { name: 'Steal or Stay', icon: 'steal', blurb: 'You’re the runner. Get the sign, take your lead, read the pitcher, and go.', unit: 'good reps',
    lv: ['Slow pitcher. A ring marks the foot to watch, and you slide by yourself.', 'He looks you over and steps off. You time the slide.', 'Lefties, slide steps and wipe-off signs.', 'Quick to the plate, quick to first, and no help.'] };
  window.FX_EXTRA = window.FX_EXTRA || {};
  window.FX_EXTRA.steal3 = { def: def, run: visit, top: function () { return '<div class="pkmode"><button class="on" type="button" aria-pressed="true"><b>New version</b><small>Its own high score</small></button><a href="game.html?g=steal"><b>Old version</b><small>Same as always</small></a></div>'; } };
  if (/[?&]g=steal2\b/.test(location.search)) location.replace(location.search.replace('g=steal2', 'g=steal3'));
  if (/[?&]g=steal3\b/.test(location.search)) load().catch(function () {});
})();
