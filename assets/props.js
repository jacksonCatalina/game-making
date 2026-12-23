/* Models built in code, real-world size in metres (Y up).
   makeFishFinder(THREE)  Vexilar FL-8 SLT in its blue soft pack, faces +Z
   makeShack(THREE, {guy1, guy2, bean})  Clam C-560 set up for two; each item is a named child.
                         Pass loaded models (each guy with his chair) to seat them; shack.userData.eyes has their eye points.
   makeBeer(THREE, kind)  one drink: busch_light, coors_stubby, coors_banquet (can), loko_red, loko_blue, loko_green, crappy_40
   makeBeers(THREE)       a line-up of them
   makeChair(THREE)       the Otter chair on its own
   Bean's and the guys' files are in units of 10 cm: scale them by 0.1 to match. */
{
let T;
const cache = {};
const mat = (c, rough = .7, o = {}) => cache[c + '|' + rough + JSON.stringify(o)] ??= new T.MeshStandardMaterial({color: c, roughness: rough, ...o});
const v3 = p => new T.Vector3(...p);
function rnd(seed) { return () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; }; }

// ---------- helpers ----------
function put(g, geo, m, p = [0, 0, 0], rot = [0, 0, 0], name = '') {
  const o = new T.Mesh(geo, m); o.position.set(...p); o.rotation.set(...rot); o.name = name;
  o.castShadow = o.receiveShadow = true; g.add(o); return o;
}
function group(name, p = [0, 0, 0], ry = 0) { const g = new T.Group(); g.name = name; g.position.set(...p); g.rotation.y = ry; return g; }
function rrect(w, h, r) {
  const s = new T.Shape(), x = w / 2, y = h / 2; r = Math.min(r, x, y);
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s;
}
/* box with soft edges, centred */
function rbox(w, h, d, r = .01, bevel = Math.min(r * .6, d * .3)) {
  const g = new T.ExtrudeGeometry(rrect(w - 2 * bevel, h - 2 * bevel, r), {depth: d - 2 * bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 6});
  g.translate(0, 0, -(d / 2 - bevel)); return g;
}
function rod(g, a, b, r, m, seg = 10) {
  a = v3(a); b = v3(b); const d = b.clone().sub(a);
  const o = put(g, new T.CylinderGeometry(r, r, d.length(), seg), m); o.position.copy(a).addScaledVector(d, .5);
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return o;
}
function tube(g, pts, r, m, closed = false, n = 80) { return put(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v3), closed), n, r, 8, closed), m); }
function canvas(w, h, draw, color = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); if (color) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
function text(x, s, px, py, size, col, o = {}) {
  x.save(); x.translate(px, py); if (o.turn) x.rotate(o.turn); x.scale(o.wide ?? 1.15, 1);
  x.font = `${o.style ?? ''} ${o.weight ?? 700} ${size}px "Helvetica Neue",Arial,sans-serif`; x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 0, 0); x.restore();
}
function label(g, w, h, draw, p, rot, bg = null, px = 256) {
  const t = canvas(px, Math.round(px * h / w), (x, W, H) => { if (bg) { x.fillStyle = bg; x.fillRect(0, 0, W, H); } draw(x, W, H); });
  const o = put(g, new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({map: t, transparent: !bg, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2}), p, rot); o.castShadow = false; return o;
}
const weave = () => cache.weave ??= (() => { const t = canvas(64, 64, (x) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { const k = (i + j) % 2 ? 175 : 95; x.fillStyle = `rgb(${k},${k},${k})`; x.fillRect(i * 4, j * 4, 3.4, 3.4); } }, false); t.wrapS = t.wrapT = T.RepeatWrapping; return t; })();

// ---------- FL-8 head unit: 6 x 4.4 x 2.5 in, front face at z = 0 ----------
const PX = .000242;                       // metres per pixel of the reference photo
function headUnit(m18) {                  // m18: the FL-18 face, three knobs and a lit dial
  const g = group('fl8_head'), black = mat('#17181a', .62), W = .147, H = .112, D = .064;
  put(g, rbox(W, H, D, .004, .0015), black, [0, 0, -D / 2]);
  const face = canvas(1210, 930, (x) => {
    x.fillStyle = '#17181a'; x.fillRect(0, 0, 1210, 930);
    const r = rnd(5); for (let i = 0; i < 26000; i++) { x.fillStyle = r() > .5 ? '#22242688' : '#0c0d0e88'; x.fillRect(r() * 1210, r() * 930, 4, 3); }
    x.scale(2, 2); x.translate(-430, -645);            // now in photo pixels
    x.fillStyle = '#101113'; x.fillRect(872, 662, 152, 440);
    const wht = '#e9e9e4', yel = '#e8b13c', cx = 645, cy = 880;
    x.fillStyle = '#0b0b0c'; x.beginPath(); x.arc(cx, cy, 190, 0, 7); x.fill();
    x.fillStyle = '#191a1c'; x.beginPath(); x.arc(cx, cy, 134, 0, 7); x.fill();
    const at = (a, r) => [cx + Math.sin(a) * r, cy - Math.cos(a) * r];
    const tick = (a, r0, r1, w) => { x.lineWidth = w; x.beginPath(); x.moveTo(...at(a, r0)); x.lineTo(...at(a, r1)); x.stroke(); };
    x.strokeStyle = wht; const full = 6.09;             // the scale stops just short of a full turn
    for (let i = 0; i <= 20; i++) tick(i / 20 * full, i % 5 ? 121 : 118, 130, i % 5 ? 2 : 4);
    x.lineWidth = 2.5; x.beginPath(); x.arc(cx, cy, 97, -Math.PI / 2, full - Math.PI / 2); x.stroke();
    for (let i = 0; i <= 30; i++) tick(i / 30 * full, i % 5 ? 93 : 90, i % 5 ? 98 : 102, i % 5 ? 1.5 : 3);
    for (const n of [0, 5, 10, 15, 20]) text(x, n, ...at(n / 20 * full, 110), 13, wht);
    for (const n of [0, 5, 10, 15, 20, 25, 30]) text(x, n, ...at(n / 30 * full - (n === 30 ? .12 : 0), 79), 13, yel);
    [['#d8323c', 577], ['#ee7a35', 626], ['#4fd45a', 675]].forEach(([c, X]) => { x.fillStyle = c; x.fillRect(X, 877, 44, 12); });
    x.fillStyle = wht; x.beginPath(); x.moveTo(634, 822); x.quadraticCurveTo(650, 806, 656, 814); x.quadraticCurveTo(650, 822, 664, 830); x.lineTo(652, 834); x.quadraticCurveTo(656, 850, 646, 866); x.quadraticCurveTo(644, 846, 630, 838); x.lineTo(640, 830); x.fill();
    text(x, 'vexilar', cx, 911, 30, wht, {weight: 900, wide: 1.02}); text(x, m18 ? 'FL-18' : 'FL-8', cx - (m18 ? 0 : 14), 943, 18, wht); if (!m18) text(x, 'SLT', cx + 32, 946, 11, wht);
    if (m18) for (const [a, b, c] of [[-.05, .07, '#ff3b2a'], [2.62, 2.72, '#3dff62'], [2.72, 2.8, '#ff9a2e'], [3.55, 3.95, '#ff3b2a'], [3.95, 4.05, '#ff9a2e'], [4.05, 4.2, '#3dff62']]) { x.strokeStyle = c; x.lineWidth = 8; x.beginPath(); x.arc(cx, cy, 88, a - Math.PI / 2, b - Math.PI / 2); x.stroke(); }
    if (m18) { text(x, 'GAIN', 952, 684, 15, wht, {wide: 1.3}); text(x, 'RANGE', 952, 822, 15, wht, {wide: 1.3}); text(x, 'MODE', 952, 960, 15, wht, {wide: 1.3});
      for (const [Y, n] of [[750, 10], [888, 6], [1026, 5]]) for (let i = 0; i <= n; i++) { const a = -2.2 + i * 4.4 / n; x.save(); x.translate(952 + Math.sin(a) * 47, Y - Math.cos(a) * 47); x.rotate(a); x.fillStyle = i % 2 ? yel : wht; x.fillRect(-2.5, -6, 5, 11); x.restore(); } return; }
    text(x, 'GAIN', 958, 687, 15, wht, {wide: 1.3});
    for (let i = 0; i <= 10; i += 1) { const a = -2.3 + i * .46, X = 957 + Math.sin(a) * 52, Y = 762 - Math.cos(a) * 52; if (i % 2 || i === 5) { x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = wht; x.fillRect(-4, -6, 8, 12); x.restore(); } else text(x, i, X, Y, 14, wht); }
    text(x, 'POWER', 947, 943, 14, wht, {wide: 1.3}); text(x, 'S', 913, 958, 11, wht); text(x, 'OFF', 946, 958, 11, wht); text(x, 'D', 981, 958, 11, yel);
    [['4', 899, 994, wht], ['2', 911, 979, wht], ['1', 926, 969, wht], ['1', 966, 970, yel], ['2', 982, 981, yel], ['4', 991, 996, yel]].forEach(a => text(x, a[0], a[1], a[2], 13, a[3]));
    text(x, 'RANGE', 942, 1087, 15, wht, {wide: 1.3});
  });
  put(g, new T.PlaneGeometry(W - .003, H - .003), new T.MeshStandardMaterial({map: face, roughness: .6, emissive: '#fff', emissiveMap: face, emissiveIntensity: m18 ? .55 : .12}), [0, 0, .0006]);
  const P = (x, y, z = 0) => [(x - 732.5) * PX, (877.5 - y) * PX, z];
  // rubber bezel with grip notches
  const o = 225 * PX, s = new T.Shape(); const N = 240;
  for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, k = (i % 20 < 2) ? o - .0014 : o; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * k, Math.sin(a) * k); }
  const hole = new T.Path(); hole.absarc(0, 0, o - .0055, 0, Math.PI * 2, true); s.holes.push(hole);
  const rub = mat('#1d1e20', .8);
  put(g, new T.ExtrudeGeometry(s, {depth: .021, bevelSize: .0008, bevelThickness: .0008, bevelSegments: 2, curveSegments: 60}), rub, P(645, 880, 0));
  put(g, new T.LatheGeometry([[o - .005, .021], [o - .009, .019], [.0385, .005], [.0375, .001]].map(a => new T.Vector2(...a)), 72), mat('#1d1e20', .8, {side: 2}), P(645, 880, 0), [Math.PI / 2, 0, 0]);
  put(g, new T.CircleGeometry(.0385, 48), new T.MeshPhysicalMaterial({color: '#fff', transparent: true, opacity: .1, roughness: .04}), P(645, 880, .004)).castShadow = false;
  const knob = (x, y, r, turn) => {
    const k = group('knob', P(x, y, 0)); k.rotation.z = turn; const m = mat('#0f1011', .45);
    put(k, new T.CylinderGeometry(r, r * 1.12, .006, 28), m, [0, 0, .003], [Math.PI / 2, 0, 0]);
    put(k, rbox(r * .62, r * 2, .008, .002, .001), m, [0, 0, .009]);
    put(k, new T.BoxGeometry(.0011, r * .8, .0004), mat('#f2f2ee', .5), [0, r * .55, .0132]); g.add(k);
  };
  if (m18) { knob(952, 750, .0088, .5); knob(952, 888, .0088, -.6); knob(952, 1026, .0088, .9); return g; }
  knob(957, 762, .0093, .6); knob(948, 1020, .0088, 0);
  put(g, rbox(.0135, .0105, .004, .001, .0006), mat('#e9a820', .5), P(950, 890, .001));
  label(g, .012, .009, (x, w, h) => text(x, 'I.R.', w / 2, h / 2, 74, '#1a1a1a', {weight: 900}), P(950, 890, .0033), [0, 0, 0]);
  put(g, new T.SphereGeometry(.0012, 10, 8), mat('#6d6f70', .4), P(908, 846, .0005));
  return g;
}

