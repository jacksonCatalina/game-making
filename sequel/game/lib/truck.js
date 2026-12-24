// The Black Pearl: a black 2001-style F-150 crew cab. Metres, wheels on y = 0, nose toward +Z, driver on +X (left side of the truck).
let T;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
function curve(pts) { return x => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, b] = [pts[i - 1], pts[i]]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); } return pts.at(-1)[1]; }; }
function sheet(us, vs, f, flip = false) {     // surface through f(u, v)
  const p = [], uv = [], ix = [], n = us.length, m = vs.length;
  us.forEach((u, i) => vs.forEach((v, j) => { p.push(...f(u, v)); uv.push(i / (n - 1), j / (m - 1)); }));
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; flip ? ix.push(a, a + 1, b, b, a + 1, b + 1) : ix.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const steps = (a, b, n) => Array.from({length: n + 1}, (_, i) => lerp(a, b, i / n));
const FRONT = 1.92, REAR = -1.61, ARCH = .465, AXLE = .39, NOSE = 2.74, TAIL = -2.84, CAB = -1.1, BELT = 1.18;

export function makeTruck(THREE) {
  T = THREE; const truck = new T.Group(); truck.name = 'truck';
  const std = (color, roughness = .7, o = {}) => new T.MeshStandardMaterial({color, roughness, ...o});
  const paint = new T.MeshPhysicalMaterial({color: '#08090b', roughness: .32, clearcoat: 1, clearcoatRoughness: .06, side: T.DoubleSide});
  const chrome = std('#d5d8dc', .14, {metalness: 1, side: T.DoubleSide}), black = std('#121315', .75, {side: T.DoubleSide}), rubber = std('#17181a', .92), under = std('#0b0b0c', .95, {side: T.DoubleSide}), alloy = std('#b9bcc0', .32, {metalness: .85});
  const glass = new T.MeshPhysicalMaterial({color: '#1c262b', roughness: .04, transparent: true, opacity: .36, side: T.DoubleSide, depthWrite: false}), cloth = std('#4c4b4a', .97), trim = std('#3c3c3d', .85), seam = std('#000000', 1);
  const add = (geo, m, p = [0, 0, 0], r = [0, 0, 0], name = '', to = truck) => { const o = new T.Mesh(geo, m); o.position.set(...p); o.rotation.set(...r); o.name = name; o.castShadow = o.receiveShadow = true; to.add(o); return o; };
  const both = f => { f(1); f(-1); };
  const box = (w, h, d, r = .02) => { const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r, b = Math.min(r, d * .3); s.absarc(x, y, r - b * .6, 0, Math.PI / 2); s.absarc(-x, y, r - b * .6, Math.PI / 2, Math.PI); s.absarc(-x, -y, r - b * .6, Math.PI, Math.PI * 1.5); s.absarc(x, -y, r - b * .6, Math.PI * 1.5, Math.PI * 2); const g = new T.ExtrudeGeometry(s, {depth: d - 2 * b, bevelSize: b * .6, bevelThickness: b, bevelSegments: 3, curveSegments: 5}); g.translate(0, 0, -d / 2 + b); return g; };
  const pipe = (pts, rad, m, closed = false, n = 60, to = truck) => add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), closed, 'centripetal'), n, rad, 8, closed), m, undefined, undefined, '', to);
  const picture = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };

  // ---- body sides: one skin from tail to nose, cut round the wheels ----
  const top = curve([[TAIL, 1.2], [CAB, 1.2], [CAB + .01, BELT], [1.1, BELT], [1.6, 1.15], [2.3, 1.075], [2.62, 1.0], [NOSE, .95]]);
  const base = z => { const arch = c => { const d = Math.abs(z - c); return d < ARCH ? AXLE + .02 + Math.sqrt(ARCH * ARCH - d * d) : 0; }; return Math.max(z > 2.38 ? .62 : z < -2.1 ? .56 : .43, arch(FRONT), arch(REAR)); };
  const plan = curve([[TAIL, .955], [TAIL + .1, .975], [-1, .985], [1.2, .985], [2.1, .965], [2.45, .925], [2.62, .87], [2.7, .81], [NOSE, .74]]);
  const flare = z => { const b = c => sm(.12, 0, Math.abs(Math.hypot(z - c, 0) - 0) < ARCH + .12 ? Math.abs(z - c) - ARCH : 9) ; return Math.max(b(FRONT), b(REAR)); };
  const X = (y, z) => { const k = (y - .84) / .42, lip = c => { const d = Math.hypot(z - c, y - AXLE - .02) - ARCH; return .022 * sm(.13, .015, d); }; return plan(z) * (1 - .042 * k * k * (k > 0 ? 1.15 : 1)) + lip(FRONT) + lip(REAR) - .035 * sm(top(z) - .06, top(z), y); };
  const zs = [...new Set([...steps(TAIL, NOSE, 120), ...steps(FRONT - ARCH, FRONT + ARCH, 48), ...steps(REAR - ARCH, REAR + ARCH, 48), ...[FRONT, REAR].flatMap(c => [c - ARCH + .001, c + ARCH - .001, c - ARCH + .006, c + ARCH - .006])].map(z => +z.toFixed(4)))].sort((a, b) => a - b);
  both(s => {
    for (const [a, b, n] of [[TAIL, CAB - .012, 'bed_side'], [CAB + .012, NOSE, 'body_side']]) add(sheet(zs.filter(z => z >= a && z <= b), steps(0, 1, 26), (z, t) => { const y = lerp(base(z), top(z), t); return [s * X(y, z), y, z]; }, s > 0), paint, undefined, undefined, n);
    for (const c of [FRONT, REAR]) {          // liner and black lip inside the arch
      add(sheet(steps(-.12, Math.PI + .12, 30), [0, 1], (a, t) => [s * lerp(.955, .62, t), AXLE + .02 + Math.sin(a) * (ARCH + .004), c + Math.cos(a) * (ARCH + .004)]), under);
    }
    const line = (pts, m = seam, r = .0042) => pipe(pts.map(([y, z]) => [s * (X(y, z) + .0005), y, z]), r, m, false, 70);
    line([[BELT, 1.06], [.9, 1.09], [.62, 1.09], [.475, 1.06]]); line([[BELT, .06], [.8, .06], [.475, .06]]); line([[BELT, -.92], [1.0, -.93], [.88, -1.0], [.8, -1.07]]); line([[.475, 1.06], [.475, .5], [.475, .06], [.475, -.6], [.475, -1.04]]);
    for (const [a, b] of [[1.38, .08], [.04, -1.08]]) line(steps(a, b, 12).map(z => [.735, z]), rubber, .014);
    line(steps(-2.1, TAIL + .05, 10).map(z => [.735, z]), rubber, .014); line(steps(2.4, 2.6, 6).map(z => [.735, z]), rubber, .012);
    for (const z of [.2, -.8]) { add(box(.17, .042, .03, .018), black, [s * (X(1.02, z) + .012), 1.02, z], [0, s * Math.PI / 2, 0], 'handle'); }
    add(sheet(steps(-1.02, 1.36, 12), steps(0, 1, 6), (z, t) => [s * (.93 + .05 * Math.sin(t * 3.1)), lerp(.33, .45, t), z], s > 0), black, undefined, undefined, 'rocker');
    pipe([[s * .8, .34, 1.3], [s * 1.0, .335, 1.16], [s * 1.035, .335, .5], [s * 1.035, .335, -.5], [s * 1.0, .335, -.98], [s * .8, .34, -1.08]], .036, black, false, 70);    // step bar
  });
  // badges
  const word = (t, w, h, size) => new T.MeshStandardMaterial({map: picture(w, h, x => { x.font = `italic 900 ${size}px Arial,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#eef0f2'; x.fillText(t, w / 2, h / 2); }), transparent: true, metalness: .5, roughness: .3});
  const f150 = word('F-150', 256, 80, 74); both(s => add(new T.PlaneGeometry(.2, .062), f150, [s * (X(.94, 1.3) + .006), .94, 1.3], [0, s * Math.PI / 2, 0], 'badge'));
  const oval = picture(512, 224, (x, w, h) => { x.fillStyle = '#dfe3e8'; x.beginPath(); x.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 2, 0, 0, 7); x.fill(); x.fillStyle = '#12357c'; x.beginPath(); x.ellipse(w / 2, h / 2, w / 2 - 16, h / 2 - 16, 0, 0, 7); x.fill(); x.strokeStyle = '#dfe3e8'; x.lineWidth = 5; x.beginPath(); x.ellipse(w / 2, h / 2, w / 2 - 30, h / 2 - 30, 0, 0, 7); x.stroke(); x.fillStyle = '#fff'; x.font = 'italic 700 126px "Brush Script MT","Snell Roundhand",Georgia,serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Ford', w / 2, h / 2 + 4); });
  const ovalM = new T.MeshStandardMaterial({map: oval, transparent: true, roughness: .25});

  // ---- hood and nose ----
  const hw = z => X(top(z), z);
  add(sheet(steps(-1, 1, 40), steps(1.13, NOSE, 36), (u, z) => { const a = Math.abs(u), k = sm(1.13, 1.5, z) * sm(NOSE + .02, 2.3, z); return [u * hw(z), top(z) + (.075 * (1 - a ** 3.2) + .018 * sm(.62, .46, a) * k) * (z > 2.3 ? lerp(1, .5, sm(2.3, NOSE, z)) : 1), z]; }, true), paint, undefined, undefined, 'hood');
  both(s => pipe(steps(1.2, 2.66, 14).map(z => { const a = .93; return [s * a * hw(z), top(z) + .075 * (1 - a ** 3.2) * (z > 2.3 ? lerp(1, .5, sm(2.3, NOSE, z)) : 1) + .001, z]; }), .0035, seam));
  const face = (x, y) => { const a = Math.abs(x) / .93; return NOSE + .065 - .11 * a ** 2 - .16 * a ** 6 - .05 * sm(.86, 1.04, y) - .02 * sm(.75, .6, y); };
  const lip = x => .985 - .055 * (Math.abs(x) / .93) ** 3 + .035 * (1 - (Math.abs(x) / .93) ** 3);
  const skin = (x0, x1, lo, hi, off, m, name = '', n = 34) => add(sheet(steps(x0, x1, n), steps(0, 1, 14), (x, t) => { const y = lerp(lo(x), hi(x), t); return [x, y, face(x, y) + off]; }), m, undefined, undefined, name);
  skin(-.93, .93, () => .58, lip, 0, paint, 'nose', 60);
  add(sheet(steps(-.93, .93, 60), [0, 1], (x, t) => { const y = lip(x), z = face(x, y); const u = x / .93, zz = NOSE - .01; return t ? [u * hw(zz), top(zz) + .0375 * (1 - Math.abs(u) ** 3.2), zz] : [x, y, z]; }), paint, undefined, undefined, 'nose_top');
  both(s => add(sheet(steps(.58, .97, 10), [0, 1], (y, t) => t ? [s * X(Math.max(y, .62), 2.55), y, 2.55] : [s * .93, y, face(.93, y)], s > 0), paint));
  // grille: chrome frame, black honeycomb, bar with the oval
  const gl = x => .665 + .02 * (Math.abs(x) / .5) ** 4, gh = x => .945 - .03 * (Math.abs(x) / .5) ** 3;
  const mesh = new T.MeshStandardMaterial({roughness: .45, metalness: .4, map: picture(1024, 256, (x, w, h) => { x.fillStyle = '#050506'; x.fillRect(0, 0, w, h); x.strokeStyle = '#8f949a'; x.lineWidth = 5; const R = 19, dx = R * 1.5, dy = R * Math.sqrt(3); for (let i = 0; i * dx < w + R; i++) for (let j = -1; j * dy < h + R; j++) { x.beginPath(); for (let k = 0; k <= 6; k++) x.lineTo(i * dx + R * Math.cos(k * Math.PI / 3), j * dy + (i % 2) * dy / 2 + R * Math.sin(k * Math.PI / 3)); x.stroke(); } })});
  skin(-.5, .5, gl, gh, .004, mesh, 'grille');
  const at = (x, y, o = .012) => [x, y, face(x, y) + o], rim = (x0, x1, lo, hi) => [...steps(x0, x1, 12).map(x => at(x, lo(x))), at(x1, (lo(x1) + hi(x1)) / 2), ...steps(x1, x0, 12).map(x => at(x, hi(x))), at(x0, (lo(x0) + hi(x0)) / 2)];
  pipe(rim(-.505, .505, gl, gh), .02, chrome, true, 160); pipe(steps(-.5, .5, 14).map(x => at(x, .81 - .012 * (x / .5) ** 2, .01)), .017, chrome);
  add(new T.PlaneGeometry(.2, .0875), ovalM, at(0, .81, .034), [-.05, 0, 0], 'oval');
  // headlights with amber corners
  const lens = picture(512, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#b9c1c8'); g.addColorStop(.5, '#f2f5f7'); g.addColorStop(1, '#9aa3ab'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 14) { x.fillStyle = i % 28 ? 'rgba(255,255,255,.35)' : 'rgba(70,80,90,.22)'; x.fillRect(i, 0, 6, h); } const b = x.createRadialGradient(w * .42, h * .5, 6, w * .42, h * .5, 100); b.addColorStop(0, '#fff'); b.addColorStop(.35, '#dfe6ea'); b.addColorStop(.75, 'rgba(90,100,110,.55)'); b.addColorStop(1, 'rgba(90,100,110,0)'); x.fillStyle = b; x.fillRect(0, 0, w, h); });
  const lensM = new T.MeshPhysicalMaterial({map: lens, roughness: .08, metalness: .35, clearcoat: 1, emissive: '#fff2d0', emissiveIntensity: 0, emissiveMap: lens, side: T.DoubleSide}); lensM.name = 'headlight'; const lensR = lensM.clone(); lensR.map = lens.clone(); lensR.map.wrapS = T.RepeatWrapping; lensR.map.repeat.x = -1; lensR.map.offset.x = 1; lensR.emissiveMap = lensR.map;
  const amber = new T.MeshPhysicalMaterial({color: '#d9791a', roughness: .15, clearcoat: 1, side: T.DoubleSide}), hl = x => .70 - .02 * sm(.55, .9, Math.abs(x)), hh = x => .925 - .02 * sm(.6, .93, Math.abs(x));
  both(s => { const a = s > 0 ? [.545, .845] : [-.845, -.545], c = s > 0 ? [.852, .925] : [-.925, -.852]; skin(...a, hl, hh, .008, s > 0 ? lensM : lensR, 'headlight', 14); skin(...c, hl, hh, .008, amber, 'marker', 8); pipe(rim(s > 0 ? .535 : -.93, s > 0 ? .93 : -.535, hl, hh).map(p => [p[0], p[1], p[2] - .006]), .009, black, true, 90); });
  // front bumper, valance, fog lights
  const wrapZ = x => { const a = Math.abs(x) / 1.0; return NOSE + .15 - .10 * a * a - .30 * a ** 9; };
  const bar = (y0, y1, bulge, m, name) => add(sheet(steps(-1, 1, 70), steps(0, 1, 12), (x, t) => [x * .99, lerp(y0, y1, t), wrapZ(x) - .06 + bulge * Math.sin(Math.PI * (.12 + .76 * t))]), m, undefined, undefined, name);
  bar(.43, .635, .075, chrome, 'bumper_front'); bar(.27, .43, .03, black, 'valance'); add(sheet(steps(-1, 1, 40), [0, 1], (x, t) => [x * .99, .632, t ? 2.5 : wrapZ(x) - .034]), black);
  both(s => { add(new T.CylinderGeometry(.05, .05, .02, 24), lensM, [s * .6, .35, wrapZ(.6) - .022], [Math.PI / 2, 0, 0], 'fog'); add(new T.TorusGeometry(.054, .008, 8, 24), black, [s * .6, .35, wrapZ(.6) - .014]); });
  const plate = new T.MeshStandardMaterial({roughness: .5, map: picture(384, 192, (x, w, h) => { x.fillStyle = '#dfe9f2'; x.fillRect(0, 0, w, h); x.fillStyle = '#5f8fb8'; x.fillRect(0, h * .72, w, h * .28); x.fillStyle = '#2f6b45'; for (let i = 0; i < 30; i++) { x.beginPath(); x.moveTo(i * 13, h * .74); x.lineTo(i * 13 + 7, h * .6 - i % 4 * 5); x.lineTo(i * 13 + 14, h * .74); x.fill(); } x.fillStyle = '#12284f'; x.textAlign = 'center'; x.font = '900 84px Arial,sans-serif'; x.fillText('BLKPEARL', w / 2, h * .57, w * .92); x.font = '700 24px Arial,sans-serif'; x.fillText('10,000 LAKES', w / 2, h * .93); x.fillText('ICE FISHIN', w / 2, h * .15); })});
  add(new T.PlaneGeometry(.305, .152), plate, [0, .53, wrapZ(0) + .02], [0, 0, 0], 'plate');

  // ---- cab: sides with window openings, glass, roof ----
  const RY = 1.80, cx = y => lerp(.925, .735, (y - BELT) / (RY - BELT)), P = (z, y, o = 0) => [cx(y) + o, y, z];
  const outline = [[1.24, BELT - .02], [1.0, 1.35], [.66, 1.6], [.42, 1.755], [.30, RY], [-.98, RY], [-1.06, 1.75], [CAB + .01, 1.5], [CAB + .012, BELT - .02]];
  const W1 = [[.93, 1.225], [.86, 1.32], [.60, 1.545], [.36, 1.70], [.24, 1.735], [.115, 1.735], [.115, 1.225]], W2 = [[.02, 1.225], [.02, 1.735], [-.80, 1.735], [-.885, 1.70], [-.93, 1.52], [-.935, 1.225]];
  const shape = pts => { const c = new T.Shape(); const n = pts.length; pts.forEach((p, i) => { const q = pts[(i + 1) % n], o = pts[(i + n - 1) % n], cut = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.min(.035, l * .4) / l; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }, a = cut(p, o), b = cut(p, q); i ? c.lineTo(...a) : c.moveTo(...a); c.quadraticCurveTo(...p, ...b); }); c.closePath(); return c; };
  const onSide = (g, s, off = 0) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getX(i), y = p.getY(i), d = p.getZ(i); p.setXYZ(i, s * (cx(y) - .035 + d + off), y, z); } g.computeVertexNormals(); const q = g.attributes.normal; for (let i = 0; i < q.count; i++) if (Math.abs(q.getX(i)) > .8) { const t = .32 * sm(BELT + .1, RY, p.getY(i)) - .06, l = Math.hypot(1, t); q.setXYZ(i, Math.sign(q.getX(i)) / l, t / l * Math.sign(q.getX(i)) * s, 0); } return g; };
  both(s => {
    const o = shape(outline); o.holes.push(...[W1, W2].map(w => new T.Path(shape(w).getPoints(6)))); add(onSide(new T.ExtrudeGeometry(o, {depth: .035, bevelEnabled: false, curveSegments: 6}), s), paint, undefined, undefined, 'cab_side');
    for (const w of [W1, W2]) { add(onSide(new T.ShapeGeometry(shape(w), 6), s, .018), glass, undefined, undefined, 'side_glass').castShadow = false; pipe(shape(w).getPoints(5).slice(0, -1).map(([z, y]) => 0) && shape(w).getPoints(5).slice(0, -1).map(q => { const p = P(q.x, q.y, .001); return [s * p[0], p[1], p[2]]; }), .009, rubber, true, 110); }
    pipe([[s * .975, BELT - .005, 1.12], [s * .955, BELT + .004, .5], [s * .955, BELT + .004, -.4], [s * .955, BELT + .004, CAB + .03]], .014, rubber);
    add(sheet(steps(CAB + .012, 1.2, 20), [0, 1], (z, t) => [s * lerp(X(top(z), z), .885, t), BELT + .002 - .012 * t, z]), paint);
    for (const z of [.065]) pipe([[s * (cx(1.2) + .001), 1.2, z], [s * (cx(RY - .02) + .001), RY - .02, z]], .004, seam);
    // mirrors
    const m = add(box(.13, .2, .23, .05), black, [s * 1.09, 1.29, .92], [0, s * Math.PI / 2 + s * -1.35, 0], 'mirror'); add(new T.PlaneGeometry(.165, .15).scale(.6, 1, 1), chrome, [s * 1.095, 1.29, .795], [0, Math.PI, 0]); add(box(.12, .05, .06, .02), black, [s * .98, 1.24, .93]); m.rotation.y = 0;
  });
  // windshield and back glass bow outward
  const ws = (u, t) => { const y = lerp(BELT - .005, 1.765, t), z = lerp(1.25, .40, t), b = 1 - u * u; return [u * (cx(y) - .012), y + .012 * b * t, z + .10 * b * (1 - .4 * t)]; };
  add(sheet(steps(-1, 1, 24), steps(0, 1, 10), ws), glass, undefined, undefined, 'windshield').castShadow = false;
  both(s => pipe(steps(0, 1, 8).map(t => ws(s * .985, t)), .02, paint)); pipe(steps(-1, 1, 14).map(u => ws(u, 0)), .016, rubber); pipe(steps(-1, 1, 14).map(u => ws(u, 1)), .014, paint);
  add(sheet(steps(-1, 1, 30), [0, 1], (u, t) => { const p = ws(u, 0), z = 1.135; return t ? p : [u * hw(z) * .99, top(z) + .075 * (1 - Math.abs(u) ** 3.2), Math.max(z, p[2] - .001)]; }), black, undefined, undefined, 'cowl');
  both(s => { pipe([[s * .1 + .25, 1.265, 1.375], [s * .1 - .1, 1.30, 1.31]], .007, rubber); });
  const bg = (u, t) => { const y = lerp(1.24, 1.735, t); return [u * (cx(y) - .10), y, lerp(CAB - .005, -1.055, t) - .025 * (1 - u * u)]; };
  add(sheet(steps(-1, 1, 16), steps(0, 1, 6), bg, true), glass, undefined, undefined, 'rear_glass').castShadow = false;
  const back = (u, y) => [u * (cx(y) - .003), y, lerp(CAB + .003, -1.02, sm(1.1, 1.8, y)) - .025 * (1 - u * u)];
  add(sheet(steps(-1, 1, 20), steps(.55, 1.245, 6), (u, y) => back(u, y), true), paint, undefined, undefined, 'cab_back'); add(sheet(steps(-1, 1, 20), steps(1.725, RY, 3), (u, y) => back(u, y), true), paint);
  both(s => add(sheet([0, 1], steps(1.2, 1.76, 10), (t, y) => { const k = t ? 1 : (cx(y) - .12) / cx(y); return back(s * k, y); }, s > 0), paint)); pipe([...steps(-1, 1, 12).map(u => bg(u, 0)), ...steps(1, -1, 12).map(u => bg(u, 1))], .011, rubber, true, 120);
  const zr = [.40, -1.03];                    // roof: soft crown, rolled edges
  add(sheet(steps(-1, 1, 36), steps(0, 1, 30), (u, t) => { const a = Math.abs(u), z = lerp(zr[0] + .075 * (1 - u * u), zr[1] - .03 * (1 - u * u), t), e = Math.sqrt(Math.max(0, 1 - a ** 5)), f = Math.min(1, .35 + .65 * Math.sqrt(clamp(Math.min(t, 1 - t) / .2))); return [u * (cx(RY) + .004), RY - .035 + .1 * e * f, z]; }, false), paint, undefined, undefined, 'roof');
  add(sheet(steps(-1, 1, 12), steps(0, 1, 6), (u, t) => [u * .71, 1.775, lerp(.42, -1.03, t)]), std('#8b8984', .95, {side: T.DoubleSide}), undefined, undefined, 'headliner');
  pipe([[-.66, 1.2, CAB - .06], [-.66, 1.2, CAB - .061], [.66, 1.2, CAB - .06]], .012, black);

  // ---- bed ----
  const liner = std('#1b1c1e', .9, {side: T.DoubleSide}), ribs = picture(64, 8, x => { x.fillStyle = '#26272a'; x.fillRect(0, 0, 64, 8); x.fillStyle = '#0f1011'; x.fillRect(0, 0, 26, 8); }); ribs.wrapS = T.RepeatWrapping; ribs.repeat.x = 14;
  add(new T.PlaneGeometry(1.7, 1.68), new T.MeshStandardMaterial({map: ribs, roughness: .9}), [0, .73, (TAIL + CAB) / 2], [-Math.PI / 2, 0, 0], 'bed_floor');
  both(s => { add(sheet(steps(TAIL + .06, CAB - .02, 12), [0, 1], (z, t) => [s * .845, lerp(.72, 1.2, t), z], s < 0), liner); add(sheet(steps(TAIL + .02, CAB - .012, 16), steps(0, 1, 4), (z, t) => [s * lerp(X(1.2, z), .84, t), 1.2 + .018 * Math.sin(Math.PI * t), z]), black, undefined, undefined, 'bed_rail'); add(box(.24, .2, .82, .05), liner, [s * .75, .83, REAR]); });
  add(new T.PlaneGeometry(1.72, .5), liner, [0, .96, CAB - .035], [0, Math.PI, 0]); add(new T.PlaneGeometry(1.72, .5), liner, [0, .96, CAB - .04]);
  const gate = add(box(1.62, .55, .055, .03), paint, [0, .925, TAIL + .02], [0, 0, 0], 'tailgate'); add(box(1.4, .29, .012, .03), paint, [0, .885, TAIL - .01]); add(box(.24, .07, .02, .015), black, [0, 1.115, TAIL - .012], [0, 0, 0], 'gate_handle');
  add(new T.PlaneGeometry(.17, .074), ovalM, [-.56, 1.115, TAIL - .012], [0, Math.PI, 0]); add(new T.PlaneGeometry(.2, .062), f150, [.57, 1.115, TAIL - .012], [0, Math.PI, 0]);
  const pearl = picture(1536, 300, (x, w, h) => { const g = x.createLinearGradient(0, 40, 0, h - 40); g.addColorStop(0, '#ffffff'); g.addColorStop(.5, '#aeb6bf'); g.addColorStop(.55, '#737b85'); g.addColorStop(1, '#e8ecf0'); x.font = '900 190px "Pirata One",Papyrus,Georgia,"Times New Roman",serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.fillStyle = g; x.fillText('BLACK', 340, h / 2, 600); x.fillText('PEARL', w - 340, h / 2, 600);
    x.translate(w / 2, h / 2 - 8); x.strokeStyle = x.fillStyle = '#e9edf1'; x.lineWidth = 11; x.lineCap = 'round';              // skull over crossed ice rods
    for (const k of [-1, 1]) { x.beginPath(); x.moveTo(-k * 104, 112); x.lineTo(k * 104, -76); x.stroke(); x.beginPath(); x.arc(-k * 76, 98, 15, 0, 7); x.fill(); }
    x.beginPath(); x.arc(0, -8, 62, 0, 7); x.fill(); x.fillRect(-34, 34, 68, 44); x.fillStyle = '#0a0b0d'; for (const k of [-1, 1]) { x.beginPath(); x.ellipse(k * 25, -4, 16, 19, k * .2, 0, 7); x.fill(); x.fillRect(k * 12 - 2, 54, 4, 24); } x.beginPath(); x.moveTo(0, 16); x.lineTo(-9, 34); x.lineTo(9, 34); x.fill(); });
  add(new T.PlaneGeometry(1.3, .254), new T.MeshStandardMaterial({map: pearl, transparent: true, roughness: .35, metalness: .3}), [0, .885, TAIL - .019], [0, Math.PI, 0], 'name');
  const tl = picture(96, 288, (x, w, h) => { x.fillStyle = '#8f0d10'; x.fillRect(0, 0, w, h); x.fillStyle = '#e4e6e8'; x.fillRect(0, h * .40, w, h * .2); x.fillStyle = 'rgba(255,90,80,.35)'; for (let i = 0; i < h; i += 9) x.fillRect(0, i, w, 3); x.fillStyle = '#6d080b'; x.fillRect(0, h * .39, w, 3); x.fillRect(0, h * .6, w, 3); });
  const tail = new T.MeshPhysicalMaterial({map: tl, roughness: .15, clearcoat: 1, emissive: '#ff1a10', emissiveMap: tl, emissiveIntensity: .12}); tail.name = 'taillight';
  both(s => { add(box(.125, .37, .06, .02), black, [s * .885, .96, TAIL + .022]); add(new T.PlaneGeometry(.108, .34), tail, [s * .885, .96, TAIL - .0095], [0, Math.PI, 0], 'taillight'); });
  add(sheet(steps(-1, 1, 50), steps(0, 1, 10), (x, t) => [x * .97, lerp(.44, .63, t), TAIL - .10 + .05 * x ** 4 + .13 * Math.abs(x) ** 16 - .035 * Math.sin(Math.PI * t)], true), chrome, undefined, undefined, 'bumper_rear'); add(sheet(steps(-1, 1, 20), [0, 1], (x, t) => [x * .93, .628, lerp(TAIL - .1 + .05 * x ** 4, TAIL + .03, t)]), black);
  add(new T.PlaneGeometry(.305, .152), plate, [0, .535, TAIL - .139], [0, Math.PI, 0]); add(box(.075, .06, .2, .01), black, [0, .40, TAIL - .1]); add(new T.SphereGeometry(.028, 16, 12), chrome, [0, .475, TAIL - .19]);

  add(box(1.86, .62, .05, .02), under, [0, .84, CAB + .035]); both(s => add(box(.1, .7, .05, .02), under, [s * .9, .83, CAB]));
  // ---- underneath ----
  add(box(1.24, .3, 5.1, .03), under, [0, .52, -.05]); add(box(1.24, .4, 1.4, .03), under, [0, .82, 1.95]); both(s => add(box(.07, .12, 5.2, .02), under, [s * .42, .34, -.05])); for (const z of [FRONT, REAR]) add(new T.CylinderGeometry(.045, .045, 1.4, 12), under, [0, AXLE - .02, z], [0, 0, Math.PI / 2]); add(new T.SphereGeometry(.13, 16, 12), under, [0, AXLE - .02, REAR]); pipe([[-.3, .3, .6], [-.45, .29, -.6], [-.62, .33, -1.8], [-.72, .36, -2.2]], .03, std('#5a5a5c', .5, {metalness: .7}));

  // ---- wheels ----
  const tyre = new T.LatheGeometry([[.205, -.10], [.24, -.118], [.31, -.128], [.355, -.122], [.378, -.104], [.388, -.07], [.39, 0], [.388, .07], [.378, .104], [.355, .122], [.31, .128], [.24, .118], [.205, .10]].map(p => new T.Vector2(...p)), 56), tread = picture(1024, 128, (x, w, h) => { x.fillStyle = '#1b1c1d'; x.fillRect(0, 0, w, h); x.fillStyle = '#050505'; for (let i = 0; i < 64; i++) { x.save(); x.translate(i * 16, 0); x.fillRect(0, h * .3, 5, h * .16); x.fillRect(8, h * .54, 5, h * .16); x.restore(); } x.fillRect(0, h * .48, w, 5); });
  const rubberT = new T.MeshStandardMaterial({map: tread, roughness: .93});
  const spoke = new T.Shape(); spoke.absarc(0, 0, .2, 0, Math.PI * 2); for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4 + Math.PI * .7, h = new T.Path(), q = (r, d) => [r * Math.cos(a + d), r * Math.sin(a + d)]; h.moveTo(...q(.085, 0)); h.quadraticCurveTo(...q(.12, .32), ...q(.165, .38)); h.quadraticCurveTo(...q(.178, 0), ...q(.165, -.38)); h.quadraticCurveTo(...q(.12, -.32), ...q(.085, 0)); spoke.holes.push(h); }
  const disc = new T.ExtrudeGeometry(spoke, {depth: .03, bevelSize: .006, bevelThickness: .008, bevelSegments: 3, curveSegments: 40});
  for (const [n, z] of [['front', FRONT], ['rear', REAR]]) both(s => {
    const w = new T.Group(); w.name = `wheel_${n}_${s > 0 ? 'left' : 'right'}`; w.position.set(s * .835, AXLE, z); const k = new T.Group(); k.rotation.y = s * Math.PI / 2; w.add(k); truck.add(w);
    add(tyre, rubberT, [0, 0, 0], [Math.PI / 2, 0, 0], 'tyre', k); add(new T.CylinderGeometry(.208, .208, .19, 40, 1, true), std('#7d8084', .4, {metalness: .8, side: T.DoubleSide}), [0, 0, 0], [Math.PI / 2, 0, 0], '', k); add(new T.CylinderGeometry(.16, .16, .02, 32), under, [0, 0, .0], [Math.PI / 2, 0, 0], '', k); add(new T.TorusGeometry(.207, .011, 10, 48), alloy, [0, 0, .102], [0, 0, 0], '', k); add(disc, alloy, [0, 0, .055], [0, 0, 0], 'rim', k); add(new T.CylinderGeometry(.042, .048, .035, 24), alloy, [0, 0, .105], [Math.PI / 2, 0, 0], '', k); for (let i = 0; i < 5; i++) add(new T.CylinderGeometry(.008, .008, .02, 8), chrome, [.063 * Math.cos(i * 1.2566), .063 * Math.sin(i * 1.2566), .098], [Math.PI / 2, 0, 0], '', k);
  });

  // ---- inside ----
  const seat = (x, z, w, name) => { const g = new T.Group(); g.name = name; g.position.set(x, 0, z); truck.add(g); add(box(w, .17, .52, .06), cloth, [0, .80, 0], [-.08, 0, 0], '', g); add(box(w * .96, .62, .15, .06), cloth, [0, 1.12, -.29], [-.2, 0, 0], '', g); for (const h of w > .8 ? [-w * .3, w * .3] : [0]) add(box(.27, .17, .1, .04), cloth, [h, 1.475, -.37], [-.15, 0, 0], '', g); add(box(w * .9, .2, .42, .02), trim, [0, .66, 0], [0, 0, 0], '', g); return g; };
  seat(.41, .28, .6, 'seat_driver'); seat(-.41, .28, .6, 'seat_passenger'); seat(0, -.62, 1.4, 'seat_rear'); add(box(.2, .16, .5, .04), trim, [0, .83, .3], [0, 0, 0], 'console');
  add(new T.PlaneGeometry(1.75, 2.3), std('#2a2a2b', 1), [0, .675, .05], [-Math.PI / 2, 0, 0]); both(s => { add(sheet(steps(CAB + .03, 1.12, 10), [0, 1], (z, t) => [s * lerp(.885, .878, t), lerp(.66, 1.185, t), z], s < 0), trim, undefined, undefined, 'door_card'); for (const z of [.4, -.5]) add(box(.07, .06, .5, .02), cloth, [s * .85, .99, z]); });
  add(sheet(steps(-1, 1, 24), steps(0, 1, 16), (u, t) => { const a = t * 2.5, r = .12; return [u * .875, t < .35 ? lerp(1.19, 1.205, t / .35) : lerp(1.205, .80, (t - .35) / .65), t < .35 ? lerp(1.22, .93, t / .35) : .93 - .055 * Math.sin((t - .35) / .65 * Math.PI) + .10 * sm(.6, 1, t)]; }), trim, undefined, undefined, 'dash');
  const gauges = picture(512, 160, (x, w, h) => { x.fillStyle = '#0a0b0c'; x.fillRect(0, 0, w, h); for (const [cx, R, n] of [[150, 66, 11], [330, 66, 9], [450, 34, 5], [44, 34, 5]]) { x.strokeStyle = '#cfe8d8'; x.lineWidth = 3; for (let i = 0; i < n; i++) { const a = Math.PI * (.8 + 1.4 * i / (n - 1)); x.beginPath(); x.moveTo(cx + Math.cos(a) * R, h / 2 + Math.sin(a) * R); x.lineTo(cx + Math.cos(a) * R * .84, h / 2 + Math.sin(a) * R * .84); x.stroke(); } x.strokeStyle = '#ff5a2a'; x.lineWidth = 4; x.beginPath(); x.moveTo(cx, h / 2); x.lineTo(cx - R * .7, h / 2 + R * .3); x.stroke(); } x.fillStyle = '#cfe8d8'; x.font = '16px Arial'; x.textAlign = 'center'; x.fillText('MPH', 330, h * .72); });
  add(box(.42, .17, .06, .03), std('#19191a', .7), [.41, 1.125, .875], [-.25, 0, 0]); add(new T.PlaneGeometry(.36, .115), new T.MeshStandardMaterial({map: gauges, emissive: '#fff', emissiveMap: gauges, emissiveIntensity: .6, roughness: .4}), [.41, 1.128, .842], [.25, Math.PI, 0], 'gauges');
  const radio = picture(256, 160, (x, w, h) => { x.fillStyle = '#141416'; x.fillRect(0, 0, w, h); x.fillStyle = '#0c2a22'; x.fillRect(50, 14, 156, 42); x.fillStyle = '#58f0b0'; x.font = '700 32px monospace'; x.textAlign = 'center'; x.fillText('101.3 FM', w / 2, 46); x.fillStyle = '#3a3a3d'; for (let i = 0; i < 6; i++) x.fillRect(20 + i * 37, 68, 31, 20); for (const c of [50, 128, 206]) { x.beginPath(); x.arc(c, 124, 21, 0, 7); x.fill(); } }); add(new T.PlaneGeometry(.24, .15), new T.MeshStandardMaterial({map: radio, emissive: '#fff', emissiveMap: radio, emissiveIntensity: .5, roughness: .5}), [0, 1.04, .868], [.1, Math.PI, 0], 'radio');
  const sw = new T.Group(); sw.name = 'steering_wheel'; sw.position.set(.41, 1.085, .66); sw.rotation.set(.42, Math.PI, 0); truck.add(sw); add(new T.TorusGeometry(.19, .016, 12, 48), std('#1a1a1b', .6), undefined, undefined, '', sw); add(box(.14, .11, .05, .03), std('#222223', .7), [0, -.01, -.01], [0, 0, 0], '', sw); for (const a of [0, Math.PI, -Math.PI / 2 - .45, -Math.PI / 2 + .45]) add(box(.13, .032, .02, .01), std('#222223', .7), [.115 * Math.cos(a), .115 * Math.sin(a), -.008], [0, 0, a], '', sw); add(new T.PlaneGeometry(.06, .026), ovalM, [0, 0, .0165], [0, 0, 0], '', sw); pipe([[.41, 1.075, .68], [.41, 1.02, .92]], .03, trim);
  add(box(.24, .065, .02, .02), black, [0, 1.655, .52], [.15, 0, 0], 'rear_view_mirror'); add(new T.PlaneGeometry(.215, .045), chrome, [0, 1.655, .508], [.1, Math.PI, 0]);
  truck.userData = {seats: {driver: [.41, .885, .28], passenger: [-.41, .885, .28], rear_left: [.42, .885, -.62], rear_right: [-.42, .885, -.62]}, eye: [.41, 1.5, .2], wheelbase: FRONT - REAR};
  return truck;
}
