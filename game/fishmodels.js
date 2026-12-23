// Fish built from rings of points, about 1 long, nose at +X, belly down. Good enough to hold up and yell about.
import * as THREE from 'three';
const C = h => new THREE.Color(h), mixc = (a, b, k) => a.clone().lerp(b, Math.min(1, Math.max(0, k))), smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return s - Math.floor(s); };
const K = {
  bluegill: {h: .235, w: .075, hump: .4, nose: .55, back: '#3d4a2c', side: '#7f8a4a', belly: '#e08a2c', fin: '#4c5538', bars: [7, '#2f3a24', .35], ear: '#0d1420', spiny: .13, tail: .13},
  perch: {h: .13, w: .065, hump: .36, nose: .45, back: '#4d5a24', side: '#d3b23c', belly: '#f0e6c4', fin: '#d9711f', bars: [6, '#33401c', .85], spiny: .1, tail: .13},
  crappie: {h: .2, w: .06, hump: .48, nose: .4, back: '#39443c', side: '#b9c2b4', belly: '#eef0e6', fin: '#4a5148', spots: ['#1b211f', .5], spiny: .13, tail: .14},
  walleye: {h: .1, w: .068, hump: .36, nose: .32, back: '#4a4520', side: '#b79a3e', belly: '#f3ead0', fin: '#8f7a3a', spots: ['#3a3416', .28], spiny: .1, tail: .14, eye: '#e9f4ff', eyeR: 1.25, tip: '#ffffff'},
  pike: {h: .078, w: .055, hump: .45, nose: .2, back: '#2f4a22', side: '#5b7a36', belly: '#f0ecd2', fin: '#a3632b', dots: ['#e6e3a0', .42], rear: 1, tail: .14, long: 1},
  muskie: {h: .083, w: .058, hump: .45, nose: .2, back: '#47502e', side: '#a99e62', belly: '#f4efdb', fin: '#9b4a2a', bars: [17, '#3b3a20', .75], rear: 1, tail: .16, long: 1},
  eelpout: {h: .078, w: .075, hump: .22, nose: .75, back: '#3a3020', side: '#7a6440', belly: '#d9c9a0', fin: '#5b4a30', spots: ['#241b10', .5], eel: 1, tail: .06},
  bass: {h: .15, w: .08, hump: .38, nose: .5, back: '#33461f', side: '#7f9448', belly: '#f1edd2', fin: '#4d5f2f', stripe: '#1c2712', spiny: .09, tail: .14}};
