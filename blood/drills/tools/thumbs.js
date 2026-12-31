/* Small pictures for the review page. node thumbs.js [ids]  (needs the repo served on 8765) */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const R = path.join(__dirname, '../../../test/'), dir = R + 'drill-review/img/', tf = __dirname + '/../thumbs.json', at = fs.existsSync(tf) ? JSON.parse(fs.readFileSync(tf)) : {}; fs.mkdirSync(dir, { recursive: true });
  let ids = process.argv.slice(2); if (!ids.length) ids = fs.readdirSync(R + 'assets/drill3d/clips').filter(f => f.endsWith('.json')).map(f => f.slice(0, -5));
  const N = 3, parts = Array.from({ length: N }, (_, i) => ids.filter((_, k) => k % N === i)); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  await Promise.all(parts.map(async L => { if (!L.length) return;
    const pg = await b.newPage({ viewport: { width: 400, height: 300 }, deviceScaleFactor: 1 }); await pg.route('**/__snap', r => r.fulfill({ contentType: 'text/html', body: '<body style="margin:0"><div id=a style="width:400px;height:300px"></div><style>canvas{width:100%;height:100%;display:block}</style><script src="/test/assets/drill3d/stage.js"></script><script src="/test/assets/drill3d/clip.js"></script>' }));
    await pg.goto('http://localhost:8765/__snap'); await pg.evaluate(() => { window.P = new DrillClip(document.getElementById('a'), { keep: true }); P.scale(1); return P.ready; });
    for (const id of L) { const u = await pg.evaluate(async ([id, t]) => { await P.load(id); const s = P.info.steps, k = s[Math.min(1, s.length - 1)]; P.time(t || k[0] + (k[1] - k[0]) * .42); return P.canvas.toDataURL('image/webp', .82); }, [id, at[id]]); fs.writeFileSync(dir + id + '.webp', Buffer.from(u.split(',')[1], 'base64')); } }));
  await b.close(); console.log(ids.length, 'pictures');
})().catch(e => { console.log(String(e).slice(0, 2000)); process.exit(1); });