// ---------- blue soft pack ----------
const BAG = {w: .1125, d: .098, h: .24};
function bagPoint(a, t) {                  // a: angle round, t: 0 floor .. 1 top
  const k = t < .5 ? .93 + .07 * Math.sin(t * Math.PI) : Math.pow(Math.max(1 - Math.pow((t - .5) / .5, 2.5), 0), .5);
  const dz = k * (1 - .42 * t * t), e = .72, c = Math.cos(a), s = Math.sin(a);
  const w = 1 + .012 * Math.sin(a * 7 + t * 9) * Math.sin(t * 3.1) + .007 * Math.sin(a * 13 - t * 21) * t;
  return [Math.sign(c) * Math.pow(Math.abs(c), e) * BAG.w * k * w, t * BAG.h, Math.sign(s) * Math.pow(Math.abs(s), e) * BAG.d * dz * w];
}
const OPEN = [[372,600],[384,700],[405,830],[440,970],[490,1085],[560,1160],[650,1212],[740,1230],[840,1212],[945,1160],[1020,1070],[1062,940],[1088,800],[1108,680],[1112,560],[1040,520],[930,492],[800,478],[660,482],[550,500],[450,545]]
  .map(([x, y]) => [(x - 740) * PX, (1355 - y) * PX]);
function frontZ(x, y) {                    // z of the bag front at a given x, y
  const t = y / BAG.h; let lo = 0, hi = Math.PI / 2; const s = Math.sign(x) || 1;
  for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (bagPoint(m, t)[0] > Math.abs(x)) lo = m; else hi = m; }
  return bagPoint(s > 0 ? lo : Math.PI - lo, t)[2];
}
function softPack() {
  const g = group('soft_pack'), blue = '#1c5fd0';
  const skin = canvas(1024, 1024, (x, W, H) => {
    x.fillStyle = blue; x.fillRect(0, 0, W, H);
    const r = rnd(9); for (let i = 0; i < 9000; i++) { x.fillStyle = r() > .5 ? '#2f74e022' : '#0a3a9a22'; x.fillRect(r() * W, r() * H, 9, 3); }
    x.fillStyle = '#17181b'; x.fillRect(0, H * .885, W, H);        // black base
    x.globalCompositeOperation = 'destination-out'; x.beginPath();
    const X = p => (p[0] / (BAG.w * 2.1) + .5) * W, Y = p => (1 - p[1] / BAG.h) * H;
    const n = OPEN.length; for (let i = 0; i <= n; i++) { const p = OPEN[i % n], q = OPEN[(i + 1) % n], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; i ? x.quadraticCurveTo(X(p), Y(p), X(m), Y(m)) : x.moveTo(X(m), Y(m)); }
    x.fill();
  });
  const half = (a0, a1, front) => {
    const nu = 90, nv = 60, pos = [], uv = [], idx = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const p = bagPoint(a0 + (a1 - a0) * i / nu, 1 - Math.pow(1 - j / nv, 1.6)); pos.push(...p);
      uv.push(front ? p[0] / (BAG.w * 2.1) + .5 : .02, p[1] / BAG.h);
      if (i < nu && j < nv) { const k = j * (nu + 1) + i; idx.push(k, k + nu + 1, k + 1, k + 1, k + nu + 1, k + nu + 2); }
    }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); q.setIndex(idx); q.computeVertexNormals(); return q;
  };
  const bump = weave().clone(); bump.repeat.set(26, 26);
  const cloth = new T.MeshStandardMaterial({map: skin, alphaTest: .5, roughness: .85, side: 2, bumpMap: bump, bumpScale: .6});
  put(g, half(0, Math.PI, true), cloth); put(g, half(Math.PI, Math.PI * 2, false), cloth);
  put(g, new T.CylinderGeometry(BAG.w * .93, BAG.w * .9, .008, 40), mat('#131416', .9), [0, .005, 0]).scale.z = .86;
  // zips and handle
  const zip = mat('#0e0f10', .5);
  tube(g, OPEN.map(([x, y]) => [x, y, frontZ(x, y) + .001]), .0028, zip, true, 220);
  const seam = []; for (let i = 0; i <= 20; i++) seam.push(bagPoint(0, .1 + .895 * i / 20)); for (let i = 20; i >= 0; i--) { const p = bagPoint(Math.PI, .1 + .895 * i / 20); if (i < 20) seam.push(p); }
  tube(g, seam, .0032, zip, false, 160);
  const strap = tube(g, [bagPoint(Math.PI + .3, .5), bagPoint(Math.PI + .3, .68), [-.088, .225, -.03], [-.045, .278, -.034], [.02, .285, -.034], [.075, .245, -.03], bagPoint(-.3, .68), bagPoint(-.3, .5)], .0052, mat('#121314', .95), false, 90); strap.scale.z = 1;
  put(g, rbox(.022, .007, .003, .003), mat('#161719', .4, {metalness: .6}), [-.095, .176, frontZ(-.09, .176) + .008], [0, -.4, .3]);
  put(g, rbox(.017, .036, .004, .003), mat('#141516', .95), [.081, .174, frontZ(.081, .174) + .003], [-.3, .4, .06]);
  // clear window rolled back over the head unit
  const vg = new T.PlaneGeometry(.155, .042, 40, 12), vp = vg.attributes.position;
  for (let i = 0; i < vp.count; i++) { const x = vp.getX(i), y = vp.getY(i); vp.setZ(i, .005 * Math.sin(x * 95 + y * 60) + .003 * Math.sin(x * 210 - y * 170) - x * x * 2.2); } vg.computeVertexNormals();
  put(g, vg, new T.MeshPhysicalMaterial({color: '#dfe3e2', transparent: true, opacity: .3, roughness: .08, side: 2, clearcoat: 1}), [0, .186, .055], [-.55, 0, -.04]).castShadow = false;
  const h = headUnit(); h.position.set((732.5 - 740) * PX, (1355 - 877.5) * PX, .06); h.rotation.x = -.05; g.add(h);
  return g;
}

