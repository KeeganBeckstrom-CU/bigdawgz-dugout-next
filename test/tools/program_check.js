/* Checks the training program formula on made-up teams: node tools/program_check.js */
const fs = require('fs'), vm = require('vm'), M = require('../assets/program-plan.js'), G = require('../assets/program-drills.js');
global.window = global; vm.runInThisContext(fs.readFileSync(__dirname + '/../assets/drills/data.js', 'utf8'));
const LIB = DRL.D, U = M.util; let n = 0, bad = {}, ex = {};
function fail(k, e) { bad[k] = (bad[k] || 0) + 1; ex[k] = ex[k] || e; }
const mk = (k, i) => ({ id: 'p' + i, n: k, k, cages: k === 'C' ? pick([1, 1, 2, 4]) : 0, mound: k === 'C' ? pick([0, 1]) : G.PLACES.find(p => p.k === k).mound });
let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(R() * a.length)];
const cover = []; let drillsUsed = {};
for (let t = 0; t < 1500; t++) {
  const nd = 1 + Math.floor(R() * 4), ds = [0, 1, 2, 3, 4, 5, 6].sort(() => R() - .5).slice(0, nd), W = 1 + Math.floor(R() * 26), start = U.add('2027-01-04', Math.floor(R() * 60));
  const places = ds.map((_, i) => mk(pick('OHLGSCOHLGSCRV'.split('')), i));
  const cfg = { age: pick([10, 12]), start, first: R() < .15 ? '' : U.add(start, 7 * W - Math.floor(R() * 6)), days: ds.map((d, i) => ({ d, min: pick([30, 45, 60, 75, 90, 105, 120, 150]), time: '18:00', place: 'p' + i })), places, focus: pick(Object.keys(M.FOCUS)), gear: G.PRESETS[pick(['basic', 'team', 'full'])].q, home: pick([[], ['tee', 'net', 'helper', 'wall']]), coaches: 1 + Math.floor(R() * 4), players: Array.from({ length: 6 + Math.floor(R() * 9) }, (_, i) => ({ id: 'k' + i })), skip: [], extra: R() < .5 ? [] : Array.from({ length: 1 + Math.floor(R() * 2) }, () => ({ kind: pick(['speed', 'pitch', 'other']), n: 'x', d: Math.floor(R() * 7), min: 60, thr: R() < .4 ? 1 : 0 })) };
  let pl = M.build(cfg, {}, LIB); n++; if (pl.empty) continue;
  const over = {}; pl.practices.forEach(p => { if (R() < .2) over[p.d] = { place: pick(places).id, min: pick([30, 45, 60, 90]), out: cfg.players.slice(0, Math.floor(R() * 5)).map(x => x.id), coaches: 1 + Math.floor(R() * 3), marks: (() => { const ds = p.blocks.flatMap(b => (b.dr || []).map(d => d.id)), m = { team: {}, kid: { k5: {} } }; ds.forEach(d => { if (R() < .4) m.team[d] = pick([1, -1, 0]); if (R() < .4) m.kid.k5[d] = pick([1, -1, 0]); }); return m; })() }; });
  const p2 = M.build(cfg, over, LIB);
  for (const plan of [pl, p2]) {
    let last = '', pens = 0; const e = JSON.stringify(cfg).slice(0, 700);
    plan.practices.forEach(p => {
      const sum = p.blocks.reduce((a, b) => a + b.min, 0); if (sum !== p.min) fail('minutes do not add up', [sum, p.min, p.place.k, p.blocks.map(b => b.k + b.min)]);
      if (!p.blocks.some(b => b.k === 'iq') || !p.blocks.some(b => b.k === 'warm')) fail('no warm-up or IQ', e);
      if (!p.skills.length) fail('no drills', [p.min, p.place.k, p.kids, p.coaches]);
      const seen = new Set();
      p.blocks.forEach(b => { if (b.min <= 0) fail('empty block', e); let co = 0; (b.dr || []).forEach(x => { const d = plan.lib[x.id]; drillsUsed[x.id] = 1; if (seen.has(x.id)) fail('same drill twice', x.id); seen.add(x.id); co = b.k === 'st' ? co + d.co : Math.max(co, d.co);
        if (!d.pl.includes(p.place.k)) fail('wrong place', [x.id, p.place.k]); if (d.arm >= 2 && p.quiet) fail('hard throwing in catch-only weeks', x.id); if (d.arm >= 2 && p.easyArm) fail('throwing two days in a row', x.id);
        const grp = b.k === 'st' ? Math.floor(p.kids / b.dr.length) : p.kids; if (d.k[0] > Math.max(grp, 1)) fail('too few kids', [x.id, grp]);
        if (/lscreen/.test(d.need) && !cfg.gear.lscreen) fail('live hitting with no L-screen', x.id); if (/machine/.test(d.need) && !cfg.gear.machine) fail('machine', x.id);
        if (b.k === 'st' && (b.rot < 5 || b.rot > 20) && b.k === 'st') fail('station too short or long', [b.rot, p.min, p.place.k, p.kids, p.coaches, b.dr.length]);
        if (x.pen && !x.skip) { pens++; if (U.diff(p.d, plan.end) <= 3) fail('bullpen right before game', e); if (x.pen > 40) fail('pen too long', x.pen); }
        x.alts.forEach(a => { if (!plan.lib[a].pl.includes(p.place.k)) fail('bad swap', a); }); }); if (co > p.coaches) fail('more coaches than we have', [co, p.coaches, b.dr.map(x => x.id)]); });
      if (p.place.k === 'C') { const cg = p.place.cages || 1; p.blocks.forEach(b => { if ((b.dr || []).length > cg && b.k === 'st') fail('more stations than cages', [cg, b.dr.length]); if (cg === 1 && b.k === 'st') fail('stations in a single cage', e); if (cg === 1 && b.k === 'throw' && p.kids > 4) fail('team catch in a cage', e); (b.dr || []).forEach(d => { if (!G.ONE.includes(d.id) && (cg < 2 || !G.MANY.includes(d.id))) fail('does not fit a cage', d.id); }); }); }
      p.skipped.forEach(s => { if (p.skills.includes(s)) fail('skipped skill still counted', s); });
      if (p.arm >= 2) { if (last && U.diff(last, p.d) < 2) fail('back-to-back throwing', e); last = p.d; }
      if (p.arm >= 2 && plan.extra.some(x => x.x.thr && Math.abs(U.diff(x.d, p.d)) < 2)) fail('hard throwing next to a throwing lesson', e);
      if (p.catchUp && !p.catchUp.ids.length) fail('empty catch-up', e);
    });
    if (pens > 5) fail('too many bullpens', pens);
    plan.weeks.forEach(w => { if (w.hw.some(h => w.ex.some(x => x.d === h.d))) fail('homework on a busy day', e); if (w.ex.some(x => x.d === w.off)) fail('day off is busy', e); if (!w.off && w.ps.length + w.ex.length < 5 && w.w < plan.W - 1 && w.w > 0) fail('no day off', e); M.homeworkFor(plan, w.w, { id: 'k5', hoops: w.w % 2 }).forEach(h => { if (new Set(h.ids).size !== h.ids.length) fail('kid homework repeats', h.ids); h.ids.forEach(i => { if (!G.HOME[i] || (w.w % 2 && G.HOME[i][1])) fail('kid homework', i); }); }); w.hw.forEach(h => { if (h.d === w.off) fail('homework on day off', e); if (h.min > 20) fail('homework too long', h); h.ids.forEach(i => { if (!G.HOME[i]) fail('hw throwing', i); }); }); if (w.hoops) w.hoops.ids.forEach(i => { if (G.HOME[i][1]) fail('basketball kid running', i); }); });
  }
  const O = pl.practices.filter(p => 'OH'.includes(p.place.k)).length; if (cfg.gear.lscreen && O >= 12 && cfg.players.length >= 9 && cfg.coaches > 1 && cfg.days.every(d => d.min >= 75)) cover.push(pl.gaps.length ? pl.gaps.join() : 'all');
}
const c2 = {}; cover.forEach(k => c2[k] = (c2[k] || 0) + 1);
console.log(n, 'teams.', Object.keys(bad).length ? 'PROBLEMS' : 'All rules held.'); Object.keys(bad).forEach(k => console.log(' ', k, bad[k], JSON.stringify(ex[k]).slice(0, 420)));
console.log('must skills left out, normal teams with 12+ field days:', JSON.stringify(c2)); const all = G.D.map(d => d.id).concat(Object.keys(G.TAG)); console.log('drills never used:', all.filter(i => !drillsUsed[i]).join(' ') || 'none');
process.exit(Object.keys(bad).length ? 1 : 0);