export function makeFish(kind) {
  if (kind === 'boot') return boot(); if (kind === 'rod') return lostRod();
  const o = K[kind] || K.perch, g = new THREE.Group(), N = 44, M = 26, pos = [], col = [], idx = [], bx = s => .5 - s * .86;
  const prof = s => { const a = Math.pow(Math.min(1, s / o.hump), o.nose + .18), b = 1 - smooth(o.hump, 1, s) * (o.eel ? .72 : .78); return Math.max(.035, s < o.hump ? .1 + .9 * a : b); };
  const back = C(o.back), side = C(o.side), belly = C(o.belly), dark = C(o.bars?.[1] || o.spots?.[0] || o.dots?.[0] || '#000');
  for (let i = 0; i <= N; i++) { const s = i / N, H = o.h * prof(s), W = o.w * Math.pow(prof(s), .8) * (1 - .55 * smooth(.6, 1, s));
    for (let j = 0; j <= M; j++) { const a = j / M * Math.PI * 2, u = Math.cos(a), v = Math.sin(a); pos.push(bx(s), u * H * (u < 0 ? .95 : 1.05) + (o.nose < .35 && s < .2 ? -.012 * (1 - s / .2) : 0), v * W);
      let c = u > .1 ? mixc(side, back, (u - .1) / .75) : mixc(side, belly, (-u + .05) / .65);
      if (o.bars && s > .2 && u > -.55) { const k = Math.sin((s - .2) / .8 * Math.PI * o.bars[0] * 2 - .6 + .35 * Math.sin(u * 4)); c = mixc(c, dark, smooth(.1, .6, k) * o.bars[2] * smooth(-.6, -.1, u)); }
      if (o.spots && s > .12) { const q = hash(Math.floor(s * 30), Math.floor(a * 5.2)); if (q > .62 && u > -.6) c = mixc(c, dark, o.spots[1] * (q > .8 ? 1.3 : .8)); }
      if (o.dots && s > .16 && u < .85 && u > -.55) { const q = (Math.floor(s * 26) + Math.floor(a * 6)) % 2; if (q) c = mixc(c, dark, o.dots[1]); }
      if (o.stripe && Math.abs(u - .08) < .2 && s > .1) c = mixc(c, C(o.stripe), .7 * (hash(i, j) * .4 + .6));
      const gill = Math.abs(s - .235 - .02 * u * u); if (gill < .014 && Math.abs(u) < .75) c = mixc(c, C('#1a1610'), .45);
      if (s < .05) c = mixc(c, back, .3); col.push(c.r, c.g, c.b); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); G.setIndex(idx); G.computeVertexNormals();
  g.add(new THREE.Mesh(G, new THREE.MeshPhysicalMaterial({vertexColors: true, roughness: .32, clearcoat: .7, clearcoatRoughness: .25, metalness: .05})));
  const fm = new THREE.MeshStandardMaterial({color: o.fin, roughness: .5, side: 2, transparent: true, opacity: .93});
  const fin = (pts, y0 = 0) => { const n = pts.length / 2, P = [], I = []; for (let i = 0; i < n; i++) P.push(pts[i * 2], pts[i * 2 + 1] + y0, (i % 2) * .003); for (let i = 1; i < n - 1; i++) I.push(0, i, i + 1); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); const m = new THREE.Mesh(q, fm); g.add(m); return m; };
  const strip = (a, b, up, h, sp = 0) => { const P = [], I = [], n = 18; for (let i = 0; i <= n; i++) { const s = a + (b - a) * i / n, y = o.h * prof(s) * up * .97, k = Math.sin(Math.PI * Math.min(1, .12 + i / n * .95)) * (sp && i % 2 ? .68 : 1); P.push(bx(s), y, 0, bx(s) - .03 * (i / n + .4), y + up * h * k, 0); if (i) { const q = i * 2; I.push(q - 2, q - 1, q, q, q - 1, q + 1); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); g.add(new THREE.Mesh(q, fm)); };
  if (o.eel) { strip(.35, .98, 1, .035); strip(.45, .98, -1, .035); }
  else if (o.rear) { strip(.72, .9, 1, .07); strip(.74, .9, -1, .06); }
  else { strip(.28, .58, 1, o.spiny * .62, 1); strip(.6, .85, 1, o.spiny * .7); strip(.64, .84, -1, o.spiny * .6); }
  const t = o.tail, x = bx(1); const q = [x + .03, 0, x - .02, .02, x - t * .75, t * .62, x - t * .98, t * .66, x - t * .82, t * .28, x - t * .66, 0, x - t * .82, -t * .28, x - t * .98, -t * .66, x - t * .75, -t * .62, x - .02, -.02]; fin(o.eel ? [x + .04, 0, x, .035, x - .05, .03, x - .07, 0, x - .05, -.03, x, -.035] : q);
  for (const s of [1, -1]) { const p = fin([0, 0, -.05, .018, -.115, .005, -.12, -.03, -.07, -.05]); p.position.set(bx(.26), -.25 * o.h, s * o.w * .82); p.rotation.set(0, s * .5, 0); const v = fin([0, 0, -.03, -.045, -.08, -.05, -.06, -.01]); v.position.set(bx(o.rear ? .55 : .34), -o.h * .86, s * .015); v.rotation.x = s * -.35;
    const r = (.0135 + .01 * Math.min(1, o.h * 4)) * (o.eyeR || 1) * (o.long ? .8 : 1), E = new THREE.Group(); E.add(new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), new THREE.MeshStandardMaterial({color: o.eye || '#d8b64a', roughness: .12, emissive: o.eye ? '#8fb7c8' : '#000', emissiveIntensity: .5})));
    const pu = new THREE.Mesh(new THREE.SphereGeometry(r * .62, 14, 10), new THREE.MeshStandardMaterial({color: '#050608', roughness: .05})); pu.position.set(0, 0, s * r * .5); E.add(pu); const es = .1 + (o.long ? .045 : .015); E.position.set(bx(es), o.h * prof(es) * .36, s * o.w * Math.pow(prof(es), .8) * .84); g.add(E);
    if (o.ear) { const e = new THREE.Mesh(new THREE.SphereGeometry(.022, 14, 10), new THREE.MeshStandardMaterial({color: o.ear, roughness: .3})); e.scale.set(1, 1.1, .3); e.position.set(bx(.235), .03, s * o.w * .95); g.add(e); } }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(o.w * .5, .006, 8, 20, Math.PI), new THREE.MeshStandardMaterial({color: '#5a2f28', roughness: .4})); mouth.rotation.set(Math.PI / 2, 0, -Math.PI / 2); mouth.position.set(.486 - (o.long ? .02 : 0), -o.h * .1, 0); g.add(mouth);
  if (o.long) for (let i = 0; i < 14; i++) { const z = (i % 2 ? 1 : -1), k = (i >> 1) / 7, tt = new THREE.Mesh(new THREE.ConeGeometry(.0028, .013, 6), new THREE.MeshStandardMaterial({color: '#fff'})); tt.position.set(.47 - k * .075, -o.h * .1 + .006, z * (o.w * .32 + k * .012)); g.add(tt); }
  g.traverse(m => { if (m.isMesh) m.frustumCulled = false; }); return g;
}
function boot() { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({color: '#4b3a26', roughness: .8}), s = new THREE.MeshStandardMaterial({color: '#1c1a17', roughness: .9}), w = new THREE.MeshStandardMaterial({color: '#3f6b2d', roughness: .9}), a = (G, M, p, r = [0, 0, 0], k = [1, 1, 1]) => { const q = new THREE.Mesh(G, M); q.position.set(...p); q.rotation.set(...r); q.scale.set(...k); g.add(q); };
  a(new THREE.CylinderGeometry(.13, .14, .42, 28, 1, true), new THREE.MeshStandardMaterial({color: '#4b3a26', roughness: .8, side: 2}), [-.1, .18, 0]); a(new THREE.TorusGeometry(.13, .018, 10, 28), m, [-.1, .39, 0], [Math.PI / 2, 0, 0]); a(new THREE.SphereGeometry(.15, 26, 18), m, [.12, -.05, 0], [0, 0, 0], [1.45, .72, .92]); a(new THREE.SphereGeometry(.15, 24, 16), m, [-.1, -.03, 0], [0, 0, 0], [1, .9, .95]); a(new THREE.BoxGeometry(.5, .045, .25), s, [.07, -.155, 0]);
  for (let i = 0; i < 4; i++) a(new THREE.TorusGeometry(.05, .008, 6, 16), new THREE.MeshStandardMaterial({color: '#c9b27a'}), [.035 + i * .03, .2 - i * .055, 0], [0, Math.PI / 2, .3]); for (let i = 0; i < 6; i++) a(new THREE.ConeGeometry(.012, .3, 6), w, [-.2 + i * .08, -.1 + .05 * (i % 3), .12 * (i % 2 ? 1 : -1)], [i, 0, i * 1.3]); return g; }
function lostRod() { const g = new THREE.Group(), r = makeRod(THREE); r.rotation.y = Math.PI / 2; r.scale.setScalar(1.5); r.position.set(-.4, 0, 0); g.add(r); const w = new THREE.MeshStandardMaterial({color: '#3f6b2d', roughness: .9}); for (let i = 0; i < 7; i++) { const q = new THREE.Mesh(new THREE.ConeGeometry(.01, .26, 6), w); q.position.set(-.45 + i * .11, -.06, .02 * (i % 3 - 1)); q.rotation.set(i, 0, 2.6 + .5 * (i % 3)); g.add(q); } return g; }