// ---------- things in the shack ----------
function blueBox() {                       // Vexilar FL-18 in its molded blue Genz box
  const g = group('flasher_box'), b = mat('#1b4e9e', .42), in_ = mat('#123a78', .5), k = mat('#111214', .55), chrome = mat('#d5d9dc', .22, {metalness: .9});
  const tub = group('tub', [0, .172, .02]); tub.rotation.x = -.36; g.add(tub);
  const ring = (w, h, r, d, z, m, bev, holes = [[.232, .292, .03, 0]]) => { const s = rrect(w, h, r); for (const [W, H, R, y] of holes) s.holes.push(new T.Path(rrect(W, H, R).getPoints(8).map(p => new T.Vector2(p.x, p.y + y)))); return put(tub, new T.ExtrudeGeometry(s, {depth: d, bevelSize: bev, bevelThickness: bev, bevelSegments: 4, curveSegments: 10}), m, [0, 0, z]); };
  ring(.268, .328, .04, .010, -.004, b, .006);                                   // rolled rim
  ring(.258, .318, .036, .085, -.092, b, .002); ring(.258, .318, .036, .008, -.1, b, .006, []);   // deep walls and back
  put(tub, new T.PlaneGeometry(.235, .295), in_, [0, 0, -.085]);
  const shelf = rrect(.229, .078, .024); shelf.holes.push(new T.Path(rrect(.165, .032, .015).getPoints(8)));    // carry handle
  put(tub, new T.ExtrudeGeometry(shelf, {depth: .05, bevelSize: .003, bevelThickness: .003, bevelSegments: 3, curveSegments: 10}), b, [0, .104, -.065]); put(tub, new T.PlaneGeometry(.17, .036), mat('#061226', .9), [0, .104, -.06]);
  const u = headUnit(true); u.scale.setScalar(1.2); u.position.set(0, -.03, -.008); tub.add(u);
  for (const s of [-1, 1]) { put(tub, rbox(.007, .085, .05, .003), k, [s * .096, -.045, -.03]); const q = put(tub, new T.CylinderGeometry(.013, .013, .012, 18), k, [s * .104, -.03, -.018], [0, 0, Math.PI / 2]); q.name = 'side_knob'; }
  put(tub, rbox(.2, .006, .05, .003), k, [0, -.108, -.035]);
  for (const [x, y] of [[-.112, .142], [.112, .142], [-.112, -.142], [.112, -.142]]) put(tub, new T.SphereGeometry(.0042, 14, 10), chrome, [x * 1.08, y * 1.08, .011]).scale.z = .5;
  put(g, rbox(.225, .085, .12, .02), b, [0, .043, -.085]);                       // battery foot behind
  tube(tub, [[-.126, -.12, .013], [-.07, -.128, .022], [-.02, -.138, .026], [.004, -.152, .025]], .0026, k); put(tub, new T.SphereGeometry(.0085, 16, 12), k, [.006, -.156, .025]); put(tub, new T.CylinderGeometry(.005, .006, .012, 14), k, [.006, -.168, .025]);
  tube(g, [[.006, .012, .088], [.02, .006, .13], [.06, .005, .17], [.075, .005, .2]], .0024, k);
  tube(g, [[.06, .07, -.12], [.15, .012, -.13], [.2, .006, -.04], [.215, .006, .12], [.245, .004, .225], [.262, -.03, .24], [.262, -.45, .24]], .0032, k);   // transducer cable, down the hole
  return g;
}
function heater() {                        // red tower heater, glowing element on the front
  const g = group('heater'), red = mat('#b3201c', .42), blk = mat('#17181a', .6), sil = mat('#aeb4b8', .4, {metalness: .4});
  put(g, rbox(.25, .07, .25, .02), blk, [0, .035, 0]); put(g, rbox(.245, .085, .245, .025), red, [0, .1, 0]);
  put(g, rbox(.225, .05, .225, .02), blk, [0, .165, 0]);
  put(g, rbox(.19, .21, .06, .012), blk, [0, .29, -.075]);
  for (const s of [-1, 1]) { put(g, rbox(.012, .21, .15, .004), sil, [s * .108, .29, -.035]); for (let i = 0; i < 3; i++) put(g, new T.BoxGeometry(.003, .03, .06), blk, [s * .115, .24 + i * .05, -.03]); rod(g, [s * .098, .18, .095], [s * .098, .4, .095], .006, red); }
  put(g, new T.CylinderGeometry(.075, .075, .2, 32, 1, true, -1.6, 3.2), mat('#c9ccd0', .18, {metalness: 1, side: 2}), [0, .29, .0], [0, Math.PI, 0]);
  const glow = canvas(128, 128, (x) => { x.fillStyle = '#c92a08'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 128; i += 6) for (let j = 0; j < 128; j += 6) { x.fillStyle = (i + j) % 12 ? '#ff8a3a' : '#ffc27a'; x.fillRect(i, j, 4, 4); } });
  glow.wrapS = glow.wrapT = T.RepeatWrapping; glow.repeat.set(3, 2);
  put(g, new T.CylinderGeometry(.045, .045, .15, 28), new T.MeshStandardMaterial({color: '#200', emissive: '#fff', emissiveMap: glow, emissiveIntensity: 1.5}), [0, .28, .035], [0, 0, 0], 'element').castShadow = false;
  put(g, new T.CylinderGeometry(.05, .05, .015, 28), sil, [0, .362, .035]);
  for (let i = 0; i < 8; i++) tube(g, [[-.098, .195 + i * .027, .07], [-.075, .195 + i * .027, .108], [0, .195 + i * .027, .12], [.075, .195 + i * .027, .108], [.098, .195 + i * .027, .07]], .0016, blk, false, 20);
  for (let i = -3; i <= 3; i++) rod(g, [i * .026, .19, .121 - i * i * .0018], [i * .026, .39, .121 - i * i * .0018], .0014, blk, 6);
  put(g, rbox(.24, .05, .235, .02), red, [0, .418, 0]); put(g, rbox(.2, .03, .2, .02), blk, [0, .455, 0]);
  tube(g, [[-.06, .465, 0], [-.05, .51, 0], [.05, .51, 0], [.06, .465, 0]], .013, blk, false, 30);
  label(g, .12, .025, (x, w, h) => text(x, 'MR. HEATER', w / 2, h / 2, 34, '#eee', {weight: 900}), [0, .1, .1235], [0, 0, 0]);
  return g;
}
function table() {
  const g = group('table'), top = mat('#d6d0c2', .75), leg = mat('#3b3e42', .45, {metalness: .5}), L = 1.22, H = .72;
  const slab = rbox(L / 2 - .001, .6, .04, .035); for (const s of [-1, 1]) put(g, slab, top, [s * L / 4, H, 0], [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) { const x = s * .5;
    for (const z of [-.22, .22]) { rod(g, [x, .012, z], [x, H - .02, z], .0125, leg); }
    rod(g, [x, .03, -.22], [x, .03, .22], .011, leg); rod(g, [x, .4, -.22], [x, .4, .22], .009, leg); rod(g, [x, .4, 0], [s * .2, H - .03, 0], .007, leg); }
  label(g, .09, .018, (x, w, h) => text(x, 'LIFETIME', w / 2, h / 2, 34, '#ddd'), [-.42, H, .3015], [0, 0, 0], '#222');
  return g;
}
function tv() {
  const g = group('tv'), b = mat('#0c0d0f', .4);
  put(g, rbox(.73, .43, .035, .006), b, [0, .265, 0]); put(g, new T.PlaneGeometry(.705, .395), mat('#040507', .12), [0, .272, .0181], [0, 0, 0], 'screen');
  label(g, .03, .012, (x, w, h) => text(x, 'LG', w / 2, h / 2, 80, '#999'), [0, .061, .0185], [0, 0, 0]);
  for (const s of [-1, 1]) { rod(g, [s * .26, .055, 0], [s * .27, .006, .1], .006, b); rod(g, [s * .26, .055, 0], [s * .27, .006, -.08], .006, b); } return g;
}
function speaker() { const g = group('red_battery_light'), r = mat('#c4211d', .45), b = mat('#16171a', .6);
  put(g, rbox(.16, .07, .13, .015), b, [0, .035, 0]); put(g, rbox(.11, .06, .09, .012), r, [0, .1, 0]); put(g, rbox(.12, .018, .1, .008), b, [0, .135, 0]); label(g, .05, .02, (x, w, h) => text(x, 'M18', w / 2, h / 2, 70, '#eee'), [0, .035, .0655], [0, 0, 0], '#333'); return g; }
function lunchBag() { const g = group('gear_bag'), b = mat('#17181a', .9); put(g, rbox(.19, .18, .15, .03), b, [0, .09, 0]); put(g, rbox(.05, .13, .153, .015), mat('#c3cf1c', .8), [-.072, .08, 0]); tube(g, [[-.05, .175, 0], [-.03, .205, 0], [.03, .205, 0], [.05, .175, 0]], .007, b, false, 24); return g; }
function jug() { const g = group('water_jug'), m = new T.MeshPhysicalMaterial({color: '#dfe8ee', transparent: true, opacity: .55, roughness: .35});
  put(g, new T.LatheGeometry([[0, 0], [.07, 0], [.075, .01], [.075, .15], [.068, .175], [.03, .225], [.02, .235], [.02, .25], [0, .25]].map(a => new T.Vector2(...a)), 28), m);
  tube(g, [[.028, .228, 0], [.066, .222, 0], [.078, .19, 0], [.071, .15, 0]], .009, m, false, 24); put(g, new T.CylinderGeometry(.021, .021, .018, 20), mat('#e8eef2', .5), [0, .256, 0]);
  label(g, .07, .07, (x, w, h) => { x.fillStyle = '#2458a8'; x.fillRect(0, h * .3, w, h * .45); text(x, 'WATER', w / 2, h * .52, 52, '#fff'); }, [0, .08, .0765], [0, 0, 0], '#f3f3f0'); return g; }
function tackle() { const g = group('tackle_box'); put(g, rbox(.3, .1, .18, .015), mat('#d9d6d0', .6), [0, .05, 0]); put(g, rbox(.31, .09, .19, .025), mat('#97201f', .5), [0, .145, 0]); put(g, rbox(.12, .025, .03, .01), mat('#e6e2da', .6), [0, .2, 0]); put(g, rbox(.05, .035, .01, .004), mat('#e6e2da', .6), [0, .105, .097]); return g; }
function chair() {
  const g = group('chair'), f = mat('#17181a', .5, {metalness: .3}), blue = mat('#1d3c94', .9, {side: 2});
  const sag = (w, h, k) => { const p = new T.PlaneGeometry(w, h, 14, 14), a = p.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, -k * (1 - (2 * a.getX(i) / w) ** 2) * (1 - .5 * (2 * a.getY(i) / h) ** 2)); p.computeVertexNormals(); return p; };
  put(g, sag(.52, .46, .05), blue, [0, .43, 0], [-Math.PI / 2 - .06, 0, 0]);
  put(g, sag(.54, .5, .05), blue, [0, .71, -.27], [-.2, 0, 0]);
  const txt = label(g, .3, .1, (x, w, h) => text(x, 'Otter', w / 2, h / 2, 84, '#f2f2f2', {weight: 900, style: 'italic'}), [0, .82, -.262], [-.2, 0, 0]); txt.position.z += .0;
  for (const s of [-1, 1]) { rod(g, [s * .27, .02, .24], [s * .27, .45, -.24], .011, f); rod(g, [s * .27, .02, -.26], [s * .27, .45, .23], .011, f); rod(g, [s * .27, .42, -.22], [s * .27, .97, -.33], .011, f); rod(g, [s * .27, .44, .23], [s * .3, .62, .23], .011, f); rod(g, [s * .3, .64, .25], [s * .28, .68, -.27], .02, f); }
  rod(g, [-.27, .02, .24], [.27, .42, .23], .01, f); rod(g, [.27, .02, .24], [-.27, .42, .23], .01, f); rod(g, [-.27, .02, -.26], [.27, .42, -.24], .01, f); rod(g, [.27, .02, -.26], [-.27, .42, -.24], .01, f);
  return g;
}

