/* How tall the biggest player stands on screen (share of the picture) in every half second. node sizes.js [limit] ids... ; prints the stretches under the limit */
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const lim = +process.argv[2] || .36, ids = process.argv.slice(3), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), pg = await b.newPage({ viewport: { width: 64, height: 64 } });
  await pg.route('**/__snap', r => r.fulfill({ contentType: 'text/html', body: '<div id=a style="width:64px;height:64px"></div><script src="/test/assets/drill3d/stage.js"></script><script src="/test/assets/drill3d/clip.js"></script>' }));
  await pg.goto('http://localhost:8765/__snap'); await pg.evaluate(() => { window.P = new DrillClip(document.getElementById('a'), {}); P.stiff = true; return P.ready.then(() => { P.stage.frame = () => {}; }); });
  for (const id of ids) {
    const r = await pg.evaluate(async id => {
      await P.load(id); const J = (await (await fetch('/test/assets/drill3d/kid.json')).json()).joints, out = [];
      for (let t = .2; t < P.info.len; t += .5) { P.time(t); const o = P.bones(), h = [];
        P.info.men.forEach((m, j) => { let lo = 9, hi = -9, l = 9, rr = -9; for (let k = 0; k < 24; k++) { const a = 384 + j * 648 + k * 12, x = J[k * 3], y = J[k * 3 + 1], z = J[k * 3 + 2], w = [0, 4, 8].map(q => o[a + q] * x + o[a + q + 1] * y + o[a + q + 2] * z + o[a + q + 3]); if (m.flip) w[0] *= -1; const c = [0, 1, 3].map(q => o[q] * w[0] + o[q + 4] * w[1] + o[q + 8] * w[2] + o[q + 12]); if (c[2] <= 0) return; lo = Math.min(lo, c[1] / c[2]); hi = Math.max(hi, c[1] / c[2]); l = Math.min(l, c[0] / c[2]); rr = Math.max(rr, c[0] / c[2]); } h.push(Math.max(hi - lo, rr - l) / 2); });
        out.push([t, Math.max(0, ...h)]); }
      return { o: out, s: P.info.steps.map(q => [q[0], q[1], q[3]]) };
    }, id);
    const bad = r.s.map(s => { const v = r.o.filter(q => q[0] >= s[0] && q[0] < s[1]).map(q => q[1]); return [s, v.reduce((a, c) => a + c, 0) / Math.max(1, v.length)]; }).filter(q => q[1] < lim);
    if (bad.length) console.log(id, bad.map(q => q[0][0].toFixed(1) + '-' + q[0][1].toFixed(1) + ' ' + q[0][2] + ' ' + q[1].toFixed(2)).join(' | '));
  }
  await b.close();
})().catch(e => { console.log(String(e).slice(0, 1500)); process.exit(1); });
