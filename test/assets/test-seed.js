/* TEST COPY ONLY. Gives the sample players some homework and the team an announcement, once, so the screens aren't empty. */
(function () {
  try { if (typeof BP !== 'undefined' && !NET && !BP.brand) BP.brand = { preset: 'bigdawgz' }; } catch (e) {}   /* the parent side in BigDawgz colors, like the live team */
  try {
    if (typeof S === 'undefined' || NET || !S.players || S.zSeedHw) return;
    var t = today(), pick = ['h1', 'f1', 'x10', 'h2'].filter(function (id) { return DR[id]; });
    S.players.forEach(function (p, i) {
      if (p.hw && p.hw.length) return;
      p.hw = pick.slice(0, 3).map(function (id, k) { var h = { aid: 'seed' + i + k, id: id, at: addDays(t, -2), on: addDays(t, -2), due: k === 0 && i % 5 === 3 ? addDays(t, -1) : addDays(t, 1), mode: 'do' }; if (k < i % 4 && !(i === 2)) { h.done = t; } return h; });
    });
    if (!(S.ann || []).length) S.ann = [{ id: 'seedann', t: 'Bring a water bottle and both gloves Saturday.', at: t }];
    S.zSeedHw = 1; save(); if (S.who) location.reload(); else render();   /* reload once so the team colors load */
  } catch (e) {}
})();

/* Dec 22 and 24: three sample cards' worth of photos (made-up sample kids, not real players) and some XP, so packs, the binder,
   the market and trades can be tried without uploading anything. "Start over with fresh sample data" brings them back.
   localStorage bp-nocards = 1 keeps it empty (tools/check.py uses that). */
setTimeout(async function () {
  try {
    if (typeof S === 'undefined' || NET || !S.players || S.zSeedPass || !window.zTeamCards || localStorage.getItem('bp-nocards')) return;
    var L = [['p3', 1], ['p5', 2], ['p7', 3]]; S.zSeedCards = S.zSeedPass = 1; S.tc = S.tc || {}; S.tc.ph = []; S.tcs = null; S.tc.pub = false; S.tc.mkt = false; S.tc.sp = { on: true, start: addDays(today(), -21), goal: 60 };
    for (var i = 0; i < L.length; i++) { var bl = await (await fetch('../assets/img/sample/card-cut-' + L[i][1] + '.webp')).blob(), d = await new Promise(function (r) { var f = new FileReader(); f.onload = function () { r(f.result); }; f.readAsDataURL(bl); }); await zTeamCards.addCut('p:' + L[i][0], d); }
    S.players.forEach(function (p) { econ(p); if (!p.tmp) p.bank = Math.max(p.bank || 0, 3000); });
    /* partway into a season pass: sample days of finished homework, so every kind of stop can be tried */
    S.players.forEach(function (p, i) { if (p.tmp) return; var n = p.id === 'p3' ? 14 : 3 + (i * 5) % 9, d = [], o = {}; for (var k = 0; d.length < n && k < 21; k++) if (k % 7 < 5) d.unshift(addDays(today(), -1 - k)); p.sp = { y: S.tc.sp.start, d: d, m: {}, o: o, up: p.id === 'p3' ? { flagship: 1 } : {}, q: [], qd: {}, aw: p.id === 'p3' ? [{ id: 'seedaw', w: 'Hustle', d: addDays(today(), -4) }] : [], mo: {} }; p.sp.mo[today().slice(0, 7)] = 9; p.sp.mo[addDays(today().slice(0, 7) + '-01', -1).slice(0, 7)] = 5; if (p.id === 'p3') for (k = 1; k < 10; k++) o[k] = 1; zPass.st(p); }); save(); if (view === 'zcards' || view === 'me') render();
  } catch (e) {}
}, 900);