// ---------- shelter ----------
const S = {half: 1.143, eave: 1.6, peak: 2.03, bulge: .17};      // 90 x 90 in, 80 in tall
const STRIPS = [[-.63, -1.02, -.23, .06], [.23, -1.02, .63, .06]], HOLES = [[-.43, -.2], [.43, -.2]], HOLE_R = .125;
function toothed(P, x0, z0, x1, z1) {      // jigsaw edge like interlocking foam tiles
  const pts = []; const side = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), n = Math.round(L / .085), dx = (bx - ax) / L, dz = (bz - az) / L, st = L / n;
    for (let i = 0; i < n; i++) for (const [t, o] of [[.12, 0], [.34, 0], [.27, .026], [.73, .026], [.66, 0]]) pts.push(new T.Vector2(ax + dx * (i + t) * st - dz * o, az + dz * (i + t) * st + dx * o)); };
  side(x0, z0, x1, z0); side(x1, z0, x1, z1); side(x1, z1, x0, z1); side(x0, z1, x0, z0); P.setFromPoints(pts); P.closePath(); return P;
}
function fabric(n, f) {                    // f(u,v) -> point; n x n grid
  const g = new T.PlaneGeometry(1, 1, n, n), a = g.attributes.position, u = g.attributes.uv;
  for (let i = 0; i < a.count; i++) a.setXYZ(i, ...f(u.getX(i), u.getY(i))); g.computeVertexNormals(); return g;
}
function shelter() {
  const g = group('shelter'), h = S.half;
  const quilt = canvas(512, 512, (x) => { x.fillStyle = '#999'; x.fillRect(0, 0, 512, 512); const r = rnd(3); for (let i = 0; i < 500; i++) { const k = 110 + r() * 80 | 0; x.strokeStyle = `rgba(${k},${k},${k},.25)`; x.lineWidth = 3 + r() * 8; x.beginPath(); const a = r() * 512, b = r() * 512; x.moveTo(a, b); x.lineTo(a + r() * 60 - 30, b + r() * 60 - 30); x.stroke(); }
    x.strokeStyle = '#333'; x.lineWidth = 3; for (let i = -512; i < 1024; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 512, 512); x.moveTo(i, 0); x.lineTo(i - 512, 512); x.stroke(); } }, false);
  quilt.wrapS = quilt.wrapT = T.RepeatWrapping; quilt.repeat.set(2, 1.5);
  const skin = (outside, door) => canvas(1024, 720, (x, W, H) => {
    x.fillStyle = outside ? '#1667b8' : '#14569b'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#131518'; const c = outside ? 120 : 48;
    for (const [a, b, s, t] of [[0, 0, 1, 1], [W, 0, -1, 1], [0, H, 1, -1], [W, H, -1, -1]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(a + s * c, b); x.lineTo(a, b + t * c); x.fill(); }
    if (outside) { x.fillRect(0, H - 46, W, 46); x.fillRect(0, 0, W, 26); }
    if (door) { x.strokeStyle = '#0b0c0e'; x.lineWidth = 8; x.beginPath(); x.moveTo(185, H - 26); x.lineTo(185, 150); x.quadraticCurveTo(185, 70, 265, 70); x.lineTo(395, 70); x.quadraticCurveTo(475, 70, 475, 150); x.lineTo(475, H - 26); x.closePath(); x.stroke(); x.fillStyle = '#c9d2da'; x.fillRect(462, 372, 9, 46); }
    if (!door) { x.fillStyle = outside ? '#07090c' : '#0a1522'; x.beginPath(); x.roundRect(W / 2 - 68, 458, 136, 124, 18); x.fill(); x.strokeStyle = '#0a1d36'; x.lineWidth = 5; x.stroke(); }
    if (outside) { text(x, 'CLAM', door ? 730 : 512, 150, 92, '#f4f6f8', {weight: 900, style: 'italic', wide: 1.3}); text(x, 'C-560', door ? 730 : 512, 226, 34, '#c9d6e4', {wide: 1.3}); }
  });
  const inner = [0, 1].map(d => new T.MeshStandardMaterial({map: skin(false, d), roughness: .8, side: 1, bumpMap: quilt, bumpScale: 2.2})), outer = [0, 1].map(d => new T.MeshStandardMaterial({map: skin(true, d), roughness: .75, side: 0, bumpMap: quilt, bumpScale: .8}));
  const pole = mat('#131417', .4, {metalness: .4});
  const wall = (u, v) => { const a = Math.abs(2 * u - 1), b = Math.abs(2 * v - 1), p = 1 - Math.max(a, b), q = Math.sin(Math.min(1, Math.abs(a - b) * 1.6) * Math.PI) * p;
    return [(2 * u - 1) * h, v * S.eave, h + S.bulge * p - .035 * q + .006 * Math.sin(u * 31 + v * 17) * p + .005 * Math.sin(v * 41 - u * 23) * p]; };
  const geo = fabric(48, wall);
  ['front', 'right', 'back', 'left'].forEach((nm, i) => {
    const w = group('wall_' + nm, [0, 0, 0], i * Math.PI / 2), d = i === 3 ? 1 : 0;   // one door, on the left wall between the table and the chairs
    g.add(w);
    for (const m of [outer[d], inner[d]]) { const o = put(w, geo, m); o.castShadow = m === outer[d]; }
    const H = [0, S.eave / 2, h + S.bulge - .03];
    for (const [sx, y] of [[-1, .03], [1, .03], [-1, S.eave - .03], [1, S.eave - .03]]) rod(w, H, [sx * (h - .035), y, h - .035], .0065, pole);
    put(w, rbox(.12, .12, .022, .015), pole, H); put(w, rbox(.09, .09, .03, .012), pole, [0, S.eave / 2, h + S.bulge + .012]);
  });
  const roof = group('roof'); g.add(roof);
  const rg = fabric(40, (u, v) => { const a = 2 * u - 1, b = 1 - 2 * v, p = 1 - Math.max(Math.abs(a), Math.abs(b)); return [a * h, S.eave + (S.peak - S.eave) * p - .03 * Math.sin(Math.min(1, Math.abs(Math.abs(a) - Math.abs(b)) * 1.5) * Math.PI) * p, b * h]; });
  put(roof, rg, new T.MeshStandardMaterial({color: '#17191d', roughness: .85, side: 2, bumpMap: quilt, bumpScale: 1.4}));
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) rod(roof, [0, S.peak - .03, 0], [a * (h - .035), S.eave - .02, b * (h - .035)], .0065, pole);
  put(roof, rbox(.13, .13, .03, .015), pole, [0, S.peak - .03, 0], [Math.PI / 2, 0, 0]);
  return g;
}
function floor() {
  const g = group('ice_floor'), h = S.half;
  const icy = canvas(1024, 1024, (x) => { x.fillStyle = '#c9cfae'; x.fillRect(0, 0, 1024, 1024); const r = rnd(21);
    for (let i = 0; i < 2600; i++) { const X = r() * 1024, Y = r() * 1024, s = 4 + r() * r() * 70, q = x.createRadialGradient(X, Y, 0, X, Y, s); q.addColorStop(0, r() > .5 ? 'rgba(244,247,222,.35)' : 'rgba(140,150,118,.28)'); q.addColorStop(1, 'rgba(200,205,175,0)'); x.fillStyle = q; x.fillRect(X - s, Y - s, 2 * s, 2 * s); }
    for (let i = 0; i < 60; i++) { x.strokeStyle = 'rgba(250,252,235,.35)'; x.lineWidth = 1 + r() * 2; x.beginPath(); let X = r() * 1024, Y = r() * 1024; x.moveTo(X, Y); for (let k = 0; k < 6; k++) x.lineTo(X += r() * 90 - 45, Y += r() * 90 - 45); x.stroke(); } });
  const s = new T.Shape(); s.moveTo(-h, -h); s.lineTo(h, -h); s.lineTo(h, h); s.lineTo(-h, h);
  for (const [x, z] of HOLES) { const p = new T.Path(); p.absarc(x, z, HOLE_R, 0, Math.PI * 2, true); s.holes.push(p); }
  const ig = new T.ShapeGeometry(s, 40); ig.rotateX(Math.PI / 2); const a = ig.attributes.position, u = ig.attributes.uv; for (let i = 0; i < a.count; i++) u.setXY(i, a.getX(i) / (2 * h) + .5, a.getZ(i) / (2 * h) + .5);
  const ice = new T.MeshStandardMaterial({map: icy, emissive: '#fff', emissiveMap: icy, emissiveIntensity: .5, roughness: .35, side: 2}); put(g, ig, ice, [0, 0, 0], [0, 0, 0], 'ice').castShadow = false;
  // shape space x,y was laid down as x,z, so normals point down; flip for lighting
  const nn = ig.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 1, 0); ice.side = 1;
  const wallT = canvas(8, 256, (x) => { const q = x.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, '#a9ac80'); q.addColorStop(.12, '#8f8d55'); q.addColorStop(.4, '#a3994a'); q.addColorStop(1, '#1f2a1a'); x.fillStyle = q; x.fillRect(0, 0, 8, 256); for (let i = 0; i < 256; i += 7) { x.fillStyle = 'rgba(255,255,230,.16)'; x.fillRect(0, i, 8, 2); } });
  HOLES.forEach(([x, z], i) => { const o = group('hole_' + (i + 1), [x, 0, z]); g.add(o);
    put(o, new T.CylinderGeometry(HOLE_R, HOLE_R * .96, .5, 40, 1, true), new T.MeshStandardMaterial({map: wallT, emissive: '#fff', emissiveMap: wallT, emissiveIntensity: .55, side: 1, roughness: .3}), [0, -.25, 0]).castShadow = false;
    put(o, new T.CircleGeometry(HOLE_R, 40), new T.MeshPhysicalMaterial({color: '#27351f', transparent: true, opacity: .4, roughness: .03}), [0, -.05, 0], [-Math.PI / 2, 0, 0], 'water').castShadow = false;
    put(o, new T.CircleGeometry(HOLE_R, 40), new T.MeshBasicMaterial({color: '#1d2a1c'}), [0, -.5, 0], [-Math.PI / 2, 0, 0]).castShadow = false; });
  const m = h - .045, f = new T.Shape(); f.moveTo(-m, -m); f.lineTo(m, -m); f.lineTo(m, m); f.lineTo(-m, m); f.closePath();
  for (const r of STRIPS) f.holes.push(toothed(new T.Path(), ...r));
  const fg = new T.ExtrudeGeometry(f, {depth: .012, bevelEnabled: false}); fg.rotateX(Math.PI / 2); put(g, fg, mat('#2c2c2e', .95), [0, .014, 0], [0, 0, 0], 'foam_mats');
  return g;
}

