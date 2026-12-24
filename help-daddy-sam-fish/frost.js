// Snow and icicles for the wooden signs and buttons, the same ones Brews and Bluegills uses.
const D = document, root = D.documentElement;
const uri = s => `url("data:image/svg+xml,${encodeURIComponent(s)}")`, svg = (w, h, s, x = '') => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" ${x}>${s}</svg>`;
const dice = n => () => { n |= 0; n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = Math.imul(h, 31) + s.charCodeAt(i) | 0; return h; }, f1 = v => v.toFixed(1), any = a => a[Math.random() * a.length | 0];
// ---- icicles: one row, no two the same, long ones out by the ends where there's no writing ----
const INK = '#3c7598', ICE = `<linearGradient id="g" x2="0" y2="1"><stop stop-color="#f8fdff"/><stop offset=".45" stop-color="#bfe4f5"/><stop offset="1" stop-color="#7fbfe0"/></linearGradient>`;
const spike = (x, w, l, b, y = 0) => { const p = (k, m) => `${f1(x + w * k + b * m)} ${f1(y + l * m)}`; return `<path d="M${p(-.95, 0)}C${p(-.5, 0)} ${p(-.46, .08)} ${p(-.38, .26)}Q${p(-.2, .7)} ${p(-.07, .97)}Q${p(0, 1.04)} ${p(.07, .97)}Q${p(.24, .66)} ${p(.4, .24)}C${p(.46, .08)} ${p(.5, 0)} ${p(.95, 0)}Z" fill="url(#g)" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/>` + (l > 7 ? `<path d="M${p(-.2, .12)}Q${p(-.16, .4)} ${p(-.04, .72)}" stroke="#fff" stroke-width="${f1(Math.max(1, w * .15))}" fill="none" stroke-linecap="round"/>` : ''); };
// bunches of two to four with bare wood between them; `safe` is how far in from each end a long one may hang
function row(w, seed, max, mid, safe) {
  const r = dice(seed), L = []; let x = 9 + r() * 10;
  while (x < w - 9) { let n = 1 + (r() * 4 | 0); const lead = r() * n | 0; for (let k = 0; k < n && x < w - 9; k++) { const top = Math.min(x, w - x) < safe ? max : max * mid, l = Math.max(4, top * (k === lead ? .7 + r() * .3 : .22 + r() * .34)), t = Math.min(max * .36, 3 + l * (.16 + r() * .13)); L.push({x, w: t, l, b: (r() - .5) * 2.4}); x += t * (1.05 + r() * .9); } x += max * .5 + r() * r() * Math.max(30, max * 4.5); }
  return L;
}
const draw = (w, h, L) => uri(svg(w, h, `<defs>${ICE}</defs>` + L.map(i => spike(i.x, i.w, i.l, i.b)).join('')));
// ---- snow: lumps on top, a few drips of it over the front edge ----
function cap(w, seed, h) {
  const r = dice(seed ^ 991), base = h * .56, top = []; let x = 0, d = `M1 ${f1(base)}`; const s = h * 1.5;
  while (x < w - 2) { const n = Math.min(w - 1, x + s * (.9 + r() * 2.4)), y = h * (r() * .32), q = n > w - s ? base : h * (.26 + r() * .2); d += `C${f1(x + (n - x) * .12)} ${f1(y)} ${f1(x + (n - x) * .7)} ${f1(y)} ${f1(n)} ${f1(q)}`; top.push(n); x = n; if (n >= w - 1.5) break; }
  let u = `L${w - 1} ${f1(base)}`; x = w - 1; while (x > 2) { const n = Math.max(1, x - s * (.45 + r() * 1.3)), y = h * (r() < .3 ? 1.12 + r() * .16 : .7 + r() * .22); u += `C${f1(x - (x - n) * .1)} ${f1(y)} ${f1(x - (x - n) * .8)} ${f1(y)} ${f1(n)} ${f1(h * (.58 + r() * .1))}`; x = n; }
  return uri(svg(w, h + 2, `<defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".5" stop-color="#f2faff"/><stop offset="1" stop-color="#a9cfe6"/></linearGradient></defs><path d="${d}${u}Z" fill="url(#s)" stroke="${INK}" stroke-opacity=".55" stroke-width="1.2"/>`, 'preserveAspectRatio="none"'));
}
// ---- frost in the corners: feathers growing out of the edge ----
function feathers(seed) {
  const r = dice(seed), P = ['', '', '']; const arm = (x, y, a, l, n) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; P[n] += `M${f1(x)} ${f1(y)}Q${f1((x + X) / 2 + (r() - .5) * l * .16)} ${f1((y + Y) / 2 + (r() - .5) * l * .16)} ${f1(X)} ${f1(Y)}`; if (n) for (let k = 1; k < 11; k++) { const q = k / 11 + (r() - .5) * .04, m = l * .3 * (1.12 - q) * (.7 + r() * .6); for (const z of [-1, 1]) arm(x + (X - x) * q, y + (Y - y) * q, a + z * (.85 + r() * .25), m, n - 1); } };
  for (const [x, y, a, l] of [[0, 0, .72, 270], [0, 0, .28, 330], [0, 10, 1.2, 240], [150, 0, .62, 170], [0, 130, .5, 165], [300, 0, .9, 90], [0, 235, .75, 75], [75, 0, 1, 120], [0, 60, .1, 130], [225, 0, 1.1, 80], [0, 180, .3, 90], [370, 0, 1.2, 50]]) arm(x, y, a + (r() - .5) * .16, l, 2);
  return `<defs><radialGradient id="h" cx="0" cy="0" r="1"><stop stop-color="#eaf7ff" stop-opacity=".7"/><stop offset=".45" stop-color="#cfeaf8" stop-opacity=".3"/><stop offset="1" stop-color="#cfeaf8" stop-opacity="0"/></radialGradient></defs><rect width="420" height="320" fill="url(#h)"/><g fill="none" stroke="#eef9ff" stroke-linecap="round" opacity=".58">${P.map((d, n) => `<path d="${d}" stroke-width="${.55 + n * .75}"/>`).join('')}</g>`;
}
{ // painted once into a plain picture, so the menus never pay for drawing all those lines again
  const set = (k, seed, t) => { const u = uri(svg(420, 320, `<g transform="${t}">${feathers(seed)}</g>`)), im = new Image(); im.onload = () => { try { const c = D.createElement('canvas'); c.width = 840; c.height = 640; c.getContext('2d').drawImage(im, 0, 0, 840, 640); c.toBlob(b => root.style.setProperty(k, b ? `url("${URL.createObjectURL(b)}")` : u)); } catch (e) { root.style.setProperty(k, u); } }; im.src = u.slice(5, -2); };
  set('--f1', 11, ''); set('--f2', 29, 'translate(420 0) scale(-1 1)'); set('--f3', 53, 'translate(0 320) scale(1 -1)'); set('--f4', 71, 'translate(420 320) scale(-1 -1)'); }
// put snow on top of e and icicles under it
export function dress(e, k = 0) { const w = e.offsetWidth; if (w < 40 || e._fw === w) return; e._fw = w; const seed = hash((e.id || '') + k), H = k ? 18 : 34, L = k ? 15 : 24; e.style.setProperty('--sn', cap(w + 10, seed & 7, H)); e.style.setProperty('--ic', draw(w - 12, L + 2, row(w - 12, seed, L, .6, w * .2))); }
