// Poses the Microsoft Rocketbox people (MIT licence) for the game and freezes each pose into a small .glb.
// node bake.js OUTDIR [names...]     needs playwright, three (THREE_DIR) and a checkout of microsoft-rocketbox (ROCKETBOX)
const {chromium} = require('playwright'), fs = require('fs'), http = require('http'), path = require('path');
const M = process.env.THREE_DIR, R = process.env.ROCKETBOX + '/Assets/Avatars/', A = path.join(__dirname, '..') + '/', X = process.env.EXTRA || A, [out, ...only] = process.argv.slice(2);
(async () => {
  const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url); const f = u.startsWith('/three/') ? M + u.slice(6) : u.startsWith('/rb/') ? R + u.slice(4) : u.startsWith('/a/') ? A + u.slice(3) : u.startsWith('/x/') ? X + '/' + u.slice(3) : u === '/pose.js' ? __dirname + '/pose.js' : null; try { if (!f) { r.setHeader('content-type', 'text/html'); return r.end('<script type=importmap>{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>'); } r.setHeader('content-type', f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream'); r.end(fs.readFileSync(f)); } catch (e) { r.statusCode = 404; r.end(); } }).listen(0);
  const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => { if (m.text().startsWith('>')) console.log(m.text()); }); await p.goto(`http://localhost:${s.address().port}/`);
  const names = await p.evaluate(async () => { window.P = await import('/pose.js'); return Object.keys(P.JOBS); });
  for (const n of names) { if (only.length && !only.includes(n)) continue; const d = await p.evaluate(n => P.bake(n), n); fs.writeFileSync(`${out}/${n}.glb`, Buffer.from(d, 'base64')); }
  await b.close(); s.close();
})().catch(e => { console.error(e); process.exit(1); });