// ---------- cans ----------
const serif = (x, s, px, py, size, fill, edge, w = 0, turn = 0) => { x.save(); x.translate(px, py); x.rotate(turn); x.font = `italic 900 ${size}px Georgia,"Times New Roman",serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; if (w) { x.lineWidth = w; x.strokeStyle = edge; x.strokeText(s, 0, 0); } x.fillStyle = fill; x.fillText(s, 0, 0); x.restore(); };
const peaks = (x, W, base, pts, fill) => { x.fillStyle = fill; x.beginPath(); x.moveTo(0, base); for (let k = 0; k < 2; k++) for (const [a, h] of pts) x.lineTo((k + a) * W / 2, base - h); x.lineTo(W, base); x.fill(); };
const twice = (W, f) => { f(W * .25); f(W * .75); };
function buschArt(x, W, H) {
  const q = x.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#e9eef3'); q.addColorStop(.55, '#c5d2de'); q.addColorStop(1, '#8fa9c4'); x.fillStyle = q; x.fillRect(0, 0, W, H);
  peaks(x, W, H, [[0, 190], [.1, 300], [.17, 240], [.3, 430], [.38, 340], [.5, 480], [.6, 350], [.72, 420], [.84, 260], [.92, 310], [1, 190]], '#5b86b8');
  peaks(x, W, H, [[0, 150], [.14, 230], [.25, 170], [.4, 300], [.52, 210], [.66, 310], [.8, 180], [.9, 220], [1, 150]], '#1d4f91');
  x.fillStyle = '#123a72'; x.fillRect(0, H - 120, W, 120); x.fillStyle = '#1d4f91'; x.fillRect(0, 0, W, 34);
  twice(W, c => { serif(x, 'Busch', c, H * .36, 270, '#14458a', '#ffffff', 30, -.07); text(x, 'LIGHT', c + 40, H * .56, 118, '#14458a', {weight: 900, wide: 1.35});
    text(x, 'BEER', c, H * .79, 52, '#ffffff', {wide: 1.6}); text(x, '12 FL OZ', c, H - 60, 40, '#dbe7f3'); });
}
function coorsArt(x, W, H) {
  x.fillStyle = '#ead9a6'; x.fillRect(0, 0, W, H); const g = rnd(4); for (let i = 0; i < 900; i++) { x.fillStyle = '#d9c17a22'; x.fillRect(g() * W, g() * H, 40, 3); }
  for (const [y, h, c] of [[0, 44, '#1b2c56'], [54, 12, '#b98a2c'], [H - 44, 44, '#1b2c56'], [H - 66, 12, '#b98a2c']]) { x.fillStyle = c; x.fillRect(0, y, W, h); }
  twice(W, c => { text(x, 'THE', c, 122, 42, '#1b2c56', {wide: 1.4}); text(x, 'BANQUET', c, 196, 104, '#1b2c56', {weight: 900, wide: 1.12}); text(x, 'BEER', c, 278, 46, '#1b2c56', {wide: 1.6});
    serif(x, 'Coors', c, H * .485, 260, '#a5202a', '#f6ecca', 22, -.05);
    x.save(); x.beginPath(); x.ellipse(c, H * .755, 265, 120, 0, 0, 7); x.clip(); x.fillStyle = '#f3e3b0'; x.fillRect(c - 270, H * .6, 540, 300); x.fillStyle = '#b98a2c'; x.beginPath(); x.moveTo(c - 270, H * .84); x.lineTo(c - 150, H * .69); x.lineTo(c - 60, H * .77); x.lineTo(c + 50, H * .65); x.lineTo(c + 150, H * .76); x.lineTo(c + 270, H * .7); x.lineTo(c + 270, H); x.lineTo(c - 270, H); x.fill();
    x.fillStyle = '#1b2c56'; x.fillRect(c - 270, H * .825, 540, 100); x.fillStyle = '#fff7dc'; x.fillRect(c - 14, H * .74, 28, 100); x.restore(); x.lineWidth = 9; x.strokeStyle = '#1b2c56'; x.beginPath(); x.ellipse(c, H * .755, 265, 120, 0, 0, 7); x.stroke(); });
}
const lokoArt = (a, b, flavor) => (x, W, H) => {
  x.fillStyle = a; x.fillRect(0, 0, W, H); const g = rnd(11);
  for (let i = 0; i < 90; i++) { const X = g() * W, Y = g() * H, s = 60 + g() * 130; x.fillStyle = [b, '#101014', '#ffffff22'][i % 3]; for (const o of [-W, 0, W]) { x.beginPath(); x.moveTo(X + o, Y); x.lineTo(X + o + s, Y - s * .7); x.lineTo(X + o + s * .7, Y - s * .1); x.lineTo(X + o + s * 1.5, Y - s * .5); x.lineTo(X + o + s * .3, Y + s * .5); x.lineTo(X + o + s * .45, Y + s * .05); x.fill(); } }
  twice(W, c => { x.fillStyle = '#0c0c10'; x.beginPath(); x.roundRect(c - 370, H * .13, 740, H * .6, 50); x.fill(); x.lineWidth = 14; x.strokeStyle = b; x.stroke();
    text(x, 'FOUR', c, H * .285, 250, '#fff', {weight: 900, wide: 1.05}); text(x, 'LOKO', c, H * .5, 250, b, {weight: 900, wide: 1.02}); text(x, flavor, c, H * .66, 58, '#fff', {weight: 800, wide: 1.1});
    x.fillStyle = '#0c0c10'; x.fillRect(c - 300, H * .81, 600, 100); text(x, '23.5 FL OZ', c, H * .81 + 52, 52, '#fff'); });
};
const CANS = {                             // body radius, height, artwork
  busch_light: [.0331, .122, buschArt], coors_banquet: [.0331, .122, coorsArt],
  loko_red: [.0367, .19, lokoArt('#c3182b', '#ff6a3c', 'FRUIT PUNCH')], loko_blue: [.0367, .19, lokoArt('#1552c4', '#39c6f4', 'BLUE RAZZ')], loko_green: [.0367, .19, lokoArt('#1d8a3c', '#ff5d8a', 'WATERMELON')]};
function can(kind) {
  const [R, H, art] = CANS[kind], g = group(kind), alu = mat('#c9cdd1', .28, {metalness: .9}), y0 = .009, y1 = H - .0145, n = .0265;
  const V = a => a.map(p => new T.Vector2(...p));
  const tex = cache['can' + kind] ??= canvas(2048, Math.round(2048 * (y1 - y0) / (2 * Math.PI * R)), art);
  const body = new T.CylinderGeometry(R, R, y1 - y0, 64, 1, true); body.rotateY(-Math.PI / 2);
  put(g, body, cache['skin' + kind] ??= new T.MeshStandardMaterial({map: tex, roughness: .34, metalness: .35}), [0, (y0 + y1) / 2, 0], [0, 0, 0], 'label');
  put(g, new T.LatheGeometry(V([[0, .006], [.019, .003], [.0235, 0], [.0255, .0006], [R - .003, .0055], [R, y0]]), 64), alu);
  put(g, new T.LatheGeometry(V([[R, y1], [R - .0006, y1 + .002], [n + .0012, H - .0035], [n + .0002, H - .0025], [n + .0012, H - .0012], [n + .0006, H], [n - .0006, H], [n - .0014, H - .001], [n - .002, H - .0055], [n - .0035, H - .006], [n - .0045, H - .0042], [0, H - .004]]), 64), alu);
  const top = H - .0039, dark = mat('#8d9297', .4, {metalness: .9});
  const mouth = new T.Shape(); mouth.absellipse(0, 0, .0078, .0095, 0, Math.PI * 2); const mh = new T.Path(); mh.absellipse(0, 0, .0072, .0089, 0, Math.PI * 2); mouth.holes.push(mh);
  put(g, new T.ExtrudeGeometry(mouth, {depth: .0004, bevelEnabled: false, curveSegments: 24}), dark, [0, top + .0005, .0115], [-Math.PI / 2, 0, 0]);
  const tab = rrect(.0135, .023, .006), th = new T.Path(); th.absellipse(0, .0055, .0036, .0034, 0, Math.PI * 2); tab.holes.push(th);
  put(g, new T.ExtrudeGeometry(tab, {depth: .0007, bevelSize: .0004, bevelThickness: .0004, bevelSegments: 2}), alu, [0, top + .0012, -.0055], [-Math.PI / 2 + .04, 0, 0], 'tab');
  put(g, new T.CylinderGeometry(.0024, .0026, .0012, 16), alu, [0, top + .0024, 0]);
  return g;
}
globalThis.makeChair = three => { T = three; return chair(); };
// ---------- glass bottles ----------
const pines = (x, x0, x1, y, h, col, seed) => { const g = rnd(seed); x.fillStyle = col; for (let X = x0; X < x1; X += 16) { const k = h * (.6 + g() * .6); x.beginPath(); x.moveTo(X, y); x.lineTo(X + 14, y - k); x.lineTo(X + 28, y); x.fill(); } };
function stubbyArt(x, W, H) {              // pale yellow label, creek scene
  x.fillStyle = '#f0dc9c'; x.fillRect(0, 0, W, H); x.lineWidth = 8; x.strokeStyle = '#1d2a4f'; x.strokeRect(16, 16, W - 32, H - 32); x.lineWidth = 3; x.strokeStyle = '#a92b2b'; x.strokeRect(30, 30, W - 60, H - 60);
  const c = W / 2, y = H * .60, b = H - 34;
  x.save(); x.beginPath(); x.rect(34, y - 40, W - 68, b - y + 40); x.clip();
  x.fillStyle = '#d9b965'; x.beginPath(); x.moveTo(0, b); x.lineTo(0, y + 70); for (const [a, h] of [[.12, 10], [.22, 60], [.36, -26], [.47, 50], [.6, -10], [.74, 62], [.88, 8], [1, 66]]) x.lineTo(a * W, y + h); x.lineTo(W, b); x.fill();
  pines(x, 20, c - 90, b - 40, 90, '#2d4a3a', 3); pines(x, c + 70, W, b - 40, 90, '#2d4a3a', 8); x.fillStyle = '#8a6a35'; x.fillRect(0, b - 48, W, 60);
  x.fillStyle = '#f7f5ea'; x.beginPath(); x.moveTo(c - 22, y + 52); x.lineTo(c + 20, y + 52); x.quadraticCurveTo(c + 14, b - 70, c + 90, b); x.lineTo(c - 110, b); x.quadraticCurveTo(c - 12, b - 70, c - 22, y + 52); x.fill();
  x.strokeStyle = '#6f9bb5'; x.lineWidth = 4; for (let i = -2; i <= 2; i++) { x.beginPath(); x.moveTo(c + i * 8, y + 60); x.quadraticCurveTo(c + i * 9, b - 60, c + i * 36 - 8, b); x.stroke(); } x.restore();
  text(x, 'THE ORIGINAL', c, 66, 30, '#1d2a4f', {wide: 1.4}); serif(x, 'Coors', c, H * .27, 158, '#1d2a4f', '#fbf1cc', 12, -.05); text(x, 'BANQUET', c, H * .475, 88, '#a92b2b', {weight: 900, wide: 1.1});
}
function crappyArt(x, W, H) {              // yes, that is a crappie
  x.fillStyle = '#f4efe0'; x.fillRect(0, 0, W, H); x.fillStyle = '#b3261e'; x.fillRect(0, 0, W, 60); x.fillRect(0, H - 90, W, 90); x.fillStyle = '#d9a52c'; x.fillRect(0, 60, W, 12); x.fillRect(0, H - 102, W, 12);
  const c = W / 2; text(x, 'CRAPPY', c, H * .24, 150, '#1a1a1a', {weight: 900}); text(x, 'BEER', c, H * .43, 160, '#b3261e', {weight: 900});
  x.save(); x.translate(c, H * .68); x.fillStyle = '#5f6b52'; x.beginPath(); x.moveTo(150, 0); x.lineTo(235, -62); x.lineTo(218, 0); x.lineTo(235, 62); x.fill(); x.beginPath(); x.moveTo(-60, -70); x.quadraticCurveTo(30, -150, 100, -62); x.lineTo(80, 0); x.lineTo(-60, 0); x.fill(); x.beginPath(); x.moveTo(-20, 70); x.quadraticCurveTo(60, 140, 110, 52); x.lineTo(60, 0); x.fill();
  const q = x.createLinearGradient(0, -95, 0, 95); q.addColorStop(0, '#4f5c44'); q.addColorStop(.6, '#c9cdb4'); q.addColorStop(1, '#eeeedd'); x.fillStyle = q; x.beginPath(); x.moveTo(-215, 6); x.quadraticCurveTo(-90, -120, 60, -78); x.quadraticCurveTo(130, -44, 165, -26); x.lineTo(165, 26); x.quadraticCurveTo(100, 88, -30, 92); x.quadraticCurveTo(-150, 80, -215, 6); x.fill();
  const g = rnd(6); x.fillStyle = '#2f3829'; for (let i = 0; i < 130; i++) { const X = g() * 270 - 120, Y = g() * 120 - 68; if (Y > -70 + Math.abs(X - 20) * .25) { x.beginPath(); x.arc(X, Y, 3 + g() * 6, 0, 7); x.fill(); } }
  x.fillStyle = '#f2e7b0'; x.beginPath(); x.arc(-140, -14, 19, 0, 7); x.fill(); x.fillStyle = '#111'; x.beginPath(); x.arc(-140, -14, 11, 0, 7); x.fill(); x.strokeStyle = '#2f3829'; x.lineWidth = 6; x.beginPath(); x.moveTo(-212, 8); x.lineTo(-165, 26); x.stroke(); x.beginPath(); x.arc(-125, 0, 62, -.9, 1.0); x.stroke(); x.restore();
  text(x, '40 FL OZ', c, H - 45, 58, '#fff', {weight: 900, wide: 1.2});
}
function wrap(g, r, y0, y1, arc, art, key, px) {   // paper label facing +Z
  const tex = cache['lab' + key] ??= canvas(px, Math.round(px * (y1 - y0) / (arc * r)), art);
  put(g, new T.CylinderGeometry(r, r, y1 - y0, 48, 1, true, -arc / 2, arc), new T.MeshStandardMaterial({map: tex, roughness: .6, side: 2}), [0, (y0 + y1) / 2, 0], [0, 0, 0], 'label');
}
const spin = (a, n = 56) => new T.LatheGeometry(new T.SplineCurve(a.map(p => new T.Vector2(...p))).getPoints(90), n);
function bottle(kind) {
  const g = group(kind);
  if (kind === 'coors_stubby') {           // 12 oz: short neck, wide body
    const glass = new T.MeshPhysicalMaterial({color: '#4a1f08', roughness: .08, clearcoat: 1, clearcoatRoughness: .05, transparent: true, opacity: .93});
    put(g, spin([[0, .004], [.022, .003], [.029, .0015], [.0325, .006], [.033, .014], [.033, .05], [.033, .09], [.0322, .102], [.027, .118], [.0185, .132], [.0148, .142], [.0138, .152], [.0134, .161]]), glass, [0, 0, 0], [0, 0, 0], 'glass');
    put(g, new T.TorusGeometry(.0132, .0021, 12, 40), glass, [0, .1615, 0], [Math.PI / 2, 0, 0]);
    wrap(g, .0333, .022, .092, 3.5, stubbyArt, kind, 1024);
    wrap(g, .0156, .1395, .150, 6.28, (x, W, H) => { x.fillStyle = '#f0dc9c'; x.fillRect(0, 0, W, H); x.fillStyle = '#1d2a4f'; x.fillRect(0, 0, W, 8); x.fillRect(0, H - 8, W, 8); text(x, 'BANQUET', W / 2, H / 2, H * .5, '#a92b2b', {weight: 900}); text(x, 'BANQUET', 0, H / 2, H * .5, '#a92b2b', {weight: 900}); }, kind + 'n', 1024);
    const s = new T.Shape(), N = 21; for (let i = 0; i <= N * 8; i++) { const a = i / (N * 8) * Math.PI * 2, r = .0152 + .0009 * Math.cos(a * N); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    const gold = mat('#c79a3a', .32, {metalness: .8}); put(g, new T.ExtrudeGeometry(s, {depth: .0035, bevelSize: .0012, bevelThickness: .0016, bevelSegments: 3}), gold, [0, .1625, 0], [-Math.PI / 2, 0, 0], 'cap');
    put(g, new T.CylinderGeometry(.0128, .0142, .0012, 40), gold, [0, .1682, 0]);
  } else {                                 // 40 oz: tall, clear glass, gold beer, screw cap
    const P = [[0, .006], [.034, .004], [.042, .002], [.0465, .009], [.0475, .022], [.0475, .09], [.0475, .155], [.046, .175], [.039, .200], [.028, .225], [.0195, .245], [.0168, .262], [.0162, .278]];
    put(g, spin(P.slice(0, 11).map(([r, y]) => [Math.max(r - .0028, 0), y + .003])), mat('#b06a0c', .25, {emissive: '#5a3200', emissiveIntensity: .25}), [0, 0, 0], [0, 0, 0], 'beer');
    put(g, new T.CylinderGeometry(.0172, .0172, .003, 32), mat('#f3e6c0', .7), [0, .2485, 0], [0, 0, 0], 'foam');
    put(g, spin(P), new T.MeshPhysicalMaterial({color: '#fff', transparent: true, opacity: .2, roughness: .04, clearcoat: 1, depthWrite: false}), [0, 0, 0], [0, 0, 0], 'glass');
    wrap(g, .0479, .038, .152, 3.7, crappyArt, kind, 1024);
    const m = mat('#b3261e', .4, {metalness: .3}); put(g, new T.CylinderGeometry(.0182, .0186, .017, 40), m, [0, .283, 0], [0, 0, 0], 'cap');
    for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; put(g, new T.BoxGeometry(.0009, .013, .0012), m, [Math.sin(a) * .0186, .282, Math.cos(a) * .0186], [0, a, 0]); }
  }
  return g;
}
globalThis.makeBeer = (three, kind) => { T = three; return CANS[kind] ? can(kind) : bottle(kind); };
globalThis.makeBeers = three => {
  T = three; const g = group('beers');
  for (const [k, x, z, ry] of [['busch_light', -.17, .03, .1], ['busch_light', -.115, -.045, -.5], ['coors_stubby', -.055, .035, 0], ['coors_stubby', 0, -.045, .4], ['loko_red', .065, .0, .05], ['loko_blue', .15, .02, -.05], ['loko_green', .115, -.075, .1], ['crappy_40', .26, .0, -.1]]) { const c = makeBeer(three, k); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c); }
  return g;
};

globalThis.makeFishFinder = three => { T = three; const g = softPack(); g.name = 'fish_finder'; return g; };
const SEATS = [[-.6, .62, Math.PI - .2], [.6, .62, Math.PI + .2]];   // x, z, turn: both face the table and lean toward the middle
const bottleOrCan = k => CANS[k] ? can(k) : bottle(k);
const ROD = .485;                           // hand to rod tip
function iceRod() {                        // short ice rod: hand at the origin, tip along +Z
  const g = group('ice_rod'), blk = mat('#17181a', .5), cork = mat('#b98d58', .85), steel = mat('#b9bdc2', .3, {metalness: .85}), at = z => [0, -.03 * Math.max(0, z / ROD) ** 2.4, z];
  rod(g, [0, 0, -.13], [0, 0, .075], .0105, cork); rod(g, [0, 0, -.14], [0, 0, -.13], .0125, blk); rod(g, [0, 0, .075], [0, 0, .09], .008, blk);
  for (let i = 0; i < 14; i++) { const a = .085 + i * (ROD - .085) / 14, b = a + (ROD - .085) / 14; rod(g, at(a), at(b), .0034 - .00017 * i, mat('#8c1f22', .35)); }
  for (const z of [.17, .28, .39, ROD]) put(g, new T.TorusGeometry(.006, .0009, 8, 18), steel, at(z).map((v, i) => i === 1 ? v - .007 : v));
  const z = .062; rod(g, [0, 0, z], [0, -.034, z], .004, blk); put(g, new T.CylinderGeometry(.021, .021, .022, 28), steel, [0, -.05, z + .012], [Math.PI / 2 - .2, 0, 0], 'spool'); put(g, rbox(.03, .034, .026, .008), blk, [0, -.046, z - .012]);
  rod(g, [-.014, -.05, z - .01], [-.042, -.05, z - .01], .0028, steel); rod(g, [-.042, -.05, z - .01], [-.042, -.078, z - .01], .0028, steel); put(g, new T.SphereGeometry(.0075, 14, 10), blk, [-.042, -.081, z - .01]);
  g.userData.tip = [0, -.044, ROD];
  return g;
}
globalThis.makeFlasherBox = three => { T = three; return blueBox(); };
globalThis.makeRod = three => { T = three; return iceRod(); };
globalThis.makeShack = (three, crew = {}) => {
  T = three; const g = group('shack'), add = (o, p, ry = 0) => { o.position.set(...p); o.rotation.y = ry; g.add(o); return o; }, F = .015, top = .741;
  g.add(shelter(), floor());
  add(table(), [-.16, F, -.8]); add(tv(), [-.2, top, -.85]); add(speaker(), [-.67, top, -.68], .2); add(lunchBag(), [.23, top, -.78], -.1); add(jug(), [.37, top, -.86], -.3);
  add(softPack(), [.79, F, -.22], -.1); add(tackle(), [0, F, -.8], .1); add(heater(), [0, F, -.36], .1); add(blueBox(), [-.8, F, -.42], .2);
  const eyes = g.userData.eyes = [];
  SEATS.forEach(([x, z, ry], i) => {       // guy, his rod, drinks by his chair
    const o = crew['guy' + (i + 1)] || chair(); o.name = 'seat_' + (i + 1); add(o, [x, F, z], ry);
    const w = (a, b) => [x + a * Math.cos(ry) + b * Math.sin(ry), z - a * Math.sin(ry) + b * Math.cos(ry)], out = i ? -1 : 1, e = w(0, .06);
    eyes.push({at: [e[0], F + 1.215, e[1]], hole: [HOLES[i][0], 0, HOLES[i][1]]});
const held = o.getObjectByName('grip');   // rod in his left hand, line down his hole
    if (held) { const q = held.children[0] || iceRod(); q.name = 'rod_' + (i + 1); held.add(q); g.updateMatrixWorld(true); const t = q.localToWorld(new T.Vector3(...q.userData.tip)), l = group('line_' + (i + 1)); g.add(l); rod(l, g.worldToLocal(t).toArray(), [HOLES[i][0], -.46, HOLES[i][1]], .0009, mat('#eaf6c8', .5, {emissive: '#9fb060', emissiveIntensity: .5})).castShadow = false; }
    [['coors_stubby', 'busch_light'], ['loko_blue', 'crappy_40']][i].forEach((k, j) => { const [X, Z] = w(out * (.36 + .015 * j), .2 + .13 * j); add(bottleOrCan(k), [X, F, Z], ry + .3 * j); });
  });
  if (crew.bean) { crew.bean.name = 'bean'; add(crew.bean, [.0, F, .42], Math.PI - .12); }
  [['busch_light', -.5], ['coors_stubby', -.41], ['busch_light', .06], ['loko_red', .15]].forEach(([k, x], i) => add(bottleOrCan(k), [x, top, -.615 - .02 * (i % 2)], .3 * i - .2).name = 'table_drink');
  const roll = add(group('glow_tape'), [-.12, F + .02, -.62]); put(roll, new T.CylinderGeometry(.035, .035, .04, 28), mat('#141516', .5));
  const p = group('support_pole'), m = mat('#4a1a20', .3, {metalness: .5}); g.add(p); rod(p, [1.03, 1.52, -1.03], [1.05, .85, -.42], .013, m); rod(p, [1.05, .85, -.42], [1.04, .05, -1.02], .013, m); put(p, new T.SphereGeometry(.02, 14, 10), mat('#131417', .5), [1.05, .85, -.42]);
  const sn = new T.Shape(); sn.absarc(0, 0, 40, 0, Math.PI * 2); const q = new T.Path(), k = S.half - .01; q.moveTo(-k, -k); q.lineTo(-k, k); q.lineTo(k, k); q.lineTo(k, -k); q.closePath(); sn.holes.push(q);
  put(g, new T.ShapeGeometry(sn, 48), mat('#e6edf3', .9), [0, .004, 0], [-Math.PI / 2, 0, 0], 'snow').castShadow = false;
  const L = group('lights'); g.add(L);
  const lamp = (c, i, d, p, sh) => { const l = new T.PointLight(c, i, d, 2); l.position.set(...p); if (sh) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -.002; l.shadow.normalBias = .02; l.shadow.camera.near = .05; } L.add(l); };
  lamp('#fff6cf', 1.0, 5, [-.43, .14, -.42]); lamp('#fff6cf', 1.0, 5, [.43, .14, -.42]); lamp('#ff6a26', .7, 2.5, [.02, .3, -.12]); lamp('#ffe9c8', 2.6, 5, [0, 1.62, -.42], true); lamp('#9cc4ff', .8, 5, [.1, 1.5, .7]);
  return g;
};
}
