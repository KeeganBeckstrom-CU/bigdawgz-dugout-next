/* Basepaths Arcade: the new versions of four games, side by side with the old ones.
   Home Run Derby, Steal or Stay, Ace and Gold Glove. They plug into fx.js through window.FX_EXTRA
   (load this file before fx.js) under their own keys, so old high scores are never touched.
   The rules (ball flight, races to the bag, hitters' memories, hops) are written in Blood and run
   from arcade.wasm. The source is in the repo's blood/ folder. This file is the picture and the buttons. */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- the Blood module ---------- */
  var B = null, OUT = 0, MEM = 0, loading = null, N = 400;
  function load() {
    if (loading) return loading;
    var m = document.querySelector('meta[name="bp-build"]');
    loading = fetch('../assets/arcade/arcade.wasm?b=' + (m ? m.content : '')).then(function (r) { if (!r.ok) throw new Error('arcade.wasm ' + r.status); return r.arrayBuffer(); })
      .then(function (b) { return WebAssembly.instantiate(b, {}); })
      .then(function (r) { var e = r.instance.exports; if (e.__wasm_call_ctors) e.__wasm_call_ctors(); OUT = e.blood_alloc(N * 8, 16) >>> 0; MEM = e.blood_alloc(48, 16) >>> 0; if (!OUT || !MEM) throw new Error('no memory'); B = e; });
    loading.catch(function () { loading = null; });
    return loading;
  }
  function nums(p, n) { return Array.prototype.slice.call(new Float64Array(B.memory.buffer, p, n)); }
  function withMem(m, f) { new Float64Array(B.memory.buffer, MEM, 6).set(m); return f(MEM, 6); }
  var rules = {
    contact: function (early, dx, dy, win, reach, mph) { B.a_contact(early, dx, dy, win, reach, mph, OUT, 3); var a = nums(OUT, 3); return { ev: a[0], la: a[1], spray: a[2] }; },
    flight: function (h) { var n = 90, feet = B.a_flight(h.ev, h.la, h.spray, OUT, n * 4), a = nums(OUT, n * 4), o = []; for (var i = 0; i < n; i++) o.push({ x: a[i * 4], y: a[i * 4 + 1], z: a[i * 4 + 2], t: a[i * 4 + 3] }); return { feet: feet, pts: o }; },
    homer: function (feet, tgt, fire) { return B.a_homer(feet, tgt ? 1 : 0, fire ? 1 : 0); },
    steal: function (lead, jump, slide, del, pop, sp) { return B.a_steal(lead, jump, slide, del, pop, sp); },
    back: function (lead, react, thr) { return B.a_back(lead, react, thr); },
    remember: function (m, p, r, c) { withMem(m, function (a, n) { B.a_remember(a, n, p, r, c); }); return nums(MEM, 6); },
    expects: function (m, p) { return withMem(m, function (a, n) { return B.a_expects(a, n, p); }); },
    swing: function (m, p, r, c, b, s, lv) { return withMem(m, function (a, n) { return B.a_swing(a, n, p, r, c, b, s, lv); }); },
    touch: function (m, p, r, c, lv) { return withMem(m, function (a, n) { return B.a_touch(a, n, p, r, c, lv); }); },
    hit: function (m, p, r, c, lv) { return withMem(m, function (a, n) { return B.a_hit(a, n, p, r, c, lv); }); },
    grounder: function (aim, spot, turn, hops) { var n = 60; B.a_grounder(aim, spot, turn, hops, OUT, n * 3); var a = nums(OUT, n * 3), o = []; for (var i = 0; i < n; i++) o.push({ x: a[i * 3], y: a[i * 3 + 1], h: a[i * 3 + 2] }); return o; },
    fielded: function (at, ball, reach, dive) { return B.a_fielded(at, ball, reach, dive); },
    base: function (r, o, inf) { return B.a_base(r[0] ? 1 : 0, r[1] ? 1 : 0, r[2] ? 1 : 0, o, inf ? 1 : 0); },
    relay: function (late, dove, lv) { return B.a_relay(late, dove ? 1 : 0, lv); }
  };

  /* ---------- helpers ---------- */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function at(e, x, y) { e.style.left = x + '%'; e.style.top = y + '%'; }
  function show(e, on) { e.style.display = on ? 'block' : 'none'; }
  /* a painted player standing at x,y (feet), w% of the scene wide; the image keeps one height when the pose changes */
  var WIDE = { 'p-set.png': 131, 'p-kick.png': 165, 'p-release.png': 278, 'opp-p-set.png': 131, 'opp-p-kick.png': 165, 'opp-p-release.png': 278 };
  function player(api, parent, src, x, y, w, alt) {
    var s = api.el('div', 'sp nxp', '<img src="' + api.FX + src + '" alt="' + (alt || '') + '">'), base = WIDE[src] || 1;
    s.style.width = w + '%'; at(s, x, y); parent.appendChild(s);
    s.set = function (n) { s.firstChild.src = api.FX + n; s.style.width = (w * (WIDE[n] || base) / base) + '%'; };
    s.turn = function (left) { s.firstChild.style.transform = left ? 'scaleX(-1)' : ''; };
    return s;
  }
  var RB = { 'rb-stance.png': [202, 125], 'rb-load.png': [269, 193], 'rb-contact.png': [363, 104], 'rb-finish.png': [250, 156] };
  function hitter(api, parent, hx, feetY, bw, alt) {
    var r = api.el('div', 'rig nxrig', '<img src="' + api.FX + 'rb-stance.png" alt="' + alt + '">');
    r.set = function (src) { var f = RB[src]; r.style.width = (bw * f[0] / 202) + '%'; r.style.left = (hx - bw * f[1] / 202) + '%'; r.style.top = feetY + '%'; r.firstChild.src = api.FX + src; };
    r.set('rb-stance.png'); parent.appendChild(r); return r;
  }
  /* run f(progress 0..1, seconds) every frame for ms; rejects nothing, just stops when the game does */
  function tween(api, G, ms, f) {
    var tok = G.tok;
    return new Promise(function (res) {
      var t0 = performance.now();
      (function step(ts) {
        if (!api.alive(tok) || api.G !== G) return;
        var p = clamp((performance.now() - t0) / ms, 0, 1); f(p, p * ms / 1000);
        if (p < 1) requestAnimationFrame(step); else res();
      })();
    });
  }
  function arcTo(api, G, ball, a, b, h, s0, s1, ms) { show(ball, true); return tween(api, G, ms, function (t) { at(ball, lerp(a[0], b[0], t), lerp(a[1], b[1], t) - h * 4 * t * (1 - t)); ball.style.transform = 'translate(-50%,-50%) scale(' + lerp(s0, s1, t) + ')'; }); }
  function dust(api, parent, x, y, n) { for (var i = 0; i < n; i++) { var d = api.el('i', 'nxdust'); at(d, x + api.R(-5, 5), y + api.R(-1.5, .5)); d.style.setProperty('--dx', api.R(-40, 40) + 'px'); d.style.setProperty('--dy', api.R(-34, -6) + 'px'); parent.appendChild(d); (function (d) { setTimeout(function () { d.remove(); }, 900); })(d); } }
  function hudBox(items, chips) { return '<div class="sbx">' + items.map(function (i) { return '<span class="k"><small>' + i[0] + '</small>' + (i[2] ? i[1] : '<b>' + i[1] + '</b>') + '</span>'; }).join('') + '</div><div class="chipz">' + chips.map(function (c) { return '<span class="' + (c[1] || '') + '">' + c[0] + '</span>'; }).join('') + '</div>'; }
  /* a button that answers the moment a finger lands, not when it lifts */
  function press(b, f) { b.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); if (!b.disabled) f(); }); b.addEventListener('click', function (e) { e.stopPropagation(); if (e.detail === 0 && !b.disabled) f(); }); }
  function buzz(n) { try { if (navigator.vibrate) navigator.vibrate(n); } catch (e) {} }
  function bigGo(api, G, label, f) { G.ctrl.innerHTML = '<button class="bigbtn wood" id="nx">' + label + '</button>'; document.getElementById('nx').onclick = f; }

  /* =========================================================
     HOME RUN DERBY
     ========================================================= */
  /* feet from home -> % of the overhead painting; the painting is drawn a little small, so 1.15 real feet to one of its feet */
  function fpt(x, y) { x /= 1.15; y /= 1.15; return { x: 50 + .509 * x, y: 72.5 - .0545 * x - .202 * y }; }
  function wallY(x) { return 36.5 + .0022 * (x - 50) * (x - 50); }
  var TARGETS = [
    { n: 'snack stand', x: 27.5, y: 32.5, bx: 27, by: 33.5, how: 'Swing a hair early to pull it there.' },
    { n: 'scoreboard', x: 51, y: 30, bx: 50.3, by: 30.5, how: 'Swing right on time to hit it there.' },
    { n: 'statue', x: 69, y: 34.5, bx: 85, by: 35, how: 'Swing a hair late to send it there.' }];
  var ZN = { x: 51, y: 69, w: 9.5, h: 5.6 };
  function ghostGet(lv) { try { return JSON.parse(localStorage.getItem('bp-derby-ghost') || '{}')[lv] || null; } catch (e) { return null; } }
  function ghostPut(lv, g) { try { var a = JSON.parse(localStorage.getItem('bp-derby-ghost') || '{}'); a[lv] = g; localStorage.setItem('bp-derby-ghost', JSON.stringify(a)); } catch (e) {} }

  function derby(api, lv) {
    var G = api.G, tok = G.tok, S = api.S, sfx = api.sfx, R = api.R, el = api.el;
    var st = api.stage('bg-bat.jpg');
    var maxOuts = [10, 8, 7, 3][lv], outs = 0, hr = 0, pts = 0, longest = 0, streak = 0, fire = false, n = 0, log = [], ghost = ghostGet(lv), aimed = false;
    var win = [.26, .2, .155, .125][lv], reach = [2.7, 2.3, 1.9, 1.6][lv];
    var bat = el('div', 'batcam'); st.insertBefore(bat, G.hud);
    var bring = el('div', 'nxring'); bat.appendChild(bring);
    var pitcher = player(api, bat, 'opp-p-set.png', 49.5, 52.8, 7.5, 'Pitcher');
    var zone = el('div', 'nxzone'); zone.style.cssText = 'left:' + (ZN.x - ZN.w) + '%;top:' + (ZN.y - ZN.h) + '%;width:' + ZN.w * 2 + '%;height:' + ZN.h * 2 + '%'; bat.appendChild(zone);
    var spot = el('div', 'nxspot'); bat.appendChild(spot); show(spot, false);
    var rig = hitter(api, bat, 19.5, 85.5, 31, 'You, in the box');
    var ball = el('div', 'ball spin'); bat.appendChild(ball); show(ball, false);
    var pci = el('div', 'nxpci', '<i></i>'); bat.appendChild(pci);
    var flash = el('div', 'flash'); bat.appendChild(flash);
    var cam = el('div', 'fieldcam', '<div class="fworld nxworld"><img class="parkimg" src="' + api.IMG + 'park.jpg" alt="The whole field"></div><div class="statcard"></div>'); st.insertBefore(cam, G.hud);
    var fw = cam.firstChild, sc = cam.lastChild, fring = el('div', 'nxring'), fsh = el('div', 'shadow'), gball = el('div', 'ball nxghost'), fball = el('div', 'ball');
    fsh.style.cssText += ';width:2.4%;height:1%'; [fring, fsh, gball, fball].forEach(function (e) { fw.appendChild(e); });

    var aim = { x: ZN.x, y: ZN.y }, tgt = TARGETS[1], live = false, busy = false, t0 = 0, dur = 0, kind = '', mph = 0, end = null, path = null, inZone = true;
    function hud() {
      var gp = ghost ? (ghost.log[Math.min(n, ghost.log.length) - 1] || [0])[0] : 0, d = pts - gp;
      G.hud.innerHTML = hudBox([['Points', pts], ['HR', hr], maxOuts > 5 ? ['Outs', outs + '/' + maxOuts] : ['Outs', api.dots(outs, maxOuts, 'o'), 1]],
        [fire ? ['On fire! 2×', 'nxhot'] : ['Streak ' + streak + ' of 3', '']].concat(ghost ? [['Ghost ' + gp + (n ? ' · ' + (d > 0 ? 'up ' + d : d < 0 ? 'down ' + -d : 'tied') : ''), 'nxgh']] : [['Longest ' + longest + ' ft', '']]));
    }
    function setAim(x, y) { aim.x = clamp(x, ZN.x - 17, ZN.x + 17); aim.y = clamp(y, ZN.y - 14, ZN.y + 12); at(pci, aim.x, aim.y); }
    function light() { tgt = api.pick(TARGETS); at(bring, tgt.bx, tgt.by); at(fring, tgt.x, tgt.y); }
    pci.style.width = reach * 7.5 + '%';
    setAim(aim.x, aim.y); light(); hud();

    /* slide anywhere: the bat moves with the finger, so the finger never covers the ball */
    var last = null;
    st.addEventListener('pointerdown', function (e) { if (e.target.closest('button')) return; last = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
    st.addEventListener('pointermove', function (e) {
      if (G.over || e.target.closest('button') && !last) return;
      var r = st.getBoundingClientRect();
      if (e.pointerType === 'mouse') { aimed = true; return setAim((e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100); }
      if (!last || last.id !== e.pointerId) return;
      aimed = true; setAim(aim.x + (e.clientX - last.x) / r.width * 125, aim.y + (e.clientY - last.y) / r.height * 125); last.x = e.clientX; last.y = e.clientY;
    });
    function lift(e) { if (last && last.id === e.pointerId) last = null; }
    st.addEventListener('pointerup', lift); st.addEventListener('pointercancel', lift);
    G.ctrl.innerHTML = '<button class="bigbtn" id="act">Pitch!</button>';
    var act = document.getElementById('act'); press(act, function () { if (live) swing(); else pitch(); });
    st.tabIndex = -1;
    st.addEventListener('keydown', function (e) { var k = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -1.3], ArrowDown: [0, 1.3] }[e.key]; if (k) { e.preventDefault(); aimed = true; setAim(aim.x + k[0], aim.y + k[1]); } });

    api.coach('<b>Slide your finger</b> anywhere to aim the bat, then tap <b>SWING!</b> when the ball gets to you. Hit the glowing target for bonus points.' + (ghost ? ' You’re racing the ghost of your best round.' : ''), '', 6000);
    api.crowd(3, .08);

    async function pitch() {
      if (live || busy || G.over) return; busy = true; api.coachOff(); act.disabled = true; act.textContent = 'Wait…';
      kind = api.pick(lv >= 2 ? ['Fastball', 'Fastball', 'Changeup', 'Curveball'] : ['Fastball', 'Fastball', 'Changeup']);
      mph = api.RI.apply(null, { Fastball: [56, 64], Changeup: [45, 50], Curveball: [46, 51] }[kind]) + lv * 2;
      inZone = Math.random() < [.86, .78, .68, .62][lv];
      var spread = [.55, .8, .92, .95][lv], x = ZN.x + R(-1, 1) * ZN.w * spread, y = ZN.y + R(-1, 1) * ZN.h * spread;
      if (!inZone) { var side = api.pick(kind === 'Curveball' ? ['lo', 'away'] : ['hi', 'lo', 'away']); if (side === 'away') x = ZN.x + ZN.w * 1.75; else y = ZN.y + ZN.h * (side === 'hi' ? -2 : 1.95); }
      end = { x: x, y: y };
      path = function (t) { var s = .2 / (1 - .8 * t), w = (s - .2) / .8, bx = lerp(51.6, x, w), by = lerp(45.2, y, w); if (kind === 'Curveball') by -= Math.sin(w * Math.PI) * 5; return { x: bx, y: by, s: s * 1.55 }; };
      if (lv === 0) api.callout(kind, '', 'coming');
      if (lv === 0) { at(spot, x, y); show(spot, true); spot.className = 'nxspot' + (inZone ? '' : ' off'); }
      await api.wait(lv === 0 ? 700 : 320); if (!api.alive(tok)) return;
      pitcher.set('opp-p-kick.png'); await api.wait(520); if (!api.alive(tok)) return;
      pitcher.set('opp-p-release.png'); rig.set('rb-load.png'); if (lv === 1) api.callout(kind, '');
      dur = 46 / (mph * 1.467) * [2.5, 2.2, 1.8, 1.55][lv];
      ball.style.setProperty('--spin', (kind === 'Fastball' ? 80 : 200) + 'ms');
      live = true; act.disabled = false; act.textContent = 'SWING!'; t0 = performance.now();
      G.timers.push(setTimeout(function () { pitcher.set('opp-p-set.png'); }, 600));
      (function step() {
        if (!live || !api.alive(tok)) return; var t = (performance.now() - t0) / 1000 / dur;
        if (t > 1.08) return take();
        var p = path(Math.min(1.04, t)); show(ball, true); at(ball, p.x, p.y); ball.style.transform = 'translate(-50%,-50%) scale(' + p.s + ')'; requestAnimationFrame(step);
      })();
    }
    function clear() { live = false; show(ball, false); show(spot, false); act.disabled = true; act.textContent = '…'; }
    function out() { outs++; streak = 0; if (fire) { fire = false; rig.classList.remove('nxonfire'); } }
    function take() {
      clear(); rig.set('rb-stance.png'); sfx.pop();
      if (!inZone) { sfx.good(); api.callout('BALL', 'gold', 'Good take!'); api.coach('Good eye. <b>Great hitters swing at strikes.</b>', 'good'); api.learn('Take pitches out of the zone. Only swing at strikes.'); return next(900); }
      if (lv >= 2) { out(); log.push([pts]); n++; sfx.bad(); api.callout('STRIKE!', 'bad', 'Called strike · out'); api.coach('That was a strike. On ' + api.LVN[lv] + ', <b>a strike you take is an out</b>.', 'bad'); }
      else { api.callout('STRIKE!', 'bad', 'Called'); api.coach('Right over the plate. Get the bat there early and swing.', 'bad'); }
      next(1000);
    }
    async function swing() {
      if (!live) return;
      var late = (performance.now() - t0) / 1000 - dur * .96, r = st.getBoundingClientRect(), bw = r.width * .042 * 1.5;
      var dx = (aim.x - end.x) / 100 * r.width / bw, dy = (aim.y - end.y) / 100 * r.height / bw;
      clear(); n++;
      rig.set('rb-contact.png'); G.timers.push(setTimeout(function () { rig.set('rb-finish.png'); }, 140)); S.tone(300, .18, 'sine', .05, 0, 120);
      var h = rules.contact(late, dx, dy, win, reach, mph);
      if (!h.ev) {
        out(); log.push([pts]); sfx.bad(); var off = Math.abs(late) >= win, el2 = late < 0 ? 'early' : 'late';
        api.callout(!inZone ? 'CHASED!' : 'SWING AND A MISS', 'bad', off ? (late < 0 ? 'Too early' : 'Too late') : 'The bat was ' + (Math.abs(dy) > Math.abs(dx) ? (dy > 0 ? 'under it' : 'over it') : 'off to the side'));
        api.coach(!inZone ? 'That one was out of the zone. <b>Let it go</b> and make the pitcher throw a strike.' : off ? (el2 === 'early' && kind === 'Changeup' ? 'You were way early on a <b>changeup</b>. It’s slower: let it travel.' : 'Your timing was ' + el2 + '. ' + (el2 === 'late' ? 'Start your swing sooner.' : 'Wait a hair longer.')) : 'Good timing, but the bat missed the spot. <b>Slide it to the ball</b> before you swing.', 'bad', 3800);
        api.learn(!inZone ? 'Chasing a ball out of the zone gives the pitcher an easy out.' : kind === 'Changeup' && el2 === 'early' && off ? 'A changeup looks like a fastball but comes in slower. Wait on it.' : 'Watch the ball all the way to the bat.');
        return next(1100);
      }
      at(flash, end.x, end.y); flash.classList.remove('on'); void flash.offsetWidth; flash.classList.add('on'); sfx.crack(); buzz(30); api.crowd(1.2, .12);
      await api.wait(150); if (!api.alive(tok)) return;
      await flyOut(h, late);
    }
    function follow(p, z, s) { if (reduce) return; var tx = clamp(50 - p.x * s, 100 - 100 * s, 0), ty = clamp(44 - (p.y - z * .1) * s, 100 - 100 * s, 0); fw.style.transform = 'translate(' + tx + '%,' + ty + '%) scale(' + s + ')'; }
    async function flyOut(h, late) {
      var f = rules.flight(h), P = f.pts, T = P[P.length - 1].t, foul = Math.abs(h.spray) > 45, over = -1;
      for (var i = 1; i < P.length && !foul; i++) { var q = fpt(P[i].x, P[i].y); if (q.y < wallY(q.x)) { if (P[i].z > 7) over = i; break; } }
      var isHR = over >= 0, wall = !isHR && i < P.length && !foul, stopAt = wall ? P[i].t : T, land = fpt(P[P.length - 1].x, P[P.length - 1].y);
      var hit = isHR && Math.abs(land.x - tgt.x) < 6.5, feet = Math.round(f.feet), big = isHR && (feet >= 245 || hit);
      var gh = ghost && ghost.log[n - 1] && ghost.log[n - 1][1] ? rules.flight({ ev: ghost.log[n - 1][1], la: ghost.log[n - 1][2], spray: ghost.log[n - 1][3] }).pts : null;
      sc.className = 'statcard'; cam.classList.add('on'); st.classList.add('fieldon'); show(fball, true); show(fsh, true); show(gball, !!gh); fball.classList.toggle('nxfireball', fire);
      function pos(A, t) { var k = 0; while (k < A.length - 2 && A[k + 1].t < t) k++; var a = A[k], b = A[k + 1], u = clamp((t - a.t) / Math.max(.001, b.t - a.t), 0, 1); return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), z: lerp(a.z, b.z, u) }; }
      if (isHR) G.timers.push(setTimeout(function () { if (api.alive(tok)) api.crowd(3, .3); }, T * 450));
      await new Promise(function (res) {
        var t = 0, prev = performance.now(), nt = 0;
        (function step() {
          if (!api.alive(tok)) return; var now = performance.now(), dt = Math.min(.05, (now - prev) / 1000); prev = now;
          var slow = big && !reduce && t > T * .62 && t < T * .97; st.classList.toggle('nxslow', slow);
          t += dt * (slow ? .42 : 1.35); var p = pos(P, Math.min(t, stopAt)), g = fpt(p.x, p.y);
          at(fsh, g.x, g.y); at(fball, g.x, g.y - p.z * .2); fball.style.transform = 'translate(-50%,-50%) scale(' + (1 + p.z / 45) + ')';
          if (gh) { var q2 = pos(gh, t), g2 = fpt(q2.x, q2.y); at(gball, g2.x, g2.y - q2.z * .2); }
          follow(g, p.z * 2, slow ? 2.5 : lerp(2.1, 1.65, clamp(t / T, 0, 1)));
          if ((nt += dt) > .035) { nt = 0; var tr = el('i', 'trail' + (fire ? ' hot' : '')); at(tr, g.x, g.y - p.z * .2); fw.appendChild(tr); setTimeout(function () { tr.remove(); }, 520); }
          if (t < stopAt) requestAnimationFrame(step); else res();
        })();
      });
      if (!api.alive(tok)) return; st.classList.remove('nxslow'); show(gball, false);
      var res, tip, la = Math.round(h.la), got = 0, wasFire = fire;
      if (isHR) {
        got = rules.homer(feet, hit, fire); pts += got; hr++; streak++; longest = Math.max(longest, feet); show(fball, false); show(fsh, false);
        res = hit ? 'BULLSEYE!' : 'HOME RUN!'; tip = hit ? 'Off the <b>' + tgt.n + '</b>! That’s 15 bonus points.' : la >= 20 && la <= 35 ? 'That’s the sweet spot: <b>' + la + '°</b> with a hard swing.' : 'Got enough of it!';
        api.fireworks(fw, land.x, Math.min(land.y, wallY(land.x) - 2), 36); if (hit) api.fireworks(fw, tgt.x, tgt.y, 40); sfx.cheer(); buzz([30, 40, 60]);
        if (streak === 3) { fire = true; rig.classList.add('nxonfire'); tip = 'Three in a row. <b>Your bat is on fire!</b> Homers count double until you miss one.'; }
        api.learn('Home runs come from hitting the ball square, with the barrel just under the middle.');
      } else {
        out();
        if (foul) { res = 'FOUL BALL'; tip = 'You were ' + (late < 0 ? 'early and pulled it foul.' : 'late and pushed it foul.') + ' Only homers count here.'; }
        else if (wall) { res = 'OFF THE WALL!'; tip = 'So close! Square it up a little better and it’s gone.'; }
        else if (la <= 10) { res = 'GROUND BALL'; tip = 'The bat was <b>on top</b> of the ball. Slide it down a touch.'; api.learn('Hit the top of the ball and it goes down. Ground balls can’t leave the park.'); }
        else if (la > 45) { res = 'POP-UP'; tip = 'The bat was <b>too far under</b> the ball. Slide it up a touch.'; api.learn('Get too far under the ball and it goes up, not out.'); }
        else { res = 'FLY BALL'; tip = Math.abs(late) > win * .45 ? 'Good spot, but you were <b>' + (late < 0 ? 'early' : 'late') + '</b>. Better timing makes it go farther.' : 'Good timing. Put the <b>middle of the bat</b> on it for more power.'; }
      }
      log.push([pts, h.ev, h.la, h.spray]);
      api.callout(res, isHR ? 'gold' : 'bad', isHR ? feet + ' ft · +' + got + (wasFire ? ' (2×)' : '') : foul ? '' : feet + ' ft');
      sc.innerHTML = '<div><small>Exit velo</small><b>' + Math.round(h.ev) + '<i>mph</i></b></div><div><small>Launch</small><b>' + la + '<i>°</i></b></div><div><small>Distance</small><b>' + (foul ? '—' : feet) + '<i>ft</i></b></div>'; sc.className = 'statcard on';
      hud(); api.coach(tip, isHR ? 'good' : '', 4200);
      await api.wait(isHR ? 2300 : 2000); if (!api.alive(tok)) return;
      cam.classList.remove('on'); st.classList.remove('fieldon'); show(fball, false); show(fsh, false); next(250);
    }
    function next(ms) {
      hud();
      G.timers.push(setTimeout(function () {
        if (!api.alive(tok)) return; rig.set('rb-stance.png');
        if (outs >= maxOuts) {
          var beat = ghost && pts > ghost.pts; if (pts > 0 && (!ghost || beat)) ghostPut(lv, { pts: pts, log: log });
          return api.finish(pts, Math.min(60, hr * 5 + 4), hr + ' home run' + (hr === 1 ? '' : 's'), ['Longest ' + longest + ' ft'].concat(ghost ? [beat ? 'You beat your ghost!' : 'Ghost: ' + ghost.pts + ' points'] : pts ? ['Your ghost is saved for next time'] : []));
        }
        light(); busy = false; act.disabled = false; act.textContent = 'Pitch!';
        if (n === 2 && lv < 2) api.coach('Go for the glowing <b>' + tgt.n + '</b>. ' + tgt.how, '', 3600); else if (!aimed && n === 1) api.coach('Try sliding your finger to <b>move the bat</b> onto the ball.', '', 3200);
      }, ms));
    }
    window.__nx = { get live() { return live; }, get end() { return end; }, get inZone() { return inZone; }, get f() { return (performance.now() - t0) / 1000 / dur; }, aim: setAim, get s() { return { pts: pts, hr: hr, outs: outs, fire: fire, streak: streak, tgt: tgt.n, n: n }; }, cheat: function (o) { if ('streak' in o) streak = o.streak; if ('outs' in o) outs = o.outs; } };
  }

  /* =========================================================
     STEAL OR STAY: you're on first. Watch his feet.
     ========================================================= */
  function steal(api, lv) {
    var G = api.G, tok = G.tok, S = api.S, sfx = api.sfx, el = api.el;
    var st = api.stage(null); st.classList.add('nxsteal');
    var total = [8, 8, 10, 999][lv], maxOut = [99, 99, 3, 1][lv], n = 0, outs = 0, bags = 0, dives = 0, pts = 0;
    var DEL = [1.62, 1.52, 1.42, 1.38][lv], POP = [2.55, 2.42, 2.32, 2.24][lv], THR = [1.3, 1.15, 1.05, 1.02][lv], SPD = 19;
    var w = el('div', 'nxcam', '<img class="bgi" src="' + api.FX + 'bg-field.jpg" alt="The infield, seen from second base">'); st.insertBefore(w, G.hud);
    /* first base is painted at the left; second is drawn in at the bottom, on the dirt behind the grass */
    var F = [10, 53], Q = [53, 82];
    var bag = el('div', 'nxbag'); at(bag, Q[0], Q[1]); w.appendChild(bag);
    var catcher = player(api, w, 'opp-fielder.png', 49, 42.5, 6), firstb = player(api, w, 'opp-fielder.png', 5.5, 53.5, 10), pit = player(api, w, 'opp-p-set.png', 50, 54.5, 8.5, 'Pitcher');
    var cover = player(api, w, 'opp-fielder.png', 78, 72, 21), run = player(api, w, 'runner.png', F[0], F[1], 12, 'You, the runner'), ball = el('div', 'ball'); w.appendChild(ball); show(ball, false);
    var lens = el('div', 'nxlens', '<div><img src="' + api.FX + 'opp-p-set.png" alt=""></div><span>Watch his feet</span>'); st.insertBefore(lens, G.hud); var li = lens.querySelector('img'); show(lens, false);
    var lead = 8, phase = 'idle', t0 = 0, kind = '', del = DEL, holding = false, prog = 0, slideAt = null;
    function pose(p, left) { pit.set('opp-p-' + p + '.png'); pit.turn(left); li.src = api.FX + 'opp-p-' + p + '.png'; li.className = p; li.style.transform = left ? 'scaleX(-1)' : ''; }
    function place(d) { var u = clamp(d / 70, 0, 1), s = 12 + 13 * u; at(run, lerp(F[0], Q[0], u), lerp(F[1], Q[1], u)); run.style.width = s + '%'; }
    function lie(deg) { run.firstChild.style.transform = deg ? 'translateY(16%) rotate(' + deg + 'deg)' : ''; run.classList.toggle('down', !!deg); }
    function hud() { G.hud.innerHTML = hudBox([['Points', pts], ['Steals', bags]].concat(maxOut < 99 ? [['Outs', api.dots(outs, maxOut, 'o'), 1]] : []), [['Lead ' + Math.round(lead) + ' ft', lead > 15 ? 'nxhot' : 'mph'], [total < 999 ? 'Lead ' + Math.min(n + 1, total) + ' of ' + total : 'Keep going', '']]); }
    var chip = function () { var c = G.hud.querySelector('.chipz span'); if (c) { c.textContent = 'Lead ' + Math.round(lead) + ' ft'; c.className = lead > 15 ? 'nxhot' : 'mph'; } };

    function begin() {
      phase = 'lead'; lead = 8; holding = false; slideAt = null; pose('set'); lie(0); run.turn(false); place(lead); at(cover, 78, 72); show(ball, false); show(lens, true); w.style.transform = ''; api.coachOff(); hud();
      G.ctrl.innerHTML = '<button class="bigbtn stay" id="bk">BACK</button><button class="bigbtn wood" id="ld">Hold for<small>bigger lead</small></button><button class="bigbtn go" id="go">GO!</button>';
      press(document.getElementById('bk'), function () { act('back'); }); press(document.getElementById('go'), function () { act('go'); });
      var ld = document.getElementById('ld'); ld.addEventListener('pointerdown', function (e) { e.preventDefault(); holding = true; try { ld.setPointerCapture(e.pointerId); } catch (x) {} });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (v) { ld.addEventListener(v, function () { holding = false; }); });
      ld.addEventListener('click', function (e) { if (e.detail === 0) { lead = Math.min(20, lead + 1.5); place(lead); chip(); } });
      var prev = performance.now(), hop = 0;
      (function step() { if (!api.alive(tok) || (phase !== 'lead' && phase !== 'fake')) return; var now = performance.now(), dt = Math.min(.05, (now - prev) / 1000); prev = now;
        if (holding && lead < 20) { lead = Math.min(20, lead + dt * 4.5); hop += dt; if (hop > .22) { hop = 0; sfx.step(); } place(lead); run.firstChild.style.transform = 'translateY(' + (-3 * Math.abs(Math.sin(now / 80))) + '%)'; chip(); } else run.firstChild.style.transform = '';
        requestAnimationFrame(step); })();
      pitcherThinks();
    }
    async function pitcherThinks() {
      var me = n; function on() { return api.alive(tok) && n === me && (phase === 'lead' || phase === 'fake'); }
      await api.wait(1500 + Math.random() * 1300); if (!on()) return;
      var fakes = [0, api.RI(0, 1), api.RI(0, 2), api.RI(1, 3)][lv];
      for (var i = 0; i < fakes; i++) {
        phase = 'fake'; var k = api.pick(['look', 'flinch', 'look']);
        if (k === 'look') pose('set', true); else { pit.classList.add('nxflinch'); lens.classList.add('nxflinch'); }
        await api.wait(lv === 3 ? 330 : 460); if (!on()) return; pose('set'); pit.classList.remove('nxflinch'); lens.classList.remove('nxflinch'); phase = 'lead';
        await api.wait(350 + Math.random() * 800); if (!on()) return;
      }
      /* a big lead draws a throw */
      kind = Math.random() < clamp(.3 + (lead - 9) * .045, .25, .68) ? 'pick' : 'home'; phase = 'move'; holding = false; t0 = performance.now(); run.firstChild.style.transform = '';
      if (kind === 'pick') { pose('release', true); S.tone(420, .05, 'square', .03); G.timers.push(setTimeout(function () { if (api.alive(tok) && n === me) throwOver(); }, 330)); }
      else {
        var quick = lv >= 2 && Math.random() < .4; del = DEL - (quick ? .16 : 0);
        if (quick) pose('release'); else pose('kick');
        G.timers.push(setTimeout(function () { if (!api.alive(tok) || n !== me) return; pose('release'); arcTo(api, G, ball, [50, 46], [49, 39.5], 1, .55, .3, 520).then(function () { if (n === me && phase === 'move') { sfx.pop(); show(ball, false); over('stay'); } }); }, quick ? 420 : 780));
      }
    }
    var threw = false;
    function throwOver() { threw = true; sfx.whoosh(); arcTo(api, G, ball, [48, 47], [8, 49], 2, .6, .6, (THR - .33) * 1000).then(function () { show(ball, false); if (phase === 'move') { sfx.pop(); over('picked'); } }); }
    async function act(v) {
      if (phase === 'lead' || phase === 'fake') { if (v === 'back') { if (lead > 8) { lead = 8; place(8); chip(); sfx.step(); } return; } var bit = phase === 'fake'; phase = 'done'; return caught(bit ? 'He faked and you bit. Wait until his <b>front foot</b> really moves.' : 'You left before he moved. He just threw over. <b>Watch his feet first.</b>'); }
      if (phase === 'slide' && v === 'go') return doSlide();
      if (phase !== 'move') return;
      var react = (performance.now() - t0) / 1000;
      if (v === 'back') {
        if (kind === 'home') { phase = 'done'; await dive(); return over('home', react); }
        phase = 'done'; var m = rules.back(lead, react, THR); await dive(Math.max(220, lead / 21 * 1000)); return over(m > 0 ? 'safeback' : 'lateback', react, m);
      }
      if (kind === 'pick') { phase = 'done'; return caught('He stepped toward <b>first</b>, not home. When his foot comes your way, dive back.'); }
      phase = 'run'; go(react);
    }
    async function dive(ms) { var a = lead; run.turn(true); run.firstChild.style.transform = 'scaleX(-1) rotate(38deg)'; run.classList.add('down'); await tween(api, G, ms || 420, function (t) { place(lerp(a, 0, t)); }); dust(api, w, F[0], F[1], 10); sfx.pop(); }
    async function caught(why) {
      G.ctrl.innerHTML = ''; pose('release', true); sfx.whoosh(); var a = lead; tween(api, G, 700, function (t) { place(lerp(a, a + 12, t)); });
      await arcTo(api, G, ball, [48, 47], [9, 50], 2, .6, .6, 600); await arcTo(api, G, ball, [9, 50], [Q[0] - 6, Q[1] - 14], 5, .6, 1.2, 600); show(ball, false); over('caught', 0, 0, why);
    }
    async function go(jump) {
      var left = 70 - lead, runT = (.35 + left / SPD), mine = n; show(lens, false); lie(0); sfx.whoosh();
      G.ctrl.innerHTML = '<button class="bigbtn go" id="sl">SLIDE!</button>'; press(document.getElementById('sl'), function () { act('go'); }); phase = 'slide';
      api.coach('Run! Tap <b>SLIDE</b> when you reach the <b>gold patch</b>.', '', 2200);
      var patch = el('div', 'nxpatch'), pu = 60 / 70; at(patch, lerp(F[0], Q[0], pu), lerp(F[1], Q[1], pu)); w.appendChild(patch);
      var throwAt = del - jump, fly2 = false, c0 = [78, 72], done = false, stepN = 0;
      await tween(api, G, runT * 1000, function (t, s) {
        var d = lead + left * clamp((s - .2) / (runT - .2), 0, 1); prog = d;
        if (slideAt == null || d >= 66) place(d); else place(d);
        if (slideAt == null) { run.firstChild.style.transform = 'translateY(' + (-5 * Math.abs(Math.sin(s * 13))) + '%)'; if (s * 4.2 > stepN) { stepN++; sfx.step(); } }
        else if (Math.random() < .5) dust(api, w, lerp(F[0], Q[0], d / 70), lerp(F[1], Q[1], d / 70), 1);
        var c = clamp(t * 1.3, 0, 1); at(cover, lerp(c0[0], Q[0] + 13, c), lerp(c0[1], Q[1] - 1, c));
        if (!reduce) { var z = 1 + .3 * t * t; w.style.transform = 'translate(' + clamp(50 - Q[0] * z, 100 - 100 * z, 0) + '%,' + clamp(70 - Q[1] * z, 100 - 100 * z, 0) * t + '%) scale(' + z + ')'; }
        if (!fly2 && s > throwAt + .55) { fly2 = true; sfx.pop(); arcTo(api, G, ball, [49, 38], [Q[0] + 7, Q[1] - 11], 7, .3, 1.5, Math.max(200, (del + POP - jump - s) * 1000)).then(function () { sfx.pop(); show(ball, false); }); }
      });
      if (!api.alive(tok) || n !== mine) return; patch.remove(); phase = 'done'; dust(api, w, Q[0], Q[1], 16); buzz(40);
      var off = slideAt == null ? 9 : slideAt - 60, m = rules.steal(lead, jump, off, del, POP, SPD);
      G.ctrl.innerHTML = ''; await api.wait(m > 0 ? 180 : 60); over(m > 0 ? 'stole' : 'thrown', jump, m, null, off);
    }
    function doSlide() { if (slideAt != null) return; slideAt = prog; lie(-62); sfx.whoosh(); S.tone(140, .4, 'sawtooth', .03, 0, 70); var b = document.getElementById('sl'); if (b) b.disabled = true; }
    function sec(m) { return Math.abs(m).toFixed(2) + ' s'; }
    function over(r, react, m, why, off) {
      if (!api.alive(tok) || phase === 'res') return; phase = 'res'; threw = false; show(lens, false);
      var T = {
        stole: ['SAFE!', 'gold', 'Beat the tag by ' + sec(m), (Math.abs(off) <= 1.5 ? '<b>Perfect slide!</b> ' : off < 0 ? 'You slid a little early and lost speed. ' : off < 8 ? 'You slid a little late. ' : 'You forgot to slide, but made it. ') + 'Your jump was ' + react.toFixed(2) + ' seconds.', 3],
        thrown: ['OUT!', 'bad', 'By ' + sec(m), react > .55 ? 'Good read, slow jump: ' + react.toFixed(2) + ' seconds. <b>Go the instant his front foot lifts.</b>' : Math.abs(off) > 3 ? (off < 0 ? 'You slid too early and slowed down before the bag.' : 'You slid too late. Start about <b>10 feet</b> from the bag.') : 'Good jump. You needed a <b>bigger lead</b>.', -1],
        safeback: ['SAFE!', 'gold', 'Back in time', 'Great read. He stepped to first and <b>you got back</b>.', 1],
        lateback: ['PICKED OFF', 'bad', 'By ' + sec(m), lead > 14 ? 'A ' + Math.round(lead) + '-foot lead is a lot to get back from. <b>Only go as far as you can dive back.</b>' : 'Right idea, a little slow. Dive the moment his foot turns your way.', -1],
        picked: ['PICKED OFF', 'bad', 'You froze', 'He stepped to first and threw. <b>Dive back</b> right away.', -1],
        caught: ['CAUGHT!', 'bad', '', why, -1],
        stay: ['NO STEAL', '', 'You stayed', 'His front leg lifted. That means he’s going <b>home</b>, and that’s your chance to go.', 0],
        home: ['NO STEAL', '', 'You went back', 'He was throwing home. A lifted front leg means <b>GO</b>.', 0]
      }[r];
      if (T[4] > 0) { pts += T[4]; if (T[4] === 3) { bags++; api.fireworks(st, 50, 60, 22); sfx.cheer(); api.crowd(2, .25); } else { dives++; sfx.good(); } } else if (T[4] < 0) { outs++; sfx.bad(); } else sfx.tap();
      api.callout(T[0], T[1], T[2]); api.coach(T[3], T[4] > 0 ? 'good' : T[4] < 0 ? 'bad' : '', 0);
      api.learn(T[4] > 0 ? 'When the pitcher’s front leg lifts, he has to go home. That’s when you run.' : T[4] < 0 ? 'Watch the pitcher’s feet, not his head or shoulders.' : 'Front leg up means go. A step toward first means get back.');
      hud(); G.ctrl.innerHTML = '';
      G.timers.push(setTimeout(function () {
        if (!api.alive(tok)) return; n++; var end = n >= total || outs >= maxOut;
        bigGo(api, G, end ? 'See your score' : 'Take your lead', function () { if (end) return api.finish(pts, Math.min(60, pts * 3 + 4), bags + ' stolen base' + (bags === 1 ? '' : 's'), [dives + ' safe dive' + (dives === 1 ? '' : 's') + ' back', outs + ' out' + (outs === 1 ? '' : 's')]); begin(); });
      }, 900));
    }
    place(8); hud(); bigGo(api, G, 'Take your lead', begin);
    api.coach('You’re on first. Hold the middle button for a <b>bigger lead</b>. Front leg lifts: he’s going home, so <b>GO!</b> He steps toward you: get <b>BACK</b>.', '', 0);
    window.__nx = { get s() { return { phase: phase, kind: kind, lead: lead, prog: prog, pts: pts, bags: bags, outs: outs, n: n }; }, force: function (k) { Object.defineProperty(this, 'k', { value: k }); } };
  }

  /* =========================================================
     ACE: the same three hitters keep coming up, and they remember.
     ========================================================= */
  var LINEUP = [
    { n: 'Tank', start: [1.1, 0, 0, 2, 2, 1], says: 'loves <b>fastballs</b>. Make him prove he can hit something slow.' },
    { n: 'Slick', start: [0, 1, .2, 3, 2, 1], says: 'waits for <b>slow stuff</b>. Try to beat him with a fastball.' },
    { n: 'Moose', start: [.3, .2, 0, 1, 1, 1], says: 'has <b>no idea what’s coming</b> yet. Don’t show him the same pitch over and over.' }];
  var PN = ['fastball', 'changeup', 'curveball'];
  function ace(api, lv) {
    var G = api.G, tok = G.tok, sfx = api.sfx, el = api.el, st = api.stage('bg-bat.jpg');
    var total = [5, 6, 7, 999][lv], maxOn = [99, 99, 3, 1][lv], bat = 0, outs = 0, ks = 0, on = 0, fooled = 0;
    var team = LINEUP.map(function (h) { return { n: h.n, says: h.says, m: h.start.slice(), ups: 0, lastOut: '' }; });
    var pit = player(api, st, 'p-set.png', 49.5, 52.6, 7.5, 'You, pitching'), rig = hitter(api, st, 15, 86, 27, 'The hitter');
    var mitt = el('img', 'mitt'); mitt.src = api.IMG + 'glove.png'; mitt.alt = ''; st.appendChild(mitt); at(mitt, 49.5, 74);
    var ball = el('div', 'ball'); show(ball, false); st.appendChild(ball);
    var mind = el('div', 'nxmind'); st.appendChild(mind);
    var Z = { x0: 34, y0: 58, w: 31, h: 22 }, zone = el('div', 'zone off'); zone.style.cssText = 'left:' + Z.x0 + '%;top:' + Z.y0 + '%;width:' + Z.w + '%;height:' + Z.h + '%';
    for (var r = 0; r < 5; r++) for (var c = 0; c < 5; c++) { var inn = r > 0 && r < 4 && c > 0 && c < 4, b = el('button', inn ? 'in' : (r % 4 === 0 && c % 4 === 0) ? 'edge' : 'out'); b.setAttribute('data-z', r + ',' + c); b.setAttribute('aria-label', (inn ? 'Strike zone ' : 'Off the plate ') + ['high', 'up', 'middle', 'down', 'low'][r] + ' ' + ['far inside', 'inside', 'middle', 'outside', 'far outside'][c]); zone.appendChild(b); }
    st.appendChild(zone);
    var types = [['Fastball', 'Fast and straight'], ['Changeup', 'Slow, looks fast'], ['Curveball', 'Drops down']].slice(0, lv ? 3 : 2);
    var H, cnt, row, choice = null, target = null;
    function hud() { G.hud.innerHTML = hudBox([['Count', cnt.b + '-' + cnt.s], ['Outs', outs], ['K', ks]], [[H.n + (total < 999 ? ' · ' + (bat + 1) + ' of ' + total : ''), 'mph']].concat(maxOn < 99 ? [['On base ' + on + '/' + maxOn, '']] : [])); }
    /* what he's looking for: bars on Easy and Medium, a hint on Hard, nothing on Expert */
    function read() {
      var e = types.map(function (_, i) { return rules.expects(H.m, i); }), k = e.indexOf(Math.max.apply(null, e)), sure = e[k] > .62;
      mind.className = 'nxmind' + (lv === 3 ? '' : ' on') + (sure ? ' hot' : '');
      mind.innerHTML = lv === 2 ? '<b>' + (sure ? 'He’s sitting on something…' : 'He’s guessing') + '</b>' : '<b>' + H.n + ' expects</b>' + types.map(function (t, i) { return '<span class="' + (i === k ? 'top' : '') + '"><small>' + t[0] + '</small><i><u style="width:' + Math.round(e[i] * 100) + '%"></u></i></span>'; }).join('');
      return { k: k, sure: sure };
    }
    function up() {
      H = team[bat % team.length]; H.ups++; cnt = { b: 0, s: 0 }; row = []; hud(); read();
      var top = H.m.slice(0, 3), k = top.indexOf(Math.max.apply(null, top));
      api.coach(H.ups === 1 ? '<b>' + H.n + '</b> ' + H.says : '<b>' + H.n + ' is back</b>, and he remembers your <b>' + PN[k] + '</b> from last time. Show him something else.', '', 5000);
    }
    function pickPhase() {
      if (!api.alive(tok)) return; hud(); var e = read(); zone.classList.add('off'); choice = target = null;
      G.ctrl.innerHTML = '<div class="pitchpick">' + types.map(function (t, i) { return '<button data-p="' + i + '">' + t[0] + '<small>' + t[1] + '</small></button>'; }).join('') + '</div>';
      if (lv < 2 && row.length) { var L = row.length, tip = L >= 3 && row[L - 1] === row[L - 2] && row[L - 2] === row[L - 3] ? 'That’s <b>three ' + PN[row[L - 1]] + 's in a row</b>. He’s sitting on it now. Change it up!' : cnt.b === 3 ? 'Three balls. This one <b>has to be a strike</b>.' : cnt.s === 2 && cnt.b < 2 ? 'Two strikes. You don’t need a strike. Try <b>just off the plate</b>.' : e.sure ? 'He’s waiting for a <b>' + PN[e.k] + '</b>. Give him something else.' : ''; if (tip) G.timers.push(setTimeout(function () { api.coach(tip, '', 3800); }, 300)); }
      G.ctrl.querySelectorAll('[data-p]').forEach(function (x) { x.onclick = function () { sfx.tap(); choice = +x.getAttribute('data-p'); G.ctrl.querySelectorAll('[data-p]').forEach(function (y) { y.classList.toggle('sel', y === x); }); zone.classList.remove('off'); api.coach('Now tap <b>where</b> you want it.', '', 2000); }; });
    }
    zone.addEventListener('click', function (e) { var x = e.target.closest('[data-z]'); if (!x || choice == null || target) return; sfx.tap(); var a = x.getAttribute('data-z').split(','); target = { r: +a[0], c: +a[1] }; meter(); });
    function xy(r, c) { return [Z.x0 + (c + .5) * Z.w / 5, Z.y0 + (r + .5) * Z.h / 5]; }
    async function meter() {
      zone.classList.add('off'); api.coachOff(); G.ctrl.innerHTML = '<button class="bigbtn" id="rel">Release!</button>';
      var g = [.2, .14, .09, .07][lv], per = [1500, 1200, 950, 800][lv], m = el('div', 'meter', '<i></i>'), t0 = performance.now(), v = 0; st.appendChild(m);
      m.style.background = 'linear-gradient(90deg,#b8432f 0,#e8a21c ' + (38 - g * 100) + '%,#5cc46a ' + (50 - g * 100) + '%,#5cc46a ' + (50 + g * 100) + '%,#e8a21c ' + (62 + g * 100) + '%,#b8432f 100%)';
      (function tick() { if (!m.isConnected) return; var t = ((performance.now() - t0) % per) / per; v = t < .5 ? t * 2 : 2 - t * 2; m.firstChild.style.left = v * 100 + '%'; requestAnimationFrame(tick); })();
      var miss = await new Promise(function (res) { press(document.getElementById('rel'), function () { res(Math.abs(v - .5)); }); G.timers.push(setTimeout(function () { res(.5); }, 6000)); });
      m.remove(); if (!api.alive(tok)) return;
      var err = miss <= g ? 0 : miss <= g + .12 ? 1 : 2, r = target.r, c = target.c;
      if (err) { var dr = api.RI(-err, err), dc = api.RI(-err, err); if (!dr && !dc) dr = err; r = clamp(r + dr, 0, 4); c = clamp(c + dc, 0, 4); }
      throwIt(r, c, err);
    }
    async function throwIt(r, c, err) {
      G.ctrl.innerHTML = ''; mind.className = 'nxmind'; pit.set('p-kick.png'); await api.wait(420); if (!api.alive(tok)) return; pit.set('p-release.png'); rig.set('rb-load.png');
      var p = xy(r, c), inn = r > 0 && r < 4 && c > 0 && c < 4, mid = r === 2 && c === 2, e = rules.expects(H.m, choice), L = row.length;
      var swing = Math.random() < rules.swing(H.m, choice, r, c, cnt.b, cnt.s, lv), touch = rules.touch(H.m, choice, r, c, lv), solid = rules.hit(H.m, choice, r, c, lv);
      var third = L >= 3 && row[L - 1] === choice && row[L - 2] === choice && row[L - 3] === choice;
      at(mitt, p[0], p[1]); show(ball, true);
      G.timers.push(setTimeout(function () { pit.set('p-set.png'); }, 500));
      await tween(api, G, [540, 860, 760][choice], function (t) { var w = t * t * .6 + t * .4, bend = choice === 2 ? Math.sin(w * Math.PI) * 5 : 0; at(ball, lerp(49.5, p[0], w), lerp(48, p[1], w) - bend); ball.style.transform = 'translate(-50%,-50%) scale(' + lerp(.35, 1.4, w) + ')'; });
      if (!api.alive(tok)) return;
      H.m = rules.remember(H.m, choice, r, c); row.push(choice);
      var o; if (!swing) { o = inn ? 'look' : 'ball'; sfx.pop(); rig.set('rb-stance.png'); }
      else { rig.set('rb-contact.png'); G.timers.push(setTimeout(function () { rig.set('rb-finish.png'); }, 130)); if (Math.random() > touch) o = 'whiff'; else if (Math.random() < .4) o = 'foul'; else o = Math.random() < solid ? 'hit' : 'out'; if (o === 'whiff') sfx.pop(); else sfx.crack(); }
      show(ball, false); resolve(o, { mid: mid, err: err, e: e, third: third, p: p, inn: inn });
    }
    async function resolve(o, k) {
      var tip = '', fool = k.e < .3;
      if (o === 'hit' || o === 'out') {
        await arcTo(api, G, ball, k.p, [api.R(15, 85), api.R(28, 46)], o === 'hit' ? 12 : 20, 1.3, .3, 900); show(ball, false);
        if (o === 'out') { outs++; sfx.good(); api.callout(api.pick(['FLY OUT', 'GROUNDOUT', 'POP OUT']), 'gold'); tip = fool ? 'He wasn’t ready for the ' + PN[choice] + '. <b>Weak contact is a win.</b>' : 'Your defense picked you up. <b>Let them work.</b>'; }
        else { on++; sfx.bad(); api.callout('BASE HIT', 'bad'); tip = k.third ? '<b>Fourth ' + PN[choice] + ' in a row.</b> He was sitting on it. Mix your pitches!' : k.e > .5 ? 'He was <b>looking for a ' + PN[choice] + '</b> and he got one.' : k.mid ? 'That one caught the <b>middle of the plate</b>. Hit the corners.' : 'He got one. Shake it off.'; api.learn(k.e > .5 || k.third ? 'Hitters remember. Throw the same pitch too often and they’ll be waiting for it.' : 'Pitches down the middle get hit hard. Aim for the corners.'); }
        return endAB(tip);
      }
      if (o === 'look') { cnt.s++; api.callout('STRIKE!', 'gold', 'Looking'); if (fool) tip = 'He was looking for something else and <b>froze</b>.'; }
      else if (o === 'ball') { cnt.b++; api.callout('BALL', 'bad'); if (k.err) tip = 'You missed your spot. Stop the needle in the green.'; }
      else if (o === 'whiff') { cnt.s++; api.callout('SWING AND A MISS!', 'gold'); if (fool) { fooled++; tip = 'Fooled him! He was looking for something else.'; api.learn('Mix your pitches. A hitter who’s guessing wrong can’t hit you.'); } }
      else { if (cnt.s < 2) cnt.s++; api.callout('FOUL', ''); }
      if (cnt.s >= 3) { outs++; ks++; sfx.cheer(); buzz(40); api.fireworks(st, 50, 40, 18); api.callout('STRIKEOUT!', 'gold', H.n + ' goes down'); return endAB(fool ? 'He never saw the <b>' + PN[choice] + '</b> coming.' : 'Strike three!'); }
      if (cnt.b >= 4) { on++; sfx.bad(); api.callout('BALL FOUR', 'bad', 'Walk'); api.learn('Walks hurt. With three balls, throw a strike.'); return endAB('A walk is a free base. <b>Throw strikes when you’re behind.</b>'); }
      if (tip) api.coach(tip, o === 'ball' ? 'bad' : 'good', 3000);
      hud(); await api.wait(1000); if (!api.alive(tok)) return; rig.set('rb-stance.png'); at(mitt, 49.5, 74); pickPhase();
    }
    async function endAB(tip) {
      api.coach(tip, '', 3400); hud(); mind.className = 'nxmind'; await api.wait(2100); if (!api.alive(tok)) return; bat++; rig.set('rb-stance.png'); at(mitt, 49.5, 74);
      if (on >= maxOn || bat >= total) return api.finish(outs, Math.min(70, outs * 6 + ks * 4), outs + ' out' + (outs === 1 ? '' : 's') + ' · ' + ks + ' strikeout' + (ks === 1 ? '' : 's'), [on + ' reached base', 'Fooled them ' + fooled + ' time' + (fooled === 1 ? '' : 's')]);
      up(); pickPhase();
    }
    up(); pickPhase();
    window.__nx = { get s() { return { outs: outs, on: on, bat: bat, cnt: cnt, m: H.m, who: H.n }; } };
  }

  /* =========================================================
     GOLD GLOVE: bad hops, diving stops, double plays.
     ========================================================= */
  function glove(api, lv) {
    var G = api.G, tok = G.tok, S = api.S, sfx = api.sfx, el = api.el, R = api.R, st = api.stage('bg-field.jpg');
    var total = [10, 10, 12, 999][lv], maxErr = [99, 99, 3, 1][lv], reach = [11, 9.5, 8, 7][lv], n = 0, outs = 0, errs = 0, dps = 0, stops = 0;
    var POS = [{ k: 'SS', n: 'Shortstop', num: 6, home: 64, lo: 44, hi: 86 }, { k: '2B', n: 'Second base', num: 4, home: 36, lo: 14, hi: 56 }], pos = POS[0];
    var BP = { 1: [9, 50], 2: [50, 66], 3: [91, 50], 4: [49, 38] };
    var bag = el('div', 'nxbag'); at(bag, 50, 71); bag.style.width = '8%'; st.appendChild(bag);
    var pivot = player(api, st, 'fielder.png', 50, 71, 15), me = player(api, st, 'fielder.png', 62, 85.5, 23, 'You'), shadow = el('div', 'shadow'), ball = el('div', 'ball'), batter = player(api, st, 'opp-runner.png', 47, 42, 6);
    show(pivot, false); show(batter, false); batter.turn(true);
    shadow.style.cssText += ';width:6%;height:2%;display:none'; st.appendChild(shadow); st.appendChild(ball); show(ball, false);
    var x = 62, want = 62, frozen = true, dive = 0, diveAt = 0;
    function hud(sit) { G.hud.innerHTML = hudBox([['Outs', outs], ['Double plays', dps]].concat(maxErr < 99 ? [['Errors', api.dots(errs, maxErr, 'o'), 1]] : []), [[pos.n + ' (' + pos.num + ')', 'mph']].concat(sit ? [[sit.o + ' out' + (sit.o === 1 ? '' : 's'), ''], [runners(sit.r), '']] : [])); }
    function runners(r) { var a = [1, 2, 3].filter(function (b) { return r[b - 1]; }); return !a.length ? 'Nobody on' : a.length === 3 ? 'Bases loaded' : 'Runner' + (a.length > 1 ? 's' : '') + ' on ' + a.map(function (b) { return ['1st', '2nd', '3rd'][b - 1]; }).join(' & '); }
    function why(s, b) { return s.o === 2 ? (b === 2 ? 'Two outs and a force at second: the short throw gets the third out. First is fine too.' : 'Two outs: just get the sure out at first.') : b === 4 ? (s.r[0] ? 'Bases loaded: get the force at home and stop the run.' : 'The infield is in with a runner on third: throw home and stop the run.') : b === 2 ? 'Runner on first, less than two outs: start the double play at second.' : s.r[1] || s.r[2] ? 'No force at second. Look the runner back, then get the out at first.' : 'Nobody on: get the sure out at first.'; }
    function move(e) { if (frozen || dive || e.target.closest('button')) return; var r = st.getBoundingClientRect(); want = clamp((e.clientX - r.left) / r.width * 100, 8, 92); }
    st.addEventListener('pointermove', move); st.addEventListener('pointerdown', move);
    var prev = performance.now();
    (function loop() { if (!api.alive(tok) || api.G !== G) return; var now = performance.now(), dt = Math.min(.05, (now - prev) / 1000); prev = now;
      if (!frozen && !dive) { var s = [78, 88, 98, 108][lv] * dt, d = clamp(want - x, -s, s); x += d; me.style.left = x + '%'; me.firstChild.style.transform = Math.abs(d) > .2 ? 'translateY(' + (-3 * Math.abs(Math.sin(now / 60))) + '%) rotate(' + (d > 0 ? 4 : -4) + 'deg)' : ''; }
      G.raf = requestAnimationFrame(loop); })();
    function doDive(d) { if (frozen || dive) return; dive = d; diveAt = performance.now(); sfx.whoosh(); me.classList.add('dive'); me.firstChild.style.transform = 'rotate(' + d * 68 + 'deg)'; me.style.left = clamp(x + d * 14, 6, 94) + '%'; }
    function stand() { dive = 0; me.classList.remove('dive'); me.firstChild.style.transform = ''; }
    function key(e) { if (!api.alive(tok) || api.G !== G) return document.removeEventListener('keydown', key); if (e.key === 'ArrowLeft') want = clamp(want - 9, 8, 92); if (e.key === 'ArrowRight') want = clamp(want + 9, 8, 92); if (e.key === 'a') doDive(-1); if (e.key === 'd') doDive(1); }
    document.addEventListener('keydown', key);

    async function grounder() {
      if (!api.alive(tok)) return; api.coachOff(); pos = POS[Math.floor(n / 3) % 2]; frozen = true; stand(); show(pivot, false); show(batter, false);
      G.ctrl.innerHTML = '<button class="bigbtn wood" id="dl">◀ DIVE</button><button class="bigbtn wood" id="dr">DIVE ▶</button>'; press(document.getElementById('dl'), function () { doDive(-1); }); press(document.getElementById('dr'), function () { doDive(1); });
      var from = x; x = want = pos.home; await tween(api, G, 350, function (t) { me.style.left = lerp(from, x, t) + '%'; }); frozen = false;
      if (n % 3 === 0) api.callout(pos.n.toUpperCase(), 'gold', 'You’re number ' + pos.num);
      var s = { r: [Math.random() < .58, Math.random() < .3, Math.random() < .25], o: api.pick([0, 0, 1, 1, 2]) }; s.inf = s.r[2] && s.o < 2 && Math.random() < .5; hud(s);
      api.coach('<b>' + s.o + ' out' + (s.o === 1 ? '' : 's') + ', ' + runners(s.r).toLowerCase() + (s.inf ? ', infield in' : '') + '.</b> Where are you throwing?', '', 1900);
      await api.wait([2100, 1700, 1500, 1300][lv]); if (!api.alive(tok)) return;
      var bad = Math.random() < [.12, .3, .45, .55][lv], wide = !bad && Math.random() < [.18, .25, .3, .35][lv];
      var aim = R(pos.lo + 4, pos.hi - 4); if (wide) aim = clamp(pos.home + api.pick([-1, 1]) * R(24, 29), 7, 93);
      var spot = bad ? clamp(aim + api.pick([-1, 1]) * R(13, 20), 8, 92) : aim, turn = R(.66, .74), secs = R(1.75, 2.1) * [1.15, 1, .86, .76][lv] * (wide ? .85 : 1);
      var P = rules.grounder(aim, spot, turn, lv ? api.RI(2, 4) : 2), kicked = false; sfx.crack(); show(ball, true); show(shadow, true); show(batter, true); at(batter, 47, 42);
      await tween(api, G, secs * 1000, function (t) {
        var i = Math.min(P.length - 2, Math.floor(t * (P.length - 1))), u = t * (P.length - 1) - i, a = P[i], b = P[i + 1], px = lerp(a.x, b.x, u), py = lerp(a.y, b.y, u), h = lerp(a.h, b.h, u), sc = .5 + t * 1.1;
        at(shadow, px, py); at(ball, px, py - h); ball.style.transform = shadow.style.transform = 'translate(-50%,-50%) scale(' + sc + ')'; at(batter, lerp(47, 33, t), lerp(42, 45, t));
        if (bad && !kicked && t > turn) { kicked = true; dust(api, st, px, py, 9); S.tone(900, .05, 'square', .05); buzz(25); if (lv < 2) api.callout('BAD HOP!', 'bad'); }
      });
      if (!api.alive(tok)) return; show(shadow, false); frozen = true;
      var early = dive && performance.now() - diveAt > 750, got = early ? 0 : rules.fielded(x, spot, reach, dive);
      if (!got) {
        show(ball, false); errs++; sfx.bad(); var gap = Math.abs(spot - x); api.callout('THROUGH!', 'bad', 'Base hit');
        api.coach(early ? 'You dove too soon. <b>Wait until the ball is almost there</b>, then dive.' : dive ? 'Good try. That one was out of reach.' : bad ? 'Bad hop! They happen. Stay low, watch it into your glove, and <b>dive</b> if it jumps away.' : gap < reach + 17 ? 'So close. When you can’t get in front of it, <b>dive</b>.' : 'Move your feet as soon as it’s hit. <b>Get in front of it.</b>', 'bad', 4000);
        api.learn(bad ? 'Stay low on ground balls. It’s easier to come up for a bad hop than to go down.' : 'Move your feet first and get your body in front of the ground ball.'); return after(s);
      }
      sfx.pop(); show(ball, false); if (got === 2) { stops++; dust(api, st, spot, 84, 14); buzz(40); api.crowd(1.5, .2); x = clamp(x + dive * 12, 8, 92); }
      api.callout(got === 2 ? 'DIVING STOP!' : bad ? 'NICE HANDS!' : 'GOT IT!', 'gold'); await throwIt(s, got === 2);
    }
    async function throwIt(s, dove) {
      var best = rules.base(s.r, s.o, s.inf), okay = s.o === 2 && best === 2 ? [1, 2] : [best], ms = [5000, 3500, 2600, 2000][lv];
      if (s.r[0]) show(pivot, true);
      G.ctrl.innerHTML = '<div class="bases">' + [[1, '1st'], [2, '2nd'], [4, 'Home'], [3, '3rd']].map(function (b) { return '<button data-b="' + b[0] + '"><i></i>' + b[1] + '</button>'; }).join('') + '</div>'; api.coach('Where’s the throw?', '', 0);
      var bar = el('div', 'timer', '<i></i>'); st.appendChild(bar); bar.firstChild.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: ms, fill: 'forwards' });
      var to = await new Promise(function (res) { G.ctrl.querySelectorAll('[data-b]').forEach(function (b) { press(b, function () { res(+b.getAttribute('data-b')); }); }); G.timers.push(setTimeout(function () { res(0); }, ms)); });
      if (!api.alive(tok)) return; bar.remove(); stand(); me.style.left = x + '%';
      G.ctrl.querySelectorAll('[data-b]').forEach(function (b) { var v = +b.getAttribute('data-b'); if (v === best) b.classList.add('ok'); else if (v === to && okay.indexOf(to) < 0) b.classList.add('no'); b.disabled = true; });
      if (to === 2 && best === 2 && s.o < 2) return turnTwo(s, dove);
      if (to) { sfx.whoosh(); await arcTo(api, G, ball, [x, 73], BP[to], 8, 1.2, .7, 520); show(ball, false); if (!api.alive(tok)) return; }
      if (okay.indexOf(to) >= 0) { outs++; sfx.good(); api.callout('OUT!', 'gold'); api.coach('<b>Right throw!</b> ' + why(s, best), 'good', 3600); }
      else { if (lv >= 2) errs++; sfx.bad(); api.callout(to ? 'SAFE' : 'TOO SLOW', 'bad'); api.coach('<b>Throw to ' + ['', 'first', 'second', 'third', 'home'][best] + '.</b> ' + why(s, best), 'bad', 4400); }
      api.learn(why(s, best)); after(s);
    }
    /* the relay: a ring closes on the pivot man's glove; tap TURN IT when it gets there */
    async function turnTwo(s, dove) {
      api.coachOff(); show(pivot, true); G.ctrl.innerHTML = '<button class="bigbtn go" id="tt">TURN IT!</button>';
      var secs = [.95, .85, .75, .66][lv], t0 = performance.now(), tap = null, ring = el('div', 'nxring closing'); at(ring, 50, 65); st.appendChild(ring); ring.style.setProperty('--close', secs + 's'); sfx.whoosh();
      press(document.getElementById('tt'), function () { if (tap == null) { tap = (performance.now() - t0) / 1000; sfx.tap(); } });
      await arcTo(api, G, ball, [x, 73], [50, 65], 4, 1.2, 1, secs * 1000); sfx.pop(); if (!api.alive(tok)) return; outs++;
      while (tap == null && performance.now() - t0 < secs * 1000 + 450) { await api.wait(16); if (!api.alive(tok)) return; }
      ring.remove(); var late = tap == null ? .9 : tap - secs, m = rules.relay(late, dove, lv);
      sfx.whoosh(); await arcTo(api, G, ball, [50, 65], BP[1], 7, 1, .6, 520); show(ball, false); if (!api.alive(tok)) return;
      if (m >= 0) { outs++; dps++; sfx.cheer(); buzz([30, 40, 60]); api.crowd(2.4, .3); api.fireworks(st, 50, 55, 26); api.callout('DOUBLE PLAY!', 'gold', (pos.k === 'SS' ? '6-4-3' : '4-6-3') + ' if you’re scoring'); api.coach('<b>Two outs on one ground ball.</b> A pitcher’s best friend.', 'good', 3400); }
      else { sfx.good(); api.callout('ONE OUT', 'gold', 'Batter beat the relay'); api.coach((tap == null ? 'Tap <b>TURN IT</b> right as the ball reaches second.' : late < 0 ? 'A bit <b>early</b>. Catch it first, then throw.' : 'A bit <b>late</b>. Quick feet, quick hands.') + ' You still got the lead runner.', '', 3800); }
      api.learn('Runner on first, less than two outs: think double play before the pitch.'); after(s);
    }
    function after(s) {
      n++; hud(s); show(pivot, false); show(batter, false);
      var end = errs >= maxErr || n >= total;
      G.timers.push(setTimeout(function () { if (!api.alive(tok)) return; stand(); me.style.left = x + '%'; if (end) return api.finish(outs, Math.min(60, outs * 4 + dps * 4), outs + ' out' + (outs === 1 ? '' : 's') + ' made', [dps + ' double play' + (dps === 1 ? '' : 's'), stops + ' diving stop' + (stops === 1 ? '' : 's')]); bigGo(api, G, 'Next grounder', grounder); }, end ? 1700 : 1100));
    }
    hud(); bigGo(api, G, 'Play ball!', grounder);
    api.coach('<b>Slide your finger</b> to get in front of the ball. If it’s out of reach or takes a bad hop, <b>DIVE</b>. Runner on first? Turn two!', '', 0);
    window.__nx = { get s() { return { outs: outs, errs: errs, dps: dps, stops: stops, n: n, x: x }; }, get ballX() { return parseFloat(ball.style.left); }, move: function (v) { want = v; } };
  }

  /* ---------- plug in ---------- */
  var DEF = {
    derby2: { old: 'derby', run: derby, name: 'Home Run Derby', icon: 'derby', blurb: 'Aim the bat, time the swing, hit the targets and catch fire.', unit: 'points',
      lv: ['10 outs. Slow pitches, and a ring shows where the ball is going.', '8 outs. Faster, and you find the ball yourself.', '7 outs. Curveballs, and a strike you take is an out.', '3 outs. Fastest pitches, smallest bat.'] },
    steal2: { old: 'steal', oldPage: 'game', run: steal, name: 'Steal or Stay', icon: 'steal', blurb: 'Take a lead, read the pitcher’s feet, then steal second or dive back.', unit: 'points',
      lv: ['8 leads. Slow pitcher, slow throws.', '8 leads. He fakes once in a while.', '10 leads, 3 outs. More fakes, and sometimes he skips the leg kick.', 'One out ends it. Quick, sneaky pitcher.'] },
    ace2: { old: 'ace', run: ace, name: 'Ace', icon: 'ace', blurb: 'The hitters remember what you throw. Keep them guessing.', unit: 'outs',
      lv: ['5 hitters. You can see what they’re looking for.', '6 hitters. Curveball added, smaller green zone.', '7 hitters. Only a hint of what they’re thinking. 3 on base and you’re done.', 'No hints. Keep going until a hitter reaches base.'] },
    glove2: { old: 'glove', run: glove, name: 'Gold Glove', icon: 'glove', blurb: 'Bad hops, diving stops and double plays.', unit: 'outs made',
      lv: ['10 grounders. Big glove, mostly true hops.', '10 grounders. Faster, with some bad hops.', '12 grounders. Lots of bad hops. 3 errors and you’re done.', 'Keep going until your first error.'] }
  };
  window.NEXT_GAMES = Object.keys(DEF).map(function (k) { return { key: k, name: DEF[k].name, icon: DEF[k].icon, blurb: DEF[k].blurb }; });
  window.FX_EXTRA = window.FX_EXTRA || {};
  Object.keys(DEF).forEach(function (k) {
    var d = DEF[k], old = (d.oldPage || 'fx') + '.html?g=' + d.old;
    window.FX_EXTRA[k] = { def: d,
      top: function () { return '<div class="pkmode"><button class="on" type="button" aria-pressed="true"><b>New version</b><small>Its own high score</small></button><a href="' + old + '"><b>Old version</b><small>Same as always</small></a></div>'; },
      run: function (api, lv) {
        var tok = api.G.tok, say = api.callout; api = Object.create(api, { callout: { value: function (a, b, c) { var o = api.G && api.G.st && api.G.st.querySelectorAll('.callout'); if (o) o.forEach(function (x) { x.remove(); }); say(a, b, c); } } }); if (B) return d.run(api, lv);
        api.stage('bg-field.jpg'); api.coach('Getting the field ready…', '', 0);
        load().then(function () { if (api.alive(tok)) d.run(api, lv); }, function () { if (!api.alive(tok)) return; api.coach('This game didn’t load. Check your connection and try again, or play the old version.', 'bad', 0); api.G.ctrl.innerHTML = '<button class="bigbtn wood" data-a="lv:' + lv + '">Try again</button>'; });
      } };
  });
  if (document.getElementById('game')) load().catch(function () {});
})();
