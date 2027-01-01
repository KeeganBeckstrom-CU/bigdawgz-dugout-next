/* Gold Glove and Run the Bases, the 3D versions: real situations, one ball at a time. The ball, all nine fielders, the runners,
   every throw and what a good player would have done come from Blood: source in the repo's blood/diamond3d, built to diamond.wasm.
   This file is the screen around it: buttons, words, coaching and the matches. derby3d/draw.js paints it.
   Plugs into fx.js through window.FX_EXTRA (load derby3d, steal3d, coach.js, know.js and this file before fx.js). */
(function () {
  var HERE = (document.currentScript && document.currentScript.src || '').replace(/diamond\.js.*$/, ''), B = window.BP3D, esc = B.esc, MOST = 50, N = 4684, HUD = 4516, INFO = 4384;
  var GLOVE = 1, BASES = 2, BAG = ['', 'first', 'second', 'third', 'home'], POS = { 0: 'Pitcher', 1: 'Catcher', 2: 'First base', 3: 'Second base', 4: 'Shortstop', 5: 'Third base', 6: 'Left field', 7: 'Center field', 8: 'Right field' };
  /* the numbers Blood writes for the screen, in order */
  var K = {}; 'phase mode rep reps good spot quick lesson mask outs t made runs parMade parBase parCaught parGo parT parThrow inn why ok bx by ring rx ry rw feet base goal act left on how margin mustTag cGo cBack cHalf cSlide coach had how2 hop off threw threwT best threw2 best2 job chaser w1 w2 w3 w4 s1 s2 s3 s4 goT first early slidFrom streak bestStreak avgT avgN ev e0 e1 e2 e3 e4 e5 e6 e7 dx dz mph bstate holder canThrow want bobbled missed thereT movedT throws th0 th1 heldT inAir diveT ballX ballZ ballY caught answer wantsGo up third over chaseT gt farFt show callWho callAt cutTo cutBest cutDone cutOff lift landX landZ rule pickle pkGap pkRight pkFwd infly k3 flow frame fRuns fTotal fClean nMask nOuts nSpot nRuns nEnd duo said duoMine heard saidT moving behind lefty stray canLook looked dirt block blockT canBlock broke keep kept hLead hMove canHold keptT side veer sneak canCatch catchIn mittUp gazing'.split(' ').forEach(function (k, i) { K[k] = i; });
  var GAMES = {
    glove3: { mode: GLOVE, title: 'Gold Glove', store: 'bp-glove3d', unit: 'good plays', skill: 'fld', stat: 'Fielding', old: 'glove', q: 'You play', picks: [[0, 'Pitcher'], [1, 'Catcher'], [2, 'First'], [3, 'Second'], [4, 'Short'], [5, 'Third'], [6, 'Left'], [7, 'Center'], [8, 'Right'], [9, 'Mix']], pick: 4, repsT: 'Full plays', repsS: 'Read the hop, field it, throw it', readsT: 'Where’s the play?', readsS: ' plays, ', flowT: 'Get out of it', per: 11, wall: ['KNOW THE PLAY', 'GET DIRTY'], led: ['GOLD GLOVE', 'WHERE’S THE PLAY', 'STAY DOWN'], tie: 'Ties go to the quicker throw.', timeT: 'Average throw', race: 'Play ', say: [['Nothing gets by me.', 'Bring a clean glove.', 'I like the hard hoppers.', 'Hope you know where to throw it.', 'I’ve been taking grounders all day.'], ['Get to the ball first next time.', 'Know your play before the pitch.', 'Soft hands win.', 'That’s what a hundred grounders a day gets you.'], ['Okay, that was smooth.', 'You were a step ahead of me.', 'Good hands. Again?', 'I bobbled one. You didn’t.']], aria: 'Gold Glove. You are an infielder, looking in at the batter.' },
    bases3: { mode: BASES, title: 'Run the Bases', store: 'bp-bases3d', unit: 'good reads', skill: 'spd', stat: 'Speed', old: 'bases', q: 'You start', picks: [[0, 'Home'], [1, 'First'], [2, 'Second'], [3, 'Third'], [9, 'Mix']], pick: 9, repsT: 'Full plays', repsS: 'Read the ball, run it out, watch your coach', readsT: 'Go or stay?', readsS: ' balls, ', flowT: 'Make it home', per: 15, wall: ['RUN HARD', 'EYES UP'], led: ['RUN THE BASES', 'HARD NINETY', 'WATCH YOUR COACH'], tie: 'Ties go to the quicker read.', timeT: 'Average read', race: 'Race ', say: [['Try to keep up.', 'I’m always looking for one more.', 'I read it before he swings.', 'Hope you’re watching your coach.', 'My cleats are already dirty.'], ['Read it sooner next time.', 'Never stop at first in your head.', 'Smart beats fast. I had both.', 'Watch the ball, then the coach.'], ['You read that better than I did.', 'Good legs, better eyes.', 'I should have held at third.', 'All right. One more race?']], aria: 'Run the Bases. You are the runner, watching the ball.' }
  };
  var LV = ['Easy', 'Medium', 'Hard', 'Expert'];

  /* ---------- the Blood module ---------- */
  var kit = null, loading = null;
  function load() {
    if (loading) return loading;
    function get(f) { return B.grab(HERE + f + B.tag('diamond3d', f)); }
    loading = Promise.all([B.load(), get('diamond.wasm').then(function (b) { return WebAssembly.instantiate(b, {}); }), get('moves.bin'), get('../steal3d/moves.bin')]).then(function (r) {
      var d = r[0], e = r[1].instance.exports; if (e.__wasm_call_ctors) e.__wasm_call_ctors();
      function room(n) { var p = e.blood_alloc(n, 16) >>> 0; if (!p) throw new Error('memory'); new Uint8Array(e.memory.buffer, p, n).fill(0); return p; }
      function open(b) { var z = new Uint8Array(b), n = z.length, size = z[n - 4] | z[n - 3] << 8 | z[n - 2] << 16 | z[n - 1] << 24, zp = room(n), out = room(size); new Uint8Array(e.memory.buffer, zp, n).set(z); if (e.d_unpack(zp, n, out, size) >>> 0 !== size) throw new Error('poses'); e.blood_free(zp, n); return [out, size]; }
      // the lighter bodies for players far away come with Steal or Stay's poses
      var s = open(r[3]), sh = new Uint32Array(e.memory.buffer, s[0], 8), la = sh[2], lb = sh[3], far = new Uint16Array(e.memory.buffer.slice(s[0] + s[1] - (la + lb) * 2, s[0] + s[1])); e.blood_free(s[0], s[1]);
      var bin = open(r[2])[0], h = new Uint32Array(e.memory.buffer, bin, 8), F = h[1], nb = h[2], p = bin + 32, jp = room(300); new Float32Array(e.memory.buffer, jp, 75).set(new Float32Array(d.e.memory.buffer, d.a.joints[0], 75));
      var T = d.mesh.tris, tris = new Uint16Array(T.length + far.length); tris.set(T); tris.set(far, T.length);
      kit = { e: e, a: [jp, 75, p, F * 3, p + F * 12 + nb * 28, F * 96, p + F * 12, nb * 7], game: room(65536), out: room(N * 4), mesh: Object.assign({}, d.mesh, window.S3Field.field(d), { tris: tris }), farBat: [T.length, la], farGlove: [T.length + la, lb], none: new Float32Array(8) };
      return kit;
    });
    loading.catch(function () { loading = null; });
    return loading;
  }

  /* ---------- one visit ---------- */
  function visit(key, api, lv) {
    var G = GAMES[key], glove = G.mode === GLOVE, tok = api.G.tok, el = document.createElement('div'), root = document.getElementById('game'), P = api.P, RO = window.ROSTER;
    var store = function (v) { try { if (v) localStorage.setItem(G.store, JSON.stringify(v)); return JSON.parse(localStorage.getItem(G.store) || '{}'); } catch (e) { return v || {}; } }, me = store();
    var Z = window.ZTC || {}, look = { tp: Z.tp || '#5C068C', ta: Z.ta || '#FFC93D', name: Z.name || 'Basepaths' }; if (Z.bd) { look.tp = '#5C068C'; look.ta = '#F2B632'; look.name = 'BigDawgz'; }
    look.own = B.own(Z); look.short = look.name.replace(/\s*\d+U$/i, '').slice(0, 14);
    var nm = (P.data.n || 'Player').split(/\s+/), last = (/^\d+$/.test(nm[nm.length - 1]) ? nm.join(' ') : nm[nm.length - 1]).slice(0, 12), self = B.Self(P), cap = null;
    if (me.pick == null) me.pick = G.pick; me.reps = me.reps || 0; me.n = Math.max(5, Math.min(MOST, me.n || 10)); me.m = me.m || 5; me.by = me.by || {};
    root.className = 'fxapp'; el.className = 'd3 s3 g3 ' + (glove ? 'gl' : 'br'); B.paint(el, look.tp, look.ta);
    el.innerHTML = '<canvas class="d3c" aria-label="' + G.aria + '"></canvas><div class="d3h"></div><div class="d3m"></div>';
    document.body.appendChild(el); document.body.classList.add('d3on'); if (/Test copy/.test(document.body.textContent)) el.style.setProperty('--dn', '16px');
    var cv = el.querySelector('canvas'), hud = el.querySelector('.d3h'), menu = el.querySelector('.d3m'), draw = null, snd = B.Audio(api.S), raf = 0, gone = false, logo = null, H = null, O = null, seen = 0, playing = false, mode = null, lob = null, foe = null, clubId = '', ui = {}, W = window.D3Coach(K, function () { return H; }, lv);
    var stage = B.Stage(cv, el, { stop: function () { cancelAnimationFrame(raf); snd.hush(); }, go: function () { if (gone || !draw) return; prev = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); }, playing: function () { return playing; }, sorry: function (e) { if (gone) return; cancelAnimationFrame(raf); playing = false; draw = null; sorry(e); } });
    function hush() { if (!document.hidden) return; snd.hush(); if (playing && draw && !el.dataset.fixed) stage.pause(); }
    document.addEventListener('visibilitychange', hush);
    function leave() { if (gone) return; gone = true; document.removeEventListener('visibilitychange', hush); window.removeEventListener('keydown', keys); window.removeEventListener('keyup', keyup); window.removeEventListener('pointerup', lift); window.removeEventListener('pointercancel', lift); window.removeEventListener('resize', size); cancelAnimationFrame(raf); if (lob) lob.close(); snd.stop(); if (draw) draw.end(); el.remove(); document.body.classList.remove('d3on'); window.__dm = null; }
    function quit() { leave(); location.href = './'; }
    var lvMine = lv; // a team game can be on another level; his own comes back after it
    function level(n) { lvMine = n; BPToday.level(key, n); api.S.ctx(); setup(); }
    function sorry(e) { if (window.console) console.error(e); menu.className = 'd3m'; menu.innerHTML = B.wontLoad(e); }
    function E() { return kit.e; }

    /* ---------- the picture ---------- */
    var mine = { team: B.rgb(look.tp), gold: B.rgb(look.ta) }, them = null, crew = [], feet = new Float32Array(36);
    var state = { team: mine.team, gold: mine.gold, crowd: 1, flash: 0, hit: 0, exposure: 1.12, flying: 0, fire: 0, men: [], feet: feet, feetN: 0, batAt: 4504, batOn: true, lean: 0, soft: .0042, softAt: 44, glow: 15 };
    var prev = 0, pace = B.Pace(state, size);
    function size() { if (!draw) return; var d = Math.min(window.devicePixelRatio || 1, 2) * pace.scale; draw.size(Math.max(2, Math.round(cv.clientWidth * d)), Math.max(2, Math.round(cv.clientHeight * d))); }
    /* the other team: the rival club's own players at their own positions, with their names on their backs */
    function club(id) {
      if (clubId === id) return; clubId = id; var t = RO.team(id), L = RO.players.filter(function (p) { return p.team === id; }), k = { tp: t.tp, ta: t.ta, name: t.name, short: t.short }, i; them = { team: B.rgb(t.tp), gold: B.rgb(t.ta) };
      crew = []; ['P', 'C', '1B', '2B', 'SS', '3B', 'LF', 'CF', 'RF'].forEach(function (pos) { crew.push(L.filter(function (p) { return p.pos === pos && crew.indexOf(p) < 0; })[0] || null); });
      crew.forEach(function (p, i) { if (!p) crew[i] = L.filter(function (q) { return crew.indexOf(q) < 0; })[0] || L[i % L.length]; });
      if (glove) for (i = 0; i < 4; i++) draw.picture('run' + i, B.jersey(k, crew[(i + 5) % 9].num, crew[(i + 5) % 9].last, RO.badge(id))); else for (i = 0; i < 6; i++) draw.picture('man' + i, B.jersey(k, crew[i].num, crew[i].last, RO.badge(id)));
      draw.picture('them', RO.badge(id));
    }
    function cast(o) {
      var men = [], n = 0, spot = H[K.spot], live = [];
      for (var i = 0; i < 15; i++) {
        var q = INFO + i * 8; if (!o[q]) continue; var field = i < 9, you = glove ? i === spot : i === 9 + spot, our = field === glove, coach = i > 12, dist = o[q + 5], near = dist < 11 || you, p = field ? crew[i] : coach ? null : crew[(i - 4) % 9], sk = you ? self.skin : coach ? 2 : p.skin, g = o[q + 1] === 1;
        if (coach && glove) our = false;
        men.push({ at: 64 + i * 288, flip: o[q + 2], near: near, lit: dist < 45, jersey: you ? 'me' : coach ? 'coach' : field ? 'man' + Math.min(i, 5) : 'run' + (i - 9), logo: our || coach ? 'logo' : 'them', team: our ? mine.team : them.team, gold: our ? mine.gold : them.gold, skin: B.tint[sk], dark: sk > 2, bare: coach, gear: i === 1, away: !our, mesh: g ? kit.mesh.pitcher : kit.mesh.batter, far: g ? kit.farGlove : kit.farBat }); live.push([dist, o[q + 3], o[q + 4]]);
      }
      live.sort(function (a, b) { return a[0] - b[0]; }).slice(0, 12).forEach(function (f) { feet[n * 3] = f[1]; feet[n * 3 + 1] = f[2]; feet[n * 3 + 2] = 1; n++; });
      state.men = men; state.feetN = n; state.batOn = !!o[INFO + 72] && !!o[INFO + 78]; state.batFlip = o[INFO + 74];
    }
    function tick(now) {
      if (gone) return; if (!api.alive(tok)) return leave(); raf = requestAnimationFrame(tick); var dt = Math.max(0, Math.min((now - prev) / 1000 || .016, .1)); prev = now; advance(dt);
      if (document.visibilityState === 'visible' && !el.dataset.fixed) pace.tick(dt);
    }
    function advance(dt) {
      var a = kit.a; if (playing && H && H[K.show] === 1) dt *= .8; if (playing && glove) steer(); E().d_frame(kit.game, dt, cv.clientWidth / Math.max(1, cv.clientHeight), a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7], kit.out, N);
      O = new Float32Array(E().memory.buffer, kit.out, N); H = O.subarray(HUD, HUD + 163); state.flying = O[55] > 0 ? 1 : 0; state.flash *= Math.exp(-dt * 2.2); cast(O); words(); snd.crowd(playing ? .25 : .1); draw.play(O, kit.none, state);
    }

    /* ---------- words and thumbs ---------- */
    var X = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>', BACK = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
    function base(n, t) { return '<button type="button" class="gb b' + n + '" data-k="b' + n + '" aria-label="Throw to ' + BAG[n] + '"><i></i><b>' + t + '</b></button>'; }
    function buildHud(title) {
      hud.innerHTML = '<div class="d3top"><button class="d3x" data-d="stop" aria-label="Stop and go back">' + X + '</button><div class="d3bug"><span class="d3hr"><b>0</b><small>good</small></span><span class="d3who"><b></b><small>' + esc(title) + '</small></span><span class="g3sit"></span><span class="s3vs"></span></div><button class="d3x" data-d="mute" aria-label="Sound"></button></div><div class="d3foe" aria-live="polite"></div>' +
        '<i class="g3ring"></i><div class="d3call" role="status" aria-live="assertive"></div><p class="s3tip"></p><canvas class="g3map" width="280" height="280" aria-hidden="true"></canvas><b class="g3coach" aria-live="polite"></b>' +
        (glove ? '<div class="g3zone" aria-label="Slide your thumb here to move"><i class="g3ghost"></i><i class="g3stick"><i></i></i></div><div class="g3pad"><button type="button" class="s3b g3dive" data-k="dive">Dive</button><button type="button" class="s3b g3dive g3look" data-k="look">Look at him</button><button type="button" class="s3b g3dive g3catch" data-k="catch">Catch</button><div class="g3say"><button type="button" class="s3b" data-k="say1">I got it!</button><button type="button" class="s3b" data-k="say2">You take it!</button></div><div class="g3dia"><canvas width="380" height="380" aria-hidden="true"></canvas>' + base(4, 'Home') + base(3, '3rd') + base(1, '1st') + base(2, '2nd') + '</div></div><div class="g3blk"><button type="button" class="s3b" data-k="blk1">Block left</button><button type="button" class="s3b" data-k="blk2">Block middle</button><button type="button" class="s3b" data-k="blk3">Block right</button></div><div class="g3blk g3hold"><button type="button" class="s3b" data-k="hold2">Throw over</button><button type="button" class="s3b" data-k="hold1">Pitch</button></div>'
          : '<div class="g3eyes"><button type="button" class="s3b" data-k="ball">See the ball</button><button type="button" class="s3b" data-k="coach">See your coach</button></div><div class="s3pad g3run"><button type="button" class="s3b back" data-k="back">Back</button><div class="s3mid"><button type="button" class="s3b half" data-k="half">Halfway</button></div><button type="button" class="s3b go" data-k="go">Go</button><button type="button" class="s3b slide" data-k="slide">Slide</button><button type="button" class="s3b back sl1" data-k="sl1">Slide left</button><button type="button" class="s3b go sl2" data-k="sl2">Slide right</button></div>') +
        '<div class="g3scene"><div class="g3sc"></div><button type="button" class="d3go" data-d="ready">Ready</button></div><button type="button" class="g3skip" data-d="skip">Skip</button><div class="s3card"></div>';
      function q(s) { return hud.querySelector(s); }
      ui = { vs: q('.s3vs'), sit: q('.g3sit'), good: q('.d3hr b'), gsub: q('.d3hr small'), rep: q('.d3who b'), sub: q('.d3who small'), foe: q('.d3foe'), ring: q('.g3ring'), call: q('.d3call'), tip: q('.s3tip'), map: q('.g3map'), coach: q('.g3coach'), zone: q('.g3zone'), ghost: q('.g3ghost'), stick: q('.g3stick'), pad: q(glove ? '.g3pad' : '.s3pad'), dive: q('.g3dive'), eye: q('.g3look'), grab: q('.g3catch'), eyes: q('.g3eyes'), blk: q('.g3blk'), hold: q('.g3hold'), say: q('.g3say'), dia: q('.g3dia'), dots: q('.g3dia canvas'), back: q('.back'), half: q('.half'), go: q('.go'), slide: q('.slide'), sl1: q('.sl1'), sl2: q('.sl2'), scene: q('.g3scene'), sc: q('.g3sc'), ready: q('[data-d=ready]'), card: q('.s3card'), skip: q('.g3skip') };
      [ui.pad, ui.blk, ui.eyes].forEach(function (x) { if (x) x.addEventListener('pointerdown', function (ev) { var b = ev.target.closest('[data-k]'); if (!b) return; ev.preventDefault(); press(b.dataset.k, ev); }); }); mute();
      // a click with no finger behind it is a keyboard or a screen reader
      [ui.pad, ui.blk, ui.eyes].forEach(function (x) { if (x) x.addEventListener('click', function (ev) { var b = ev.target.closest('[data-k]'); if (b && !ev.detail) press(b.dataset.k); }); });
      if (glove) thumb();
    }
    /* looking is held: he keeps looking until the thumb comes up */
    var eyeing = null;
    function eyeOn(k, ev) { eyeing = { k: k, id: ev ? ev.pointerId : 'key' }; if (k === 'look') E().d_look(kit.game, 1); else E().d_seek(kit.game, k === 'ball' ? 1 : 2, 1); }
    function eyeOff(id) { if (!eyeing || id != null && eyeing.id !== id) return; var k = eyeing.k; eyeing = null; if (!kit) return; if (k === 'look') E().d_look(kit.game, 0); else E().d_seek(kit.game, k === 'ball' ? 1 : 2, 0); }
    function lift(ev) { eyeOff(ev.pointerId); }
    window.addEventListener('pointerup', lift); window.addEventListener('pointercancel', lift);
    function mute() { var b = hud.querySelector('[data-d=mute]'); if (b) b.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>' + (api.S.muted ? '<path d="M17 9l5 6M22 9l-5 6"/>' : '<path d="M17 8.5a5 5 0 0 1 0 7M19.6 6a8.5 8.5 0 0 1 0 12"/>') + '</svg>'; }
    /* the left thumb: wherever it lands is the middle of the stick */
    var stick = { x: 0, y: 0, id: null, x0: 0, y0: 0 }, held = {}, REACH = 46;
    function thumb() {
      var z = ui.zone; stick.x = stick.y = 0; stick.id = null;
      z.addEventListener('pointerdown', function (ev) { if (stick.id !== null) return; ev.preventDefault(); stick.id = ev.pointerId; stick.x0 = ev.clientX; stick.y0 = ev.clientY; try { z.setPointerCapture(ev.pointerId); } catch (x) {} var r = z.getBoundingClientRect(); ui.stick.style.left = ev.clientX - r.left + 'px'; ui.stick.style.top = ev.clientY - r.top + 'px'; ui.stick.classList.add('on'); ui.ghost.classList.add('off'); api.S.ctx(); });
      z.addEventListener('pointermove', function (ev) { if (ev.pointerId !== stick.id) return; var dx = ev.clientX - stick.x0, dy = ev.clientY - stick.y0, l = Math.hypot(dx, dy) || 1, k = Math.min(1, l / REACH), dead = l < 6 ? 0 : 1; stick.x = dx / l * k * dead; stick.y = -dy / l * k * dead; ui.stick.firstChild.style.transform = 'translate(' + dx / l * k * REACH + 'px,' + dy / l * k * REACH + 'px)'; });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { z.addEventListener(t, function (ev) { if (ev.pointerId !== stick.id) return; stick.id = null; stick.x = stick.y = 0; ui.stick.classList.remove('on'); ui.stick.firstChild.style.transform = ''; }); });
    }
    function steer() { // up on the thumb is into the picture
      if (el.dataset.auto) return; var x = stick.x, y = stick.y; if (held.ArrowLeft) x -= 1; if (held.ArrowRight) x += 1; if (held.ArrowUp) y += 1; if (held.ArrowDown) y -= 1; var fx = H[K.dx], fz = H[K.dz]; E().d_stick(kit.game, fx * y - fz * x, fz * y + fx * x);
    }
    /* phones show each frame a little late, so a thumb is judged by the picture it was answering */
    function press(k, ev) {
      if (!playing || !H || H[K.show] === 1) return; api.S.ctx(); var ago = ev && ev.timeStamp > 0 && !el.dataset.fixed ? Math.max(0, Math.min(.12, (prev - ev.timeStamp) / 1000 + (ev.pointerType === 'touch' ? .035 : .018))) : 0, e = E(), g = kit.game;
      if (k === 'back') e.d_back(g, ago); if (k === 'go') e.d_go(g, ago); if (k === 'half') e.d_half(g); if (k === 'slide') e.d_slide(g); if (/^sl\d/.test(k)) e.d_slide_to(g, +k.charAt(2)); if (k === 'dive') e.d_dive(g, 0); if (/^blk/.test(k)) e.d_block(g, +k.charAt(3)); if (/^hold/.test(k)) e.d_hold(g, +k.charAt(4)); if (k === 'catch') e.d_catch(g, ago); if (k === 'look' || k === 'ball' || k === 'coach') { eyeOn(k, ev); if (!ev) setTimeout(eyeOff, 700); } if (/^say/.test(k)) { e.d_call(g, +k.charAt(3)); snd.step(.5); } if (/^b\d/.test(k)) e.d_throw(g, +k.charAt(1));
      if (navigator.vibrate) try { navigator.vibrate(12); } catch (x) {}
    }
    function sides() { return !glove && !!H[K.side] && !!H[K.cSlide] && H[K.goal] === 4; }
    function keys(ev) {
      if (stage.up) return;
      if (kn && playing) { if (/^[1-4]$/.test(ev.key) && kn.got === null && kn.q.opts[ev.key - 1]) answer(kn.q.opts[ev.key - 1][0]); else if (ev.key === 'Enter' && !ev.target.closest('button')) onAsk(); return; }
      if (!playing || !H || ev.target.closest && ev.target.closest('button,input') && (ev.key === ' ' || ev.key === 'Enter')) return;
      if (/^Arrow/.test(ev.key)) { ev.preventDefault(); if (glove && H[K.canHold]) { if (!ev.repeat) press({ ArrowLeft: 'hold2', ArrowRight: 'hold1', ArrowDown: 'hold1', ArrowUp: 'hold2' }[ev.key]); return; } if (glove && H[K.canBlock]) { if (!ev.repeat) press({ ArrowLeft: 'blk1', ArrowDown: 'blk2', ArrowUp: 'blk2', ArrowRight: 'blk3' }[ev.key]); return; } if (glove) { held[ev.key] = 1; return; } if (sides() && /Left|Right/.test(ev.key)) { if (!ev.repeat) press(ev.key === 'ArrowLeft' ? 'sl1' : 'sl2'); return; } if (!ev.repeat) press({ ArrowLeft: 'back', ArrowRight: 'go', ArrowUp: 'half', ArrowDown: 'slide' }[ev.key]); return; }
      if (ev.repeat) return; if (glove && H[K.duo] && H[K.bstate] === 0 && /^[my]$/i.test(ev.key)) return press(/m/i.test(ev.key) ? 'say1' : 'say2'); if (/^[1-4]$/.test(ev.key) && glove) return press('b' + ev.key);
      if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); if (H[K.phase] === 4 && !H[K.quick]) return nextRep(); if (H[K.phase] === 1) return E().d_ready(kit.game); press(glove ? H[K.canCatch] && !H[K.mittUp] ? 'catch' : H[K.canLook] ? 'look' : 'dive' : 'slide'); }
      if (!glove && /^[bc]$/i.test(ev.key)) press(/b/i.test(ev.key) ? 'ball' : 'coach');
    }
    function keyup(ev) { delete held[ev.key]; }
    window.addEventListener('keydown', keys); window.addEventListener('keyup', keyup); window.addEventListener('resize', size);
    function show(b, on) { if (b && b._on !== on) { b._on = on; b.classList.toggle('on', on); } }
    function set(b, h) { if (b._h !== h) { b._h = h; b.innerHTML = h; } }
    function vs(h) { set(ui.vs, h); ui.vs.classList.toggle('on', !!h); }
    function call(t, cls) { ui.call.className = 'd3call sm'; void ui.call.offsetWidth; ui.call.style.setProperty('--n', Math.max(7, t.length)); ui.call.innerHTML = '<b>' + t + '</b>'; ui.call.className = 'd3call sm on ' + (cls || ''); }
    function outsDots(n) { return '<i class="o' + (n > 0 ? ' y' : '') + '"></i><i class="o' + (n > 1 ? ' y' : '') + '"></i>'; }
    function small(mask) { function d(x, y, on) { return '<path d="M' + x + ' ' + (y - 5) + 'l5 5-5 5-5-5z" fill="' + (on ? 'var(--ac)' : 'none') + '" stroke="' + (on ? 'var(--ac)' : '#a9a3b6') + '" stroke-width="1.6"/>'; } return '<svg width="34" height="24" viewBox="0 0 34 24" aria-hidden="true">' + d(26, 16, mask & 1) + d(17, 7, mask & 2) + d(8, 16, mask & 4) + '</svg>'; }

    function words() {
      var n = H[K.ev]; if (n - seen > 8) seen = n - 8; if (playing) for (; seen < n; seen++) event(H[K.e0 + seen % 8]); else seen = n;
      if (!playing) return; if (kn) { set(ui.good, String(kn.good)); set(ui.gsub, 'right'); set(ui.rep, Math.min(kn.i + (kn.got === null ? 1 : 0), kn.n) + ' of ' + kn.n); set(ui.sit, small(H[K.mask]) + '<span>' + outsDots(H[K.outs]) + '</span>'); set(ui.sub, glove ? POS[H[K.spot]] : H[K.spot] ? 'On ' + BAG[H[K.spot]] : 'Batting'); show(ui.scene, true); ui.ready.style.display = 'none'; return; }
      var ph = H[K.phase], quick = H[K.quick], w = cv.clientWidth, h = cv.clientHeight, watch = H[K.show] === 1, rolling = ph === 3, live = rolling && !watch, scene = ph === 1, spot = H[K.spot], help = lv < 2;
      var fl = H[K.flow], ran = fl ? H[K.fTotal] + (ph === 4 ? glove ? H[K.nRuns] : +(H[K.nEnd] === 2) : 0) : 0; set(ui.good, String(fl ? ran : H[K.good])); if (fl) set(ui.gsub, ran === 1 ? 'run' : 'runs'); set(ui.rep, fl ? (glove ? 'Inning ' : 'Trip ') + (H[K.frame] + 1) + '/' + H[K.reps] : Math.min(H[K.rep] + 1, H[K.reps]) + ' of ' + H[K.reps]); set(ui.sit, small(H[K.mask]) + '<span>' + outsDots(H[K.outs]) + '</span>'); ui.foe.classList.toggle('hide', ph !== 4 || !!quick);
      show(ui.skip, watch && ph > 1 && ph < 4); if (H[K.show] && ph < 4) set(ui.rep, watch ? 'Watch' : 'Again'); set(ui.sub, glove ? POS[spot] : spot ? 'On ' + BAG[spot] : 'Batting'); show(ui.scene, scene); ui.ready.style.display = quick ? 'none' : ''; if (scene) set(ui.sc, W.scene(quick, me.reps));
      if (glove) {
        show(ui.eye, (live || ph === 2 && !watch) && !!H[K.canLook]); set(ui.eye, ph === 2 ? 'Look at the runner' : 'Look at him'); var due = live && !!H[K.canCatch] && !H[K.mittUp]; show(ui.grab, due); ui.grab.classList.toggle('now', due && lv < 2 && H[K.catchIn] < (lv ? .36 : .5));
        var loose = ph === 2 && H[K.broke] === 2, keep = ph === 2 && H[K.lesson] === 68, blk = ph === 2 && H[K.lesson] === 67 && !loose; show(ui.hold, keep && !watch && !H[K.kept] && !!H[K.canHold]); show(ui.blk, blk && !watch); if (blk) for (var n_ = 0; n_ < 3; n_++) ui.blk.children[n_].classList.toggle('want', H[K.block] === n_ + 1);
        show(ui.pad, !blk && !keep && !scene && ph < 4 && !watch || quick && ph === 4); show(ui.zone, !blk && !keep && !quick && !watch && (live || ph === 2)); show(ui.dive, live && !quick && !H[K.had] && H[K.bstate] === 0 && H[K.diveT] < 0 && H[K.job] === 5 && spot !== 1 && !H[K.duo]);
        var duo = live && !!H[K.duo] && H[K.bstate] === 0 && !H[K.had]; show(ui.say, duo); ui.pad.classList.toggle('say', duo); if (duo) { ui.say.children[0].classList.toggle('want', H[K.said] === 1); ui.say.children[1].classList.toggle('want', H[K.said] === 2); }
        var can = !!H[K.canThrow], rd = H[K.pickle], hint = rd ? lv < 2 && can ? H[K.best] : 0 : lv === 0 && can && H[K.t] > H[K.heldT] + 1 ? H[K.threw] ? H[K.best2] : H[K.best] : 0; ui.pad.classList.toggle('hot', can); ui.pad.classList.toggle('quick', !!quick);
        for (var b = 1; b < 5; b++) { var bt = ui['b' + b] || (ui['b' + b] = ui.dia.querySelector('.b' + b)); show(bt, !duo && (live || ph === 2 && spot === 1 && (loose || W.going())) && (rd ? b === (W.side() ? rd : rd + 1) : can || H[K.want] === b || !H[K.had])); bt.classList.toggle('want', H[K.want] === b); bt.classList.toggle('hint', hint === b); }
        var out = spot > 5, cc = rolling && !quick ? out ? watch ? '' : W.shoutOut(O[INFO + spot * 8 + 3], O[INFO + spot * 8 + 4]) : W.catcher() : ''; if (rolling && H[K.duo]) cc = W.voice(); show(ui.map, (out || H[K.up] > 1 && (!!H[K.inAir] || !!H[K.duo] && ui.map._on)) && (help || watch) && rolling && !quick); if (ui.map._on) map(ui.map.getContext('2d'), 280, 280, 74, 3.05, 1); set(ui.coach, cc); ui.coach.className = 'g3coach' + (cc ? ' on y' : '');
        dia(); var ring = help && live && !quick && !!H[K.ring] && !H[K.had] && !(lv && H[K.stray] && H[K.throws]); show(ui.ring, ring); if (ring) { var rw = Math.max(26, Math.min(150, H[K.rw] * w * 2)); ui.ring.style.transform = 'translate(' + (H[K.rx] * w - rw / 2) + 'px,' + (H[K.ry] * h - rw * .19) + 'px)'; ui.ring.style.width = rw + 'px'; ui.ring.style.height = rw * .38 + 'px'; }
      } else {
        var run = H[K.act] === 1, sl = H[K.act] === 5; show(ui.eyes, (live || ph === 2 && !watch) && !quick && !H[K.over] && !sides()); show(ui.pad, live && !(quick && H[K.answer])); ui.pad.classList.toggle('quick', !!quick);
        show(ui.back, quick || !!H[K.cBack]); set(ui.back, quick ? spot ? 'Stay' : 'Stay at first' : run ? H[K.goal] > H[K.base] + 1 ? 'Stop at ' + BAG[H[K.base] + 1] : 'Back' : 'Back');
        var can2 = quick || !!H[K.cGo], sld = !quick && lv > 0 && run && !!H[K.cSlide] && H[K.goal] === H[K.base] + 1 && !(H[K.lesson] === 33 && H[K.goal] < spot + 2); show(ui.slide, sld); show(ui.go, can2 && !sld); set(ui.go, H[K.moving] === 1 && run ? 'Keep going' : quick ? spot ? 'Go' : 'Go to second' : H[K.lesson] === 37 && H[K.base] === 1 && !run ? 'Go to second' : run ? H[K.pickle] ? 'Go' : H[K.goal] < 4 ? H[K.goal] === 3 ? 'Go home' : 'Go to ' + BAG[H[K.goal] + 1] : 'Go' : 'Go'); ui.slide.classList.toggle('now', H[K.left] < 10.5 && H[K.left] > 6 && lv < 3); show(ui.half, !quick && !!H[K.cHalf]);
        var two = !quick && sides(); show(ui.sl1, two); show(ui.sl2, two); if (two) { show(ui.back, false); show(ui.go, false); show(ui.slide, false); } ui.sl1.classList.toggle('now', H[K.veer] < 0); ui.sl2.classList.toggle('now', H[K.veer] > 0);
        show(ui.map, (help || watch) && rolling && !quick); if (ui.map._on) map(ui.map.getContext('2d'), 280, 280, 74, 3.05, 1);
        var c = rolling && !quick ? H[K.coach] : 0; set(ui.coach, !c || lv > 1 ? '' : c === 1 ? H[K.lesson] === 37 && H[K.goal] < 2 ? 'Coach: take two!' : 'Coach: keep going!' : c === 2 ? run && H[K.goal] > H[K.base] + 1 ? 'Coach: stop!' : 'Coach: hold there' : c === 3 ? 'Coach: get down!' : 'Coach: get back!'); ui.coach.className = 'g3coach' + (c && lv < 2 ? ' on' : '') + (c === 1 ? ' y' : c === 4 || c === 2 ? ' n' : '');
      }
      set(ui.tip, quick && ph === 4 ? '<b>' + W.brief() + '</b>' : glove && ui.coach._h ? '' : rolling || ph === 2 ? watch ? W.watch(O[INFO + H[K.spot] * 8 + 3], O[INFO + H[K.spot] * 8 + 4]) : W.tip(me.reps, O[INFO + H[K.spot] * 8 + 3], O[INFO + H[K.spot] * 8 + 4]) : ''); ui.tip.classList.toggle('bymap', glove && ui.map._on);
    }
    /* the throwing pad is a map too: the way you face, home is up (down for the catcher, who looks out), and the runners move on it */
    function dia() { ui.dia.classList.toggle('out', H[K.spot] === 1); map(ui.dots.getContext('2d'), 380, 380, 23, 7.4, 0); }
    function map(c, w, h, mid, k, whole) {
      var out = glove && H[K.spot] === 1 ? 1 : -1; function X0(x) { return whole ? w / 2 + x * k : w / 2 + out * x * k; } function Y0(z) { return whole ? h - 26 + z * k : h / 2 + out * (z + 15.1) * k; } var i, q;
      c.clearRect(0, 0, w, h); c.lineWidth = whole ? 5 : 6; c.strokeStyle = 'rgba(255,255,255,.34)'; if (whole) { c.fillStyle = 'rgba(18,16,23,.8)'; c.beginPath(); c.moveTo(X0(0), h - 14); c.lineTo(X0(-41), Y0(-41)); c.quadraticCurveTo(X0(0), -34, X0(41), Y0(-41)); c.closePath(); c.fill(); }
      c.beginPath(); c.moveTo(X0(0), Y0(0)); c.lineTo(X0(15.1), Y0(-15.1)); c.lineTo(X0(0), Y0(-30.2)); c.lineTo(X0(-15.1), Y0(-15.1)); c.closePath(); c.stroke();
      function dot(x, z, r, f, ring) { c.beginPath(); c.arc(X0(x), Y0(z), r, 0, 7); c.fillStyle = f; c.fill(); if (ring) { c.lineWidth = 4; c.strokeStyle = ring; c.stroke(); } }
      if (whole) { [[15.1, -15.1], [0, -30.2], [-15.1, -15.1]].forEach(function (b) { dot(b[0], b[1], 6, '#fff'); }); for (i = 0; i < 9; i++) { q = INFO + i * 8; dot(O[q + 3], O[q + 4], 8, '#b9c4e6'); } }
      for (i = 9; i < 13; i++) { q = INFO + i * 8; if (O[q + 7] !== 1 || H[K.phase] < 3 && i === 9) continue; var you = !glove && i === 9 + H[K.spot]; var off = glove && i === 12 && lv < 3 && W.off(); dot(O[q + 3], O[q + 4], whole ? you ? 13 : 10 : off ? 22 : 15, whole ? look.ta : off ? '#ff3b2f' : '#ff8a70', you || !whole ? '#fff' : ''); }
      if (glove) { q = INFO + H[K.spot] * 8; if (whole && (H[K.inAir] || H[K.behind] && !H[K.thereT]) && H[K.ring] && H[K.show] !== 1) { c.lineWidth = 4; c.strokeStyle = '#5dff9b'; c.beginPath(); c.arc(X0(H[K.landX]), Y0(H[K.landZ]), 15, 0, 7); c.stroke(); } if (whole || H[K.spot] < 6) dot(O[q + 3], O[q + 4], whole ? 12 : 14, look.ta, '#121017'); } if (H[K.phase] === 3 && (whole || H[K.spot] < 6 || Math.hypot(H[K.ballX], H[K.ballZ]) < 32)) dot(H[K.ballX], H[K.ballZ], whole ? 8 : 10, '#fff', '#121017');
    }
    function event(k) {
      if (k === 16) { ui.card.className = 's3card'; ui.card.innerHTML = ''; ui.call.className = 'd3call'; stick.x = stick.id === null ? 0 : stick.x; }
      if (k === 16) { W.four(false); W.took(false); } if (k === 22) W.took(true); if (k === 23 && glove) { W.four(true); snd.step(.8); }
      if (k === 22) { if (!glove) call(H[K.moving] ? 'You’re off!' : 'He’s stealing!', 'low'); snd.step(.6); }
      if (k === 25) { call('Infield fly!', 'low'); return; }
      if (k === 27) { call('Wild pitch!', 'low'); snd.pop(); snd.step(.8); return; }
      if (k === 17 && glove && H[K.job] === 7 && H[K.throws]) call('It got away!', 'low');
      if (k === 17 && !glove && H[K.lesson] === 37 && H[K.throws]) { snd.step(.8); if (lv < 2) call('It got away!', 'low'); }
      if (k === 26) { call('Strike three!', 'low'); snd.step(.8); return; }
      if (k === 28 && glove) { call(H[K.mask] === 3 ? '“They’re both running!”' : '“He’s running!”', 'yell'); snd.yell(H[K.mask] === 3 ? 'They’re running!' : 'He’s running!'); return; }
      if (k === 21) { call('Bunt!', 'low'); snd.step(.6); }
      if (k === 1 && H[K.mph] < 40 && W.bunt()) snd.pop(); else if (k === 1) { snd.crack(Math.min(1, H[K.mph] / 75)); if (navigator.vibrate) try { navigator.vibrate(18); } catch (x) {} } if (k === 2) snd.step(.35); if (k === 3) snd.pop(); if (k === 4 || k === 10) snd.throwIt(); if (k === 11 || k === 18) snd.step(.7); if (k === 12) snd.step(1); if (k === 8 || k === 9) snd.slide(); if (k === 7) snd.step(1.2);
      if (k === 5 && H[K.pickle]) { call('Tagged', glove ? 'pp' : 'bad'); if (glove) { snd.roar(.5); state.flash = .4; } else snd.groan(); return; }
      if (k === 5) { var m = H[K.made]; if (H[K.quick]) return; var who = H[K.callWho], at = H[K.callAt], own = !glove && who === H[K.spot]; if (!glove && !own) { call(at ? 'Teammate out at ' + BAG[at] : 'Batter’s out', 'low'); return; } call(m > 2 ? 'Triple play' : m > 1 && glove ? 'Double play' : at ? 'Out at ' + BAG[at] : 'Caught', glove ? 'pp' : 'bad'); if (glove) { snd.roar(m > 1 ? 1 : .5); state.flash = m > 1 ? .7 : .3; } else snd.groan(); }
      if (k === 6 && !H[K.quick]) { if (!glove && H[K.callWho] !== H[K.spot]) return; call('Safe at ' + BAG[H[K.callAt]], glove ? 'bad' : 'pp'); if (glove) snd.groan(); else snd.roar(.5); }
      if (k === 20) return seenIt(); if (k === 13 || k === 14) { var ok = k === 13; if (H[K.show]) { if (ok) snd.roar(.4); else snd.groan(); return debrief(); } if (H[K.quick]) { if (!ok) note(W.verdict().why); call(ok ? time() ? sec(time()) : 'Right' : W.shout(), ok ? 'pp' : 'bad'); if (ok) snd.step(1); else snd.groan(); } count(ok); if (mode && mode.each) mode.each(ok); if (!H[K.quick]) debrief(); }
      if (k === 15) { var d = mode; mode = null; playing = false; setTimeout(function () { if (!gone && !playing && d) d.done(H[K.good], H[K.avgN] ? H[K.avgT] : 0); }, 60); }
    }
    function time() { return glove ? H[K.threw] ? H[K.threwT] : 0 : H[K.spot] ? H[K.goT] : 0; }
    function sec(t) { return t.toFixed(2) + ' s'; }
    /* what each player reads well, by situation, so the ones he misses can come back more often */
    function learn(ok) { var L = H[K.lesson], a; BPToday.hit(L, ok); me.at = me.at || {}; if (!ok) me.at[L] = H[K.spot]; me.sk = me.sk || {}; a = me.sk[L] = me.sk[L] || [0, 0]; if (a[1] >= 24) { a[0] /= 2; a[1] /= 2; } a[1]++; if (ok) a[0]++; var w = W.lessons().filter(function (l) { var z = me.sk[l[0]]; return z && z[1] >= 4 && z[0] / z[1] < .8; }).sort(function (x, y) { return pct(x[0]) - pct(y[0]); })[0]; me.weak = w ? [w[1], Math.round(100 * pct(w[0]))] : 0; }
    function pct(L) { var a = (me.sk || {})[L]; return a && a[1] >= 3 ? a[0] / a[1] : -1; }
    function weakest() { return W.lessons().map(function (l) { return l[0]; }).filter(function (L) { return (!glove || me.pick === 9 || (L === 26 ? me.pick > 1 : (L > 14 && L < 19 || L === 28) === (me.pick > 5))) && (L !== 20 && L !== 29 || !me.pick || me.pick === 9 || L === 20 && me.pick === 1) && (L < 60 || (L === 64 ? me.pick === 2 : L === 63 ? me.pick === 3 || me.pick === 4 : me.pick === 1) || me.pick === 9) && me.sk && me.sk[L] && me.sk[L][1] >= 4 && pct(L) < .8; }).sort(function (a, b) { return pct(a) - pct(b); })[0] || 0; }
    /* straight into the play he misses most, from the Arcade, at the spot where he missed it */
    function workOn(w) { // from the drills page: a situation and where to play it, like 65.5, or know
      if (w === 'know') return knowIt(); var t = /^(\d\d?)\.(\d)$/.exec(w), l = t && W.lessons().filter(function (x) { return x[0] === +t[1]; })[0], p0 = me.pick; if (!l || +t[2] > (glove ? 9 : 3) && +t[2] !== 9) return;
      BPToday.aim(l[0], l[1]); me.pick = +t[2]; only = l[0]; practice(false); only = 0; me.pick = p0;
    }
    function fixIt() {
      var l = W.lessons().filter(function (x) { return me.weak && x[1] === me.weak[0]; }).sort(function (x, y) { return (pct(x[0]) < 0 ? 2 : pct(x[0])) - (pct(y[0]) < 0 ? 2 : pct(y[0])); })[0], p0 = me.pick; if (!l) return;
      BPToday.aim(l[0], l[1]); me.pick = me.at && me.at[l[0]] != null ? me.at[l[0]] : 9; only = l[0]; practice(false); only = 0; me.pick = p0;
    }
    var only = 0;
    function report() {
      var w = weakest(), T = W.lessons();
      sheet('<header class="lbh"><button type="button" class="lbx" data-d="home" aria-label="Back">' + BACK + '</button><div><h2>' + (glove ? 'Your plays' : 'Your reads') + '</h2><p>' + (w ? 'You’ll see more of <b>' + T.filter(function (l) { return l[0] === w; })[0][1].toLowerCase() + '</b> until it’s easy.' : 'Play each one 3 times to see how you’re doing.') + '</p></div></header><dl class="s3rd">' + T.map(function (l) { var k = pct(l[0]), n = Math.round(k * 100); return '<div class="' + (k < 0 ? '' : k >= .8 ? 'y' : 'n') + '"><dt>' + l[1] + '</dt><dd><i style="width:' + (k < 0 ? 0 : Math.max(3, n)) + '%"></i></dd><b>' + (k < 0 ? 'New' : n + '%') + '</b></div>'; }).join('') + '</dl><button class="d3go" data-d="reps">' + G.repsT + '</button><div class="d3two"><button data-d="reads">' + G.readsT + '</button><button data-d="home">Done</button></div>');
    }
    function count(ok) { learn(ok); BPToday.add(key); me.reps++; var b = me.by[H[K.spot]] = me.by[H[K.spot]] || [0, 0]; b[1]++; if (ok) b[0]++; me.run = ok ? (me.run || 0) + 1 : 0; me.top = Math.max(me.top || 0, me.run); store(me); }
    var habits = {};
    function note(w) { if (w) habits[w] = (habits[w] || 0) + 1; }
    function habit() { var k = Object.keys(habits).sort(function (a, b) { return habits[b] - habits[a]; })[0]; return k && habits[k] > 1 ? '<p class="s3work"><b>Work on ' + W.habits[k] + '.</b> It came up ' + habits[k] + ' times.</p>' : ''; }
    function row(r) { return '<div class="' + (r[2] === true ? 'y' : r[2] === false ? 'n' : '') + '"><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }
    function more() { return H[K.ok] ? '' : H[K.pickle] ? '<div class="d3two g3more one"><button type="button" data-d="redo">Try it again</button></div>' : '<div class="d3two g3more"><button type="button" data-d="watch">See it done right</button><button type="button" data-d="redo">Try it again</button></div>'; }
    function ends() { return H[K.flow] ? H[K.nEnd] ? H[K.frame] + 1 >= H[K.reps] : false : H[K.rep] + 1 >= H[K.reps]; }
    function onward(end) { return ends() ? end : H[K.flow] ? H[K.nEnd] ? glove ? 'Next inning' : 'Bat again' : 'Next batter' : 'Next play'; }
    function seenIt() { put('<h3 class="y">' + W.shown() + '</h3><p>' + W.reason() + '</p><button type="button" class="d3go" data-d="redo">Now you try it</button><div class="d3two g3more"><button type="button" data-d="watch">Watch again</button><button type="button" data-d="nextrep">' + onward('Finish') + '</button></div>'); }
    function put(h) { ui.card.innerHTML = h; BPToday.words(ui.card); var c = ui.card; setTimeout(function () { if (!gone && playing && c.innerHTML && H[K.phase] === 4) { c.className = 's3card on'; ui.call.className = 'd3call'; } }, el.dataset.fixed ? 0 : 650); }
    function redo(k) { ui.card.className = 's3card'; E().d_again(kit.game, k); }
    function debrief() {
      var T = W.verdict(), L = W.facts(); if (!H[K.show]) note(T.why);
      put('<h3 class="' + (H[K.ok] ? 'y' : 'n') + '">' + T.t + '</h3>' + (T.saw ? '<p class="s3saw">' + T.saw + '</p>' : '') + '<p>' + T.fix + '</p>' + (L.length ? '<dl>' + L.map(row).join('') + '</dl>' : '') + (H[K.flow] ? '<p class="g3next">' + W.now() + '</p>' : '') + '<button type="button" class="d3go" data-d="nextrep">' + onward('See how you did') + '</button>' + more());
    }
    function nextRep() { ui.card.className = 's3card'; E().d_next(kit.game); }

    /* ---------- sessions ---------- */
    function begin(o) { // { pick, n, quick, seed, title, each, done }
      B.idle(key); mode = o; habits = {}; menu.className = 'd3m off'; buildHud(o.title); W.level(lv); seen = H ? H[K.ev] : 0; playing = true; var a = 0, s = 0; E().d_hand(kit.game, me.left ? 1 : 0); E().d_flow(kit.game, o.flow ? 1 : 0); if (o.fix) E().d_fix(kit.game, o.fix.m, o.fix.o, glove ? 0 : o.fix.s); crew.forEach(function (p) { a += p.arm / 9; s += p.spd / 9; }); E().d_them(kit.game, s, a); E().d_focus(kit.game, o.solo ? only || weakest() : 0, only ? 1 : 0); E().d_start(kit.game, G.mode, lv, o.pick, o.n, o.quick ? 1 : 0, o.seed || 1 + Math.floor(Math.random() * 50000));
    }
    function sheet(html) { B.idle(key); playing = false; mode = kn = null; hud.innerHTML = ''; E().d_menu(kit.game, G.mode); menu.className = 'd3m low'; menu.innerHTML = '<div class="d3box">' + html + '</div>'; }
    function paid(raw, xp) { var g = api.tally(raw, xp); me.played = 1; store(me); return g; }
    function practice(quick, set) { // set: everybody starts with these runners and outs, like extra innings in a tournament
      var n = me.n; club(BPToday.club());
      begin({ solo: true, fix: set, pick: set && !glove ? 9 : me.pick, n: n, quick: quick, title: BPToday.title(quick ? G.readsT : G.repsT), done: function (good, avg) {
        var g = paid(Math.round(good * 10 / Math.max(10, n)), quick ? Math.min(5, n) + good : Math.min(10, n) + good * 3); snd.organ(good / n >= .6); var GD = BPToday.over(good, n); if (GD) return sheet(GD);
        sheet('<p class="d3k">' + (quick ? G.readsT : G.repsT) + '</p><h2>' + W.grade(good / n) + '</h2><div class="d3vs"><span class="w"><small>' + (quick ? 'Right' : 'Good plays') + '</small><b>' + good + '</b><small>of ' + n + '</small></span><span><small>' + G.timeT + '</small><b>' + (avg ? avg.toFixed(2) : '–') + '</b><small>seconds</small></span></div>' + habit() + '<p class="rva">+' + g.xp + ' XP. ' + lifetime() + (g.up ? ' Level up: ' + esc(g.up) + '!' : '') + '</p>' + BPToday.line(key, good / n) + '<button class="d3go" data-d="' + (quick ? 'reads' : 'reps') + '">Go again</button><div class="d3two"><button data-d="' + (quick ? 'reps' : 'reads') + '">' + (quick ? G.repsT : G.readsT) + '</button><button data-d="home">Done</button></div>');
      } });
    }
    /* ---------- know it first: one question before the pitch, over the real field ---------- */
    var kn = null, Q = window.D3Know(glove), ODD = glove ? [13, 14, 19, 20, 29, 61, 62, 63, 64] : [25, 36, 52, 53];
    function mix(s) { return function () { s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    function know(o) { // { n, pick, seed, title, each, done }
      kn = { n: o.n, i: 0, good: 0, row: 0, top: 0, rnd: mix(o.seed), lately: [], miss: [], o: o, q: null }; begin({ pick: o.pick, n: 1, seed: 1, title: o.title }); mode = null; hud.classList.add('know'); askNext();
    }
    function askNext() {
      var A = BPToday.again, want = kn.o.mine ? A.want(key, kn.lately) : '', rest = want && A.rest(Q.names, want);
      for (var t = 0; t < 90; t++) { // find a situation with something new to ask; a kind he missed gets the first 30 tries
        E().d_start(kit.game, G.mode, lv, kn.o.pick, 1, 0, 1 + Math.floor(kn.rnd() * 50000)); advance(0); if (ODD.indexOf(H[K.lesson]) >= 0) continue;
        var s = { mask: H[K.mask], outs: H[K.outs], spot: H[K.spot], inn: !!H[K.inn], lefty: !!H[K.lefty] }, old = want && t < 30, q = Q.ask(s, kn.rnd, old ? rest : kn.lately); if (q && (!old || q.topic === want)) { if (old) q.back = 1; kn.q = q; break; }
      }
      kn.lately.unshift(kn.q.topic); kn.lately.length = Math.min(kn.lately.length, 3); kn.got = null;
      set(ui.sc, W.scene(true, 99).replace(/<p>[^]*$/, '') + (kn.q.back ? '<p class="g3back">You missed one like this before.</p>' : '') + '<p class="g3ask">' + kn.q.q + '</p><div class="g3ans n' + kn.q.opts.length + '">' + kn.q.opts.map(function (x) { return '<button type="button" data-d="know:' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div><div class="g3why" aria-live="polite"></div>');
    }
    function answer(v) {
      if (!kn || kn.got !== null) return; var q = kn.q, ok = q.ok.indexOf(v) >= 0; kn.got = v; kn.i++; if (ok) kn.good++; kn.row = ok ? kn.row + 1 : 0; kn.top = Math.max(kn.top, kn.row); if (!ok) kn.miss.push(q); var learnt = BPToday.again.mark(key, q.topic, ok); BPToday.tally(key, 'know', ok); BPToday.add(key);
      ui.sc.querySelectorAll('.g3ans button').forEach(function (b) { var w = +b.dataset.d.split(':')[1]; b.disabled = true; b.className = q.ok.indexOf(w) >= 0 && (w === v || !ok) ? 'y' : w === v ? 'n' : 'x'; });
      ui.sc.querySelector('.g3why').innerHTML = '<p><b>' + (ok ? kn.row > 2 ? kn.row + ' in a row. ' : 'Right. ' : 'Not that one. ') + '</b>' + (learnt ? '<b>You’ve got this one now.</b> ' : '') + q.why + '</p><button type="button" class="d3go" data-d="asknext">' + (kn.i >= kn.n ? 'See how you did' : 'Next') + '</button>'; BPToday.words(ui.sc.querySelector('.g3why'));
      if (ok) snd.step(1); else snd.groan(); if (navigator.vibrate) try { navigator.vibrate(ok ? 12 : [20, 50, 20]); } catch (x) {} if (kn.o.each && kn.i < kn.n) kn.o.each();
    }
    function onAsk() { if (!kn || kn.got === null) return; if (kn.i < kn.n) return askNext(); var k = kn; kn = null; playing = false; hud.classList.remove('know'); k.o.done(k); }
    function knowIt() {
      club(Math.random() < .5 ? 'rac' : 'gee'); know({ mine: 1, n: me.n, pick: me.pick, seed: 1 + Math.floor(Math.random() * 1e6), title: 'Know it first', done: function (k) {
        var g = paid(Math.round(k.good * 10 / Math.max(10, k.n)), Math.min(5, k.n) + k.good), by = {}, seen_ = {}, top; snd.organ(k.good / k.n >= .7); k.miss.forEach(function (q) { by[q.topic] = (by[q.topic] || 0) + 1; }); top = Object.keys(by).sort(function (a, b) { return by[b] - by[a]; })[0];
        var L = k.miss.filter(function (q) { if (seen_[q.why]) return false; return seen_[q.why] = 1; }).slice(0, 3);
        sheet('<p class="d3k">Know it first</p><h2>' + W.grade(k.good / k.n) + '</h2><div class="d3vs"><span class="w"><small>Right</small><b>' + k.good + '</b><small>of ' + k.n + '</small></span><span><small>Longest streak</small><b>' + k.top + '</b><small>in a row</small></span></div>' + (by[top] > 1 ? '<p class="s3work"><b>Work on ' + Q.names[top] + '.</b> It came up ' + by[top] + ' times.</p>' : '') + (L.length ? '<h3 class="g3rem">Remember</h3><ul class="g3miss">' + L.map(function (q) { var t = Q.names[q.topic]; return '<li><b>' + t.charAt(0).toUpperCase() + t.slice(1) + ':</b> ' + q.why + '</li>'; }).join('') + '</ul>' : '<p>You didn’t miss one. Now do it with the ball coming at you.</p>') + '<p class="rva">+' + g.xp + ' XP.' + (g.up ? ' Level up: ' + esc(g.up) + '!' : '') + '</p>' + BPToday.line(key, k.good / k.n) + '<button class="d3go" data-d="knowit">Go again</button><div class="d3two"><button data-d="reps">' + G.repsT + '</button><button data-d="home">Done</button></div>');
      } });
    }
    /* every play picks up where the last one ended: innings to get out of, or trips around the bases */
    function many() { return Math.max(1, Math.round(me.n / 5)); }
    function straight() {
      var n = many(); club(Math.random() < .5 ? 'rac' : 'gee');
      begin({ solo: true, flow: true, pick: glove ? me.pick : 9, n: n, title: G.flowT, done: function (good) {
        var t = H[K.fTotal], c = H[K.fClean], all = H[K.rep] + 1, won = glove ? t <= n : t * 2 >= n, k = lv + (glove ? 'g' : 'b'), rate = glove ? t / n : t / n, best = (me.fl = me.fl || {})[k], first = best == null || (glove ? rate < best : rate > best); if (n > 1 && first) me.fl[k] = rate;
        var g = paid(Math.round(good * 10 / Math.max(10, all)), Math.min(10, all) + good * 3 + (glove ? c : t) * 2); snd.organ(won);
        sheet('<p class="d3k">' + G.flowT + '</p><h2>' + (glove ? t === 0 ? 'Not one run' : won ? 'You kept them close' : 'They got to you' : t === n ? 'You scored every time' : t ? 'You scored ' + (t === 1 ? 'once' : t + ' times') : 'Left without a run') + '</h2><div class="d3vs"><span class="' + (won ? 'w' : '') + '"><small>' + (glove ? 'Runs they scored' : 'Runs') + '</small><b>' + t + '</b><small>' + (glove ? 'in ' + n + (n === 1 ? ' inning' : ' innings') : 'in ' + n + (n === 1 ? ' trip' : ' trips')) + '</small></span><span><small>' + (glove ? 'Good plays' : 'Good reads') + '</small><b>' + good + '</b><small>of ' + all + '</small></span></div>' + (n > 1 && first && best != null ? '<p class="s3work"><b>Your best yet on ' + LV[lv] + '.</b></p>' : '') + habit() + '<p class="rva">+' + g.xp + ' XP. ' + lifetime() + (g.up ? ' Level up: ' + esc(g.up) + '!' : '') + '</p>' + BPToday.line(key, good / all) + '<button class="d3go" data-d="flow">Go again</button><div class="d3two"><button data-d="reps">' + G.repsT + '</button><button data-d="home">Done</button></div>');
      } });
    }
    /* one situation, over and over: the runners, the outs and where you are. A coach can send it as a link */
    var WHO = ['At bat', 'On first', 'On second', 'On third'], sent = '';
    function fixed() { var x = me.fix = me.fix || { m: 1, o: 1, s: 1 }; if (!glove && x.s && !(x.m & 1 << x.s - 1)) x.s = [0, 1, 2, 1, 3, 1, 2, 1][x.m]; return x; }
    function setIt() {
      var x = fixed(), b = function (n, t) { var on = x.m & 1 << n - 1; return '<button type="button" class="b' + n + '" data-d="fixb:' + n + '" aria-pressed="' + !!on + '" aria-label="Runner on ' + t + '"><i></i></button>'; }, who = [0, 1, 2, 3].filter(function (n) { return !n || x.m & 1 << n - 1; });
      sheet('<header class="lbh"><button type="button" class="lbx" data-d="home" aria-label="Back">' + BACK + '</button><div><h2>Set it up</h2><p>Pick it, then play it until you know it.</p></div></header><div class="g3set"><div class="g3bag">' + b(2, 'second') + b(3, 'third') + b(1, 'first') + '<i class="h"></i></div><div><p>Tap the bases to put runners on.</p>' + seg('fixo', [[0, 'No outs'], [1, '1 out'], [2, '2 outs']], x.o) + '</div></div>' +
        (glove ? '<p class="s3q">You play</p>' + seg('fixp', G.picks, me.pick) : who.length > 1 ? '<p class="s3q">You’re the runner</p>' + seg('fixs', who.map(function (n) { return [n, WHO[n]]; }), x.s) : '') +
        '<div class="s3row s3n"><span>How many plays</span><div><button type="button" data-d="fixn:-5" aria-label="Fewer plays"' + (me.n <= 5 ? ' disabled' : '') + '>–</button><b aria-live="polite">' + me.n + '</b><button type="button" data-d="fixn:5" aria-label="More plays"' + (me.n >= MOST ? ' disabled' : '') + '>+</button></div></div><button class="d3go" data-d="fixgo">Play it</button><button class="d3me" data-d="fixlink">' + (sent || 'Coaches: <u>send this one to your players</u>') + '</button>'); sent = '';
    }
    function playSet() {
      var x = fixed(), n = me.n; club(Math.random() < .5 ? 'rac' : 'gee');
      begin({ solo: true, fix: x, pick: glove ? me.pick : 9, n: n, title: 'Set it up', done: function (good, avg) {
        var g = paid(Math.round(good * 10 / Math.max(10, n)), Math.min(10, n) + good * 3); snd.organ(good / n >= .6);
        sheet('<p class="d3k">' + W.sit(x.m, x.o) + '</p><h2>' + W.grade(good / n) + '</h2><div class="d3vs"><span class="w"><small>Good plays</small><b>' + good + '</b><small>of ' + n + '</small></span><span><small>' + G.timeT + '</small><b>' + (avg ? avg.toFixed(2) : '–') + '</b><small>seconds</small></span></div>' + habit() + '<p class="rva">+' + g.xp + ' XP. ' + lifetime() + (g.up ? ' Level up: ' + esc(g.up) + '!' : '') + '</p>' + BPToday.line(key, good / n) + '<button class="d3go" data-d="fixgo">Go again</button><div class="d3two"><button data-d="set">Change it</button><button data-d="home">Done</button></div>');
      } });
    }
    function sendSet() {
      var x = fixed(), u = location.href.split('?')[0] + '?g=' + key + '&set=' + [x.m, x.o, glove ? me.pick : x.s, me.n].join('.'), say = W.sit(x.m, x.o) + (glove ? '' : ', ' + (x.s ? 'you’re ' + WHO[x.s].toLowerCase() : 'you’re at bat')), ok = function () { sent = 'Link copied. Paste it to your team.'; if (menu.querySelector('.g3set')) setIt(); };
      if (navigator.share && matchMedia('(pointer:coarse)').matches) return navigator.share({ title: G.title, text: G.title + ': ' + say, url: u }).catch(function () {});
      if (navigator.clipboard) return navigator.clipboard.writeText(u).then(ok, function () { prompt2(u); }); prompt2(u);
    }
    function prompt2(u) { var i = document.createElement('input'); i.className = 'g3url'; i.readOnly = true; i.value = u; i.setAttribute('aria-label', 'Link to this situation'); menu.querySelector('.d3box').appendChild(i); i.focus(); i.select(); }
    function fromLink() { // ?set=runners.outs.spot.plays
      var t = /^([0-7])\.([0-2])\.(\d)\.(\d\d?)$/.exec(new URLSearchParams(location.search).get('set') || ''); if (!t) return false; var p = +t[3]; if (!glove && p && !(t[1] & 1 << p - 1)) return false;
      me.fix = { m: +t[1], o: +t[2], s: glove ? 1 : Math.min(3, p) }; if (glove) me.pick = p; me.n = Math.max(5, Math.min(MOST, Math.round(t[4] / 5) * 5)); setIt(); return true;
    }
    function lifetime() { return me.reps ? me.reps.toLocaleString() + (me.reps === 1 ? ' play' : ' plays') + ' so far' + (me.top > 2 ? ', best streak ' + me.top : '') + '.' : ''; }

    /* ---------- a quick match: the same plays for both ---------- */
    function record(p) { var c = RO.rec(key, p.id); return c.w + c.l ? 'You’re ' + c.w + '-' + c.l + ' against ' + p.first : 'First time facing ' + p.first; }
    function bars(p) { return '<dl class="rvb">' + RO.stats.map(function (t) { return '<div><dt>' + t[1] + '</dt><dd><i style="width:' + p[t[0]] + '%"></i></dd><b>' + p[t[0]] + '</b></div>'; }).join('') + '</dl>'; }
    function meet(p) {
      foe = p; var t = RO.team(p.team); club(p.team); sheet('<div class="rvm s3rv" style="--rp:' + t.tp + ';--ra:' + t.ta + '"><div>' + RO.face(p.id) + '</div><div class="rvi"><p class="d3k">' + esc(t.name) + '</p><h2>' + esc(p.n) + '</h2>' + bars(p) + '</div></div><blockquote>“' + esc(say(p, 0)) + '”</blockquote><div class="s3row"><span>Plays each</span>' + seg('each', [[3, '3'], [5, '5'], [10, '10']], me.m) + '</div><p class="rva">' + (glove ? 'Every position is in it. ' : 'Every base is in it. ') + esc(p.first) + ' has ' + p[G.skill] + ' ' + G.stat.toLowerCase() + ', and that’s what counts here. ' + esc(record(p)) + '.</p><button class="d3go" data-d="match">' + G.race + esc(p.first) + '</button><div class="d3two s3three"><button data-d="quick">Someone else</button><button data-d="league">All 18</button><button data-d="home">Back</button></div>');
    }
    function say(p, k) { var L = G.say[k]; return L[RO.players.indexOf(p) % L.length]; } // what they say about this game, not about hitting
    function dots(a) { var h = ''; for (var i = 0; i < me.m; i++) h += '<i class="' + (i < a.length ? a[i] ? 'y' : 'n' : '') + '"></i>'; return h; }
    function sum(a) { return a.filter(Boolean).length; }
    function playMatch() {
      var p = foe, sd = 1 + Math.floor(Math.random() * 50000), all = [], his = [], avg2 = (glove ? 1.0 : 1.15) - p[G.skill] * .006; for (var i = 0; i < me.m; i++) all.push(!!E().d_rival(sd + i * 613, lv, p[G.skill]));
      function strip(t) { vs(RO.face(p.id) + '<b>' + sum(his) + '</b>'); ui.foe.className = 'd3foe on'; ui.foe.innerHTML = RO.face(p.id) + '<b>' + esc(p.first) + '</b><strong>' + sum(his) + '</strong><span class="rvd">' + dots(his) + '</span>' + (t ? '<small>' + t + '</small>' : ''); }
      begin({ pick: 9, n: me.m, seed: sd, title: 'Against ' + p.first, each: function () { his.push(all[his.length]); strip(his[his.length - 1] ? glove ? 'Made the play' : 'Good read' : glove ? 'Missed it' : 'Wrong read'); }, done: function (good, avg) {
        var h2 = sum(all), tie = good === h2, won = good > h2 || tie && avg > 0 && avg <= avg2, g = paid(Math.round(good * 10 / Math.max(5, me.m)), Math.min(10, me.m * 2) + good * 3 + (won ? 10 : 0)); RO.result(key, p.id, won, good); snd.organ(won); if (won) snd.roar(.9); var tt = glove ? ' throw' : ' read';
        sheet('<p class="d3k">' + (won ? 'Winner' : esc(p.first) + ' wins') + '</p><h2>' + (won ? tie ? 'By a quicker' + tt : 'You beat ' + esc(p.first) : tie ? 'Lost by a' + tt : 'Next time') + '</h2><div class="d3vs"><span class="' + (won ? 'w' : '') + '"><small>' + esc(last) + '</small><b>' + good + '</b><small>' + (avg ? sec(avg) + tt : 'No time') + '</small></span><span class="' + (won ? '' : 'w') + '">' + RO.face(p.id) + '<small>' + esc(p.first) + '</small><b>' + h2 + '</b><small>' + sec(avg2) + tt + '</small></span></div><blockquote>“' + esc(say(p, won ? 2 : 1)) + '”</blockquote>' + habit() + '<p class="rva">+' + g.xp + ' XP. ' + esc(record(p)) + '. You’ve beaten ' + beaten() + ' of 18.' + (g.up ? ' Level up: ' + esc(g.up) + '!' : '') + '</p>' + BPToday.line(key) + '<button class="d3go" data-d="quick">Next rival</button><div class="d3two"><button data-d="match">Rematch</button><button data-d="home">Done</button></div>');
      } }); strip(esc(say(p, 0)));
    }
    function beaten() { return RO.players.filter(function (x) { return RO.rec(key, x.id).w; }).length; }
    function league() {
      sheet('<header class="lbh"><button type="button" class="lbx" data-d="home" aria-label="Back">' + BACK + '</button><div><h2>The rivals</h2><p>Beat all 18.</p></div></header>' + RO.teams.map(function (t) { return '<h3 class="rvt" style="--rp:' + t.tp + ';--ra:' + t.ta + '"><span data-badge="' + t.id + '"></span>' + esc(t.name) + '</h3><div class="rvg" style="--rp:' + t.tp + ';--ra:' + t.ta + '">' + RO.players.filter(function (p) { return p.team === t.id; }).map(function (p) { var c = RO.rec(key, p.id); return '<button type="button" data-d="face:' + p.id + '" class="' + (c.w ? 'won' : '') + '">' + RO.face(p.id) + '<span><b>' + esc(p.n) + '</b><small>' + G.stat + ' ' + p[G.skill] + '</small></span><em>' + (c.w + c.l ? c.w + '-' + c.l : 'New') + '</em></button>'; }).join('') + '</div>'; }).join(''));
      menu.querySelectorAll('[data-badge]').forEach(function (s) { s.appendChild(RO.badge(s.dataset.badge)); });
    }
    /* ---------- the team lobby ---------- */
    function lobby() {
      var lv0 = lv; sheet('');
      lob = window.Lobby.open({ game: key, host: el, P: P, lv: lv, unit: G.unit, words: { turns: 'plays', Turns: 'Plays', tie: G.tie, same: 'Everyone gets the same plays', busy: 'Scores update after every play' }, kinds: [[key, G.repsT], [key + 'q', G.readsT, {}, 'right answers'], [key + 'k', 'Know it first', { turns: 'questions', Turns: 'Questions', same: 'Everyone gets the same questions', tie: 'Ties go to the longest streak.' }, 'right answers']], tap: function () { api.S.ctx(); }, snd: function (w) { snd.organ(w); if (w) snd.roar(.9); },
        box: function () { return menu.querySelector('.d3box'); }, show: function (h) { if (playing || menu.classList.contains('off') || !menu.querySelector('.d3box')) sheet(h); else menu.querySelector('.d3box').innerHTML = h; }, back: function () { lob.close(); lob = null; lv = api.G.lv = lv0; setup(); },
        board: function (r) { if (!playing || !ui.foe) return; vs(r.seats.filter(function (s) { return !s.me; }).sort(function (a, b) { return b.score - a.score; }).slice(0, 1).map(function (s) { return '<small>' + esc(s.n.split(' ')[0]) + '</small><b>' + s.score + '</b>'; })[0] || ''); ui.foe.className = 'd3foe on many'; ui.foe.innerHTML = r.seats.slice(0, 4).map(function (s) { return '<span class="' + (s.me ? 'me' : '') + '">' + esc(s.me ? 'You' : s.n.split(' ')[0]) + ' <b>' + s.score + '</b></span>'; }).join(''); },
        play: function (r, from, report) {
          lv = api.G.lv = r.lv; var had = from ? from.used : 0, sc = from ? from.score : 0, t0 = from ? from.tie : 0, used = 0, n = r.turns - had; club(r.seed % 2 ? 'rac' : 'gee'); report(sc, t0, had, false);
          function tie() { return Math.max(t0, H[K.avgN] ? Math.max(0, Math.min(560, Math.round(560 - H[K.avgT] * 250))) : 0); }
          if (r.game === key + 'k') return know({ n: n, pick: 9, seed: r.seed + had * 389, title: r.kind === 'week' ? 'Team Cup' : 'Team game', each: function () { report(sc + kn.good, Math.max(t0, kn.top), had + kn.i, false); }, done: function (k) { paid(Math.round(k.good * 5 / Math.max(5, n)), 5 + k.good); report(sc + k.good, Math.max(t0, k.top), r.turns, true); } });
          begin({ pick: 9, n: n, quick: r.game === key + 'q', seed: r.seed + had * 389, title: r.kind === 'week' ? 'Team Cup' : 'Team game', each: function () { used++; if (used < n) report(sc + H[K.good], tie(), had + used, false); }, done: function (good) { playing = false; paid(good * 10 / Math.max(5, n) | 0, 10 + good * 2); report(sc + good, tie(), r.turns, true); } });
        } });
    }

    /* ---------- the front page ---------- */
    function seg(k, opts, on) { return '<div class="d3seg s3seg n' + opts.length + '">' + opts.map(function (x) { return '<button type="button" data-d="' + k + ':' + x[0] + '" aria-pressed="' + (x[0] === on) + '">' + x[1] + '</button>'; }).join('') + '</div>'; }
    function setup() { BPToday.leave(); B.idle(key, true); lv = api.G.lv = lvMine; W.level(lv); eyeing = null;
      playing = false; mode = kn = null; E().d_hand(kit.game, me.left ? 1 : 0); E().d_menu(kit.game, G.mode); hud.innerHTML = ''; menu.className = 'd3m start';
      menu.innerHTML = '<button class="d3x d3back" data-d="quit" aria-label="Back to the arcade">' + BACK + '</button><h1>' + G.title + '</h1><div class="d3box d3home"><p class="s3q">' + G.q + '</p>' + seg('pick', G.picks, me.pick) + B.levels(DEF[key], lv) +
        '<div class="s3row s3n"><span>How many plays</span><div><button type="button" data-d="less" aria-label="Fewer plays">–</button><b aria-live="polite"></b><button type="button" data-d="more" aria-label="More plays">+</button></div></div>' +
        '<button class="d3go" data-d="reps">' + G.repsT + '<small>' + G.repsS + '</small></button><div class="d3two g3pair"><button data-d="knowit"><b>Know it first</b><small>Before the pitch</small></button><button data-d="reads"><b>' + G.readsT + '</b><small></small></button><button data-d="flow"><b>' + G.flowT + '</b><small></small></button></div><div class="d3two"><button data-d="quick"><b>' + (glove ? 'Play' : 'Race') + ' a rival</b><small>' + beaten() + ' of 18 beaten</small></button><button data-d="lobby"><b>Team Lobby</b><small>Play for prizes</small></button></div><button class="d3me" data-d="set">Want one situation? <u>Set it up</u></button><div class="g3me"><button class="d3me" data-d="mine">Number ' + self.no + (glove ? me.left ? ', lefty' : ', righty' : '') + ' <u>Change</u></button><button class="d3me" data-d="how">How to play <u>Show me</u></button></div>' + (me.reps ? '<button class="d3me s3life" data-d="report">' + lifetime() + ' <u>' + (glove ? 'Your plays' : 'Your reads') + '</u></button>' : '') + '</div>'; amount(0);
    }
    function amount(by) {
      me.n = Math.max(5, Math.min(MOST, me.n + by)); if (by) store(me); var s = me.n * G.per, t = Math.max(1, Math.round(s / 60)), q = menu.querySelector.bind(menu); q('.s3n b').textContent = me.n; q('[data-d=less]').disabled = me.n <= 5; q('[data-d=more]').disabled = me.n >= MOST; q('[data-d=reads] small').textContent = 'About ' + t + ' min'; s = many(); q('[data-d=flow] small').textContent = s + (glove ? s === 1 ? ' inning' : ' innings' : s === 1 ? ' trip' : ' trips');
    }
    function dressing() { sheet(self.html(glove ? '<div class="d3row"><span>Throws</span>' + seg('hand', [[0, 'Right'], [1, 'Left']], me.left ? 1 : 0) + '</div>' : '')); E().d_hand(kit.game, me.left ? 1 : 0); E().d_menu(kit.game, G.mode); }
    function repaint() { if (draw && cap) draw.picture('me', B.jersey(look, self.no, last, cap)); dressing(); }
    function how() { sheet('<header class="lbh"><button type="button" class="lbx" data-d="home" aria-label="Back">' + BACK + '</button><div><h2>How to play</h2></div></header><ol class="g3how">' + W.how(glove).map(function (l) { return '<li>' + l + '</li>'; }).join('') + '</ol><button class="d3go" data-d="reps">Start</button>'); }
    el.addEventListener('click', function (ev) {
      var l = ev.target.closest('[data-a^="lv:"]'); if (l && draw) return level(+l.dataset.a.slice(3)); var b = ev.target.closest('[data-d]'); if (!b || !draw && b.dataset.d !== 'quit' && b.dataset.d !== 'retry') return; var d = b.dataset.d.split(':'), v = +d[1]; api.S.ctx(); if (playing && !kn) b.blur(); // or the space bar would press it again
      var does = { quit: quit, retry: go, stop: function () { if (lob) { lob.close(); lob = null; } setup(); }, mute: function () { api.S.setMuted(!api.S.muted); mute(); }, ready: function () { E().d_ready(kit.game); }, nextrep: nextRep, how: how, report: report, watch: function () { redo(1); }, redo: function () { redo(2); }, skip: function () { E().d_skip(kit.game); },
        reps: function () { practice(false); }, reads: function () { practice(true); }, flow: straight, set: setIt, fixgo: playSet, fixlink: sendSet, fixb: function () { var x = fixed(); x.m ^= 1 << v - 1; if (!glove && x.m & 1 << v - 1) x.s = v; fixed(); store(me); setIt(); }, fixo: function () { fixed().o = v; store(me); setIt(); }, fixs: function () { fixed().s = v; store(me); setIt(); }, fixp: function () { me.pick = v; store(me); setIt(); }, fixn: function () { me.n = Math.max(5, Math.min(MOST, me.n + v)); store(me); setIt(); }, knowit: knowIt, mine: dressing, myno: function () { self.number(v); repaint(); }, myskin: function () { self.tone(v); repaint(); }, hand: function () { me.left = v; store(me); dressing(); }, know: function () { answer(v); }, asknext: onAsk, quick: function () { meet(RO.random({ not: foe && foe.id, by: G.skill })); }, face: function () { meet(RO.get(d[1])); }, match: playMatch, league: league, lobby: lobby, home: setup, pick: function () { me.pick = v; store(me); setup(); }, each: function () { me.m = v; store(me); meet(foe); }, more: function () { amount(5); }, less: function () { amount(-5); } }[d[0]]; if (does) does();
    });

    function go() {
      var src = !Z.logo || Z.logo === 'TEAMLOGO' ? api.IMG + 'team-logo.png' : Z.logo, loaded = B.loader(menu, look, src);
      var fonts = document.fonts ? Promise.race([Promise.all(['800 40px "Barlow Condensed"', 'italic 800 40px "Barlow Condensed"', '700 40px "Barlow Condensed"', '40px Lobster'].map(function (f) { return document.fonts.load(f); })).catch(function () {}), new Promise(function (r) { setTimeout(r, 2500); })]) : 0;
      var art = ['skin1', 'skin2', 'cloth', 'bits', 'grass', 'fans'];
      Promise.all([load(), B.picture(src), fonts].concat(art.map(function (n) { return B.art(n); }))).then(function (r) {
        if (gone || !api.alive(tok)) return leave(); if (draw) return; logo = r[1]; var pic = {}, i; art.forEach(function (n, i) { if (!r[3 + i]) throw new Error(n); pic[n] = r[3 + i]; });
        var lc = B.canvas(256, 256); if (logo) { var k = 246 / Math.max(logo.width, logo.height); lc.getContext('2d').drawImage(logo, 128 - logo.width * k / 2, 128 - logo.height * k / 2, logo.width * k, logo.height * k); }
        var tiny = B.canvas(4, 4), up = look.name.toUpperCase(), pics = { logo: lc, them: lc, me: B.jersey(look, self.no, last, cap = lc), coach: B.jersey(look, 42, 'Coach', lc), bat: tiny, fans: B.crowd(look, pic.fans, window.S3Park.wardrobe(look)), skin1: pic.skin1, skin2: pic.skin2, cloth: pic.cloth, bits: pic.bits, grass: pic.grass, wall: B.wall(look, logo, G.wall), led: B.ribbon(look, G.led.concat([up])), sign: B.sign(look, logo), screen: B.board(look, logo, { big: G.title.toUpperCase(), sub: up }) };
        // our side: teammates in the field, or on the bases with you
        for (i = 0; i < 6; i++) pics['man' + i] = glove ? B.jersey(look, [18, 24, 3, 11, 5, 33][i], look.short, lc) : tiny; for (i = 0; i < 4; i++) pics['run' + i] = glove ? tiny : B.jersey(look, [12, 9, 27, 15][i], look.short, lc);
        draw = stage.draw({ assets: kit.mesh, ground: window.S3Field.ground, shaders: window.S3Park.shaders, keep: !!window.__keep, pics: pics }); size(); club(Math.random() < .5 ? 'rac' : 'gee'); E().d_menu(kit.game, G.mode); advance(.001); // builds the picture behind the loading screen
        loaded(function () { if (gone || !draw) return; setup(); var T = BPToday.day(key), n0 = me.n; if (T) { me.n = T.n; if (T.drill === 'fix') fixIt(); else if (T.drill === 'work') workOn(T.w); else if (T.drill === 'knowit') knowIt(); else practice(T.drill === 'reads', T.set); me.n = n0; } else fromLink(); prev = performance.now(); raf = requestAnimationFrame(tick);
        window.__dm = { kit: kit, draw: draw, state: state, K: K, advance: advance, coach: W, hold: function () { cancelAnimationFrame(raf); el.dataset.fixed = 1; }, auto: function (ms) { if (ms) el.dataset.auto = 1; else delete el.dataset.auto; E().d_auto(kit.game, ms); }, press: press, begin: begin, get H() { return H; } }; });
      }).catch(sorry);
    }
    go();
  }

  var DEF = {
    glove3: { name: 'Gold Glove', icon: 'glove', blurb: 'Play any spot in the infield or outfield. Know the situation, field it clean, and throw to the right base.', unit: 'good plays', lv: ['Slower grounders. A ring shows the best spot to field it.', 'More hops and quicker runners.', 'Bad hops, hard grounders, and no ring.', 'Fast runners, quick decisions, no help.'] },
    bases3: { name: 'Run the Bases', icon: 'bases', blurb: 'You’re the runner. Read the ball off the bat, watch your coach, and take the right base.', unit: 'good reads', lv: ['A map, a coach who calls it out, and you slide by yourself.', 'Better arms. You time the slide.', 'No map. Watch your coach’s arms.', 'Strong arms, quick fielders, no help.'] }
  };
  window.FX_EXTRA = window.FX_EXTRA || {};
  Object.keys(DEF).forEach(function (k) { window.FX_EXTRA[k] = { menu: true, def: DEF[k], run: function (api, lv) { visit(k, api, lv); } }; if (new RegExp('[?&]g=' + k + '\\b').test(location.search)) B.warm(load); });
})();
