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
