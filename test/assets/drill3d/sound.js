/* Drill clips: the sounds. Every one is worked out in code the first time it's needed, so there are no recordings and no licenses.
   DrillSound.play(what, how loud 0 to 1, how slowed down 0 to 1). Nothing is heard until the person has tapped something. */
(function () {
  var A = null, out, bufs = {}, on = true;
  function noise(n) { var d = new Float32Array(n), i; for (i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return d; }
  /* a one-band filter run over d: lo and hi are where it starts to cut, in cycles a second */
  function band(d, r, lo, hi) { var a = 1 - Math.exp(-6.2832 * hi / r), b = 1 - Math.exp(-6.2832 * lo / r), x = 0, x2 = 0, y = 0, o = new Float32Array(d.length), i; for (i = 0; i < d.length; i++) { x += (d[i] - x) * a; x2 += (x - x2) * a; y += (x2 - y) * b; o[i] = x2 - y; } return o; }
  function mix(r, len, parts) {
    var n = Math.floor(len * r), o = new Float32Array(n), i, m = 0;
    parts.forEach(function (p) {
      var s = Math.floor((p.at || 0) * r), N = n - s, q = p.hz ? null : band(noise(N), r, p.lo, p.hi), ph = 0, mx = 0, j, k, t;
      if (q) { for (j = 0; j < N; j++) mx = Math.max(mx, Math.abs(q[j])); }
      for (j = 0; j < N; j++) { t = j / r; k = Math.min(1, t / (p.up || .0006)) * Math.exp(-t / p.die); if (q) k *= q[j] / mx; else { ph += 6.2832 * (p.hz + ((p.to || p.hz) - p.hz) * Math.min(1, t / (p.die * 2))) / r; k *= Math.sin(ph); } o[s + j] += k * p.v; }
    });
    for (i = 0; i < n; i++) m = Math.max(m, Math.abs(o[i])); for (i = 0; i < n; i++) o[i] = o[i] / m * .9 * Math.min(1, (n - i) / (r * .01)); return o;
  }
  var MAKE = {
    crack: function (r) { return mix(r, .32, [{ lo: 1200, hi: 7000, die: .006, v: 1 }, { hz: 1180, die: .030, v: .55 }, { hz: 2010, die: .020, v: .42 }, { hz: 3270, die: .012, v: .30 }, { hz: 420, to: 330, die: .035, v: .45 }, { lo: 300, hi: 1800, at: .03, die: .07, v: .10 }]); },
    pop: function (r) { return mix(r, .22, [{ lo: 250, hi: 2600, die: .010, v: 1 }, { hz: 250, to: 130, die: .030, v: .9 }, { lo: 500, hi: 1500, at: .004, die: .030, v: .35 }]); },
    slap: function (r) { return mix(r, .14, [{ lo: 700, hi: 3800, die: .008, v: .9 }, { hz: 340, to: 240, die: .014, v: .35 }]); },
    bounce: function (r) { return mix(r, .2, [{ hz: 130, to: 72, die: .034, v: 1 }, { lo: 200, hi: 1300, die: .018, v: .55 }]); },
    wall: function (r) { return mix(r, .26, [{ hz: 300, to: 190, die: .030, v: .8 }, { lo: 400, hi: 2800, die: .010, v: .9 }, { lo: 300, hi: 1200, at: .01, die: .05, v: .18 }]); },
    net: function (r) { return mix(r, .42, [{ lo: 1400, hi: 5200, die: .045, up: .006, v: .8 }, { hz: 120, to: 78, die: .05, up: .004, v: .55 }, { lo: 900, hi: 3200, at: .07, die: .09, up: .02, v: .35 }]); },
    step: function (r) { return mix(r, .2, [{ lo: 90, hi: 420, die: .022, up: .004, v: 1 }, { lo: 900, hi: 3600, at: .006, die: .034, up: .008, v: .30 }]); },
    whoosh: function (r) { var n = Math.floor(.30 * r), d = noise(n), o = new Float32Array(n), x = 0, y = 0, i, m = 0; for (i = 0; i < n; i++) { var u = i / n, e = Math.pow(Math.sin(3.1416 * u), 2), a = 1 - Math.exp(-6.2832 * (350 + 1500 * e) / r), b = 1 - Math.exp(-6.2832 * (180 + 500 * e) / r); x += (d[i] - x) * a; y += (x - y) * b; o[i] = (x - y) * e; m = Math.max(m, Math.abs(o[i])); } for (i = 0; i < n; i++) o[i] *= .9 / m; return o; }
  };
  var LOUD = { crack: .95, pop: .75, slap: .45, bounce: .55, wall: .6, net: .5, step: .20, whoosh: .32 };
  function wake() { try { if (!A) { A = new (window.AudioContext || window.webkitAudioContext)(); out = A.createDynamicsCompressor(); out.connect(A.destination); } if (A.state === 'suspended') A.resume(); } catch (e) { A = null; } }
  ['pointerup', 'keydown'].forEach(function (n) { document.addEventListener(n, function () { if (on) wake(); }, { passive: true }); });
  window.DrillSound = {
    on: function (v) { if (v != null) { on = !!v; if (on) wake(); } return on; },
    play: function (k, v, slow) {
      if (!on || !A || A.state !== 'running' || !MAKE[k]) return; var b = bufs[k], s, g, f;
      if (!b) { var d = MAKE[k](A.sampleRate); b = bufs[k] = A.createBuffer(1, d.length, A.sampleRate); b.getChannelData(0).set(d); }
      slow = Math.pow(Math.max(.05, Math.min(1, slow || 1)), .35); s = A.createBufferSource(); s.buffer = b; s.playbackRate.value = slow * (.94 + Math.random() * .12); g = A.createGain(); g.gain.value = LOUD[k] * Math.pow(Math.max(.05, Math.min(1, v)), .8); f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = (2500 + 14000 * v) * slow; s.connect(f); f.connect(g); g.connect(out); s.start();
    },
    make: MAKE
  };
})();
