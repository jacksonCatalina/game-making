// What a guy sees after the wrong can: fish swimming through the air of the shack. Each player only sees his own.
// How far gone he is (hal, 0..1) decides how many come. About .2: a stray now and then. .45: a school. .7: the lot. They always swim in and out of view, never pop.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeFish} from './fishmodels.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), {sin, cos, max, min, abs, PI} = Math, cl = (x, a = 0, b = 1) => min(b, max(a, x)), sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, rand = (a, b) => a + (b - a) * Math.random();
let W = null, small = false; export const link = (w, s) => { W = w; small = s; };        // {R, S, live, split, ticks, gfx}, handed over by world.js

// ---- one fish = one mesh: his four pictures painted onto one sheet, so a whole school is only a few draws ----
const AT = 1024, BOX = [[0, 8, 1024, 384], [8, 404, 496, 240], [520, 404, 248, 504]];   // body, eyes, fins on the sheet
function sheet(kind) {
  const [body, eye, bits, fins] = makeFish(kind).children, c = document.createElement('canvas'); c.width = c.height = AT; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, AT, AT);
  [body, eye, fins].forEach((m, i) => { const [X, Y, w, h] = BOX[i]; x.drawImage(m.material.map.image, X - 6, Y - 6, w + 12, h + 12); x.drawImage(m.material.map.image, X, Y, w, h); });
  const put = (m, i, flip) => { const g = m.geometry, n = g.attributes.position.count, q = new THREE.BufferGeometry(), u = new Float32Array(n * 2), k = g.attributes.color ? g.attributes.color.array : new Float32Array(n * 3).fill(1); for (let j = 0; j < n; j++) { if (i < 0) { u[j * 2] = u[j * 2 + 1] = .95; continue; } const [X, Y, w, h] = BOX[i], a = cl(g.attributes.uv.getX(j)), b = cl(g.attributes.uv.getY(j)); u[j * 2] = (X + .5 + a * (w - 1)) / AT; u[j * 2 + 1] = (Y + .5 + (flip ? 1 - b : b) * (h - 1)) / AT; } q.setAttribute('position', g.attributes.position); q.setAttribute('normal', g.attributes.normal); q.setAttribute('uv', new THREE.BufferAttribute(u, 2)); q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(k), 3)); q.setIndex(g.index); return q; };
  const parts = [put(body, 0), put(eye, 1, 1), put(bits, -1), put(fins, 2)], map = new THREE.CanvasTexture(c); map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; return {parts, map};
}
function hat() {                                       // a knitted hat with a bobble, for the walleye who feels the cold
  const L = [], a = (G, col, p, r, s) => { const g = new THREE.Mesh(G); g.position.set(...p); if (r) g.rotation.set(...r); if (s) g.scale.set(...s); g.updateMatrix(); G.applyMatrix4(g.matrix); const n = G.attributes.position.count, C = new THREE.Color(col), k = new Float32Array(n * 3), u = new Float32Array(n * 2).fill(.95); for (let i = 0; i < n; i++) { const f = 1 + .1 * sin(i * 2.4); k.set([C.r * f, C.g * f, C.b * f], i * 3); } G.setAttribute('color', new THREE.BufferAttribute(k, 3)); G.setAttribute('uv', new THREE.BufferAttribute(u, 2)); L.push(G); }, T = [0, 0, .2], at = (x, y) => [.318 + x * .98 - y * .2, .092 + y * .98 + x * .2, 0];
  a(new THREE.SphereGeometry(.078, 18, 7, 0, PI * 2, 0, PI / 2), '#2c62ad', at(0, .012), T, [1, 1.35, .92]); a(new THREE.TorusGeometry(.069, .0075, 6, 18), '#f0b83a', at(0, .052), [PI / 2, .2, 0], [.96, .88, 1.2]); a(new THREE.TorusGeometry(.077, .0155, 8, 20), '#c9372a', at(0, .012), [PI / 2, .2, 0], [1, .92, 1.15]); a(new THREE.IcosahedronGeometry(.034, 1), '#f3e6c8', at(0, .128)); const last = L[3]; last.setIndex([...Array(last.attributes.position.count).keys()]); return L;
}
// same paint and warm edge light as the caught fish, plus a swim: the wave runs from nose to tail and the body bends into turns. uW = where in the stroke, how hard, bend, waves
const skin = (map, u) => { const m = new THREE.MeshStandardMaterial({map, vertexColors: true, roughness: .48, envMapIntensity: .6, side: 2}); m.onBeforeCompile = s => { s.uniforms.uW = u; s.vertexShader = 'uniform vec4 uW;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
  float sT = .5 - position.x, aT = uW.y * (.12 + sT * sT), wT = uW.x - sT * uW.w, bT = sT - .35, zT = aT * sin(wT) + uW.z * bT * bT, dT = 2. * uW.y * sT * sin(wT) - aT * uW.w * cos(wT) + 2. * uW.z * bT; objectNormal = normalize(vec3(objectNormal.x + dT * objectNormal.z, objectNormal.yz));`).replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.z += zT;');
  s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float rf = pow(1. - saturate(dot(normalize(vViewPosition), normal)), 3.); outgoingLight += diffuseColor.rgb * (.24 + .5 * rf * vec3(1., .88, .74));\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'airfish'; return m; };
const KINDS = ['bluegill', 'perch', 'crappie', 'muskie', 'walleye', 'bass'], geo = {}, maps = {};
const swimmer = (kind, size) => { const u = {value: new THREE.Vector4(rand(0, 6), .1, 0, 5)}, m = new THREE.Mesh(geo[kind], skin(maps[kind], u)); m.scale.setScalar(size); m.frustumCulled = false; m.visible = false; m.userData.u = u.value; return m; };
// who's who: 0-5 the school, then the muskie, the walleye in the hat and the bass who stares
const CAST = [['bluegill', .25], ['perch', .27], ['crappie', .26], ['perch', .23], ['bluegill', .21], ['crappie', .23], ['muskie', .74], ['walleye', .36], ['bass', .36]], MUSKIE = 6, HAT = 7, STARE = 8, N = 9, NB = 16;
let step = 0, wait = 0, G = null, fish = [], bub = null, ready = false;
function build() {                                     // a bit each time, so nobody notices
  if (step < KINDS.length) { const k = KINDS[step++], {parts, map} = sheet(k); if (k === 'walleye') parts.push(...hat()); geo[k] = mergeGeometries(parts); maps[k] = map; W.R.initTexture(map); return; }
  G = new THREE.Group(); G.name = 'airfish'; G.visible = false; fish = CAST.map(([k, s]) => { const m = swimmer(k, s); G.add(m); return m; });
  const m = new THREE.MeshStandardMaterial({color: '#cfeaf0', roughness: .12, transparent: true, depthWrite: false}); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float rf = 1. - saturate(dot(normalize(vViewPosition), normal)); diffuseColor.a = .16 + .8 * rf * rf; outgoingLight += diffuseColor.rgb * .35;\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'airbubble';
  bub = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), m, NB); bub.frustumCulled = false; bub.renderOrder = 3; G.add(bub); W.S.shack.add(G); warm(G, W.S.shack); ready = true;
}
function warm(o, sc) { const {R, gfx} = W, c = new THREE.PerspectiveCamera(), go = () => { try { R.compile(o, c, sc); } catch (e) {} }; go(); if (gfx.g.level > 1) { const rt = new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType}), was = R.getRenderTarget(); R.setRenderTarget(rt); go(); R.setRenderTarget(was); rt.dispose(); } }

// ---- swimming ----
const d = V(), e = V(), X = V(), Y = V(), Z = V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = V(0, 1, 0);
const swim = (kind, size, s) => ({kind, size, on: 0, p: V(), v: V(), h: V(1, 0, 0), roll: 0, bend: 0, ph: rand(0, 6), amp: .1, cr: s, way: null, k: 0, t: 0, still: 0, look: null, lk: V(), slot: 0});
function go(f, to, sp, dt, k = 2.6) { d.copy(to).sub(f.p); const L = d.length() || 1; d.multiplyScalar(sp / L); f.v.lerp(d, 1 - Math.exp(-dt * k)); return L; }
function finish(f, dt) {                               // move, point the nose, lean into the turn, beat the tail
  f.p.addScaledVector(f.v, dt); const sp = f.v.length(), ox = f.h.x, oz = f.h.z; e.copy(f.look || f.v); { const q = .62 * Math.hypot(e.x, e.z); e.y = cl(e.y, -q, q); } if (e.lengthSq() > 1e-6) f.h.lerp(e.normalize(), 1 - Math.exp(-dt * (f.look ? 2.2 : 6))).normalize();
  const turn = (ox * f.h.z - oz * f.h.x) / max(dt, .001); f.roll += (cl(-turn * .28, -.55, .55) - f.roll) * min(1, dt * 4); f.bend += (cl(turn * .16, -.32, .32) - f.bend) * min(1, dt * 4); f.ph += dt * (3.5 + 13 * sp / (.35 + f.size)); f.amp += (cl(.05 + sp * .22, .05, .17) - f.amp) * min(1, dt * 3);
}
function pose(m, f, s = 1) {                           // s = -1: the same swim seen from the other chair
  m.visible = !!f.on; if (!f.on) return; X.copy(f.h); X.x *= s; Z.crossVectors(X, UP).normalize(); Y.crossVectors(Z, X); M.makeBasis(X, Y, Z); m.quaternion.setFromRotationMatrix(M).multiply(Q.setFromAxisAngle(d.set(1, 0, 0), f.roll * s)); m.position.copy(f.p); m.position.x *= s; m.userData.u.set(f.ph, f.amp, f.bend * s, 5);
}
// Places are written for the left chair the way he sees them: across (-1 left, 1 right), up (-1 bottom, 1 top), metres away. The clear bit is between his gauges and the fish finder, above the rod tip.
const EYE = V(-.541, 1.23, .541), F_ = V(-.344, .34, -.36).sub(EYE).normalize(), R_ = V().crossVectors(F_, UP).normalize(), U_ = V().crossVectors(R_, F_), at = (u, v, a, to = V()) => to.copy(EYE).addScaledVector(F_, a).addScaledVector(R_, u * .67 * a).addScaledVector(U_, v * .754 * a);
const TIP = V(-.43, .605, -.2).sub(EYE).normalize();   // where his rod tip is, from his eye: fish get lifted off it
const TL = V(-.98, 1.5, -.12), TR = V(.72, 1.55, -.62), TM = V(-.3, 1.55, -.5), GAZE = at(-.52, .02, .74), OFF = V(.95, 1.6, -.66);   // just overhead is out of sight
const ROUTE = {stray: [[TL, at(-.7, .3, .95), at(-.25, .36, .98), at(.25, .5, 1.06), TR], [TR, at(.35, .5, 1.1), at(-.1, .42, .98), at(-.6, .15, .92), TL]], muskie: [[TL, at(-.85, .34, .82), at(-.15, .47, .82), at(.6, .52, .92), OFF], [OFF, at(.6, .52, .92), at(-.1, .47, .82), at(-.8, .28, .82), V(-1, 1.6, 0)]], hat: [[TR, at(.35, .52, 1.08), at(-.2, .44, .96), at(-.7, .12, .88), at(-.62, -.02, .8), at(-.2, .42, .92), at(.25, .52, 1.04), OFF]], stare: [[TL, at(-.8, .3, .92), GAZE]], out: [GAZE, at(-.85, .2, .85), V(-1.02, 1.65, 0)]};
const mk = () => ({h: 0, a: rand(0, 6), solo: 0, T: 0, gap: 3, rest: 0, stay: 0, f: CAST.map(([k, s], i) => Object.assign(swim(k, s, i < 6 ? .4 : i === MUSKIE ? .3 : .24), {slot: i})), next: [rand(1, 3), rand(5, 9), rand(2, 5), rand(9, 14)], vp: new THREE.Matrix4(), seen: false}), st = [mk(), mk()];
const out = (S, p, r, s) => { if (!S.seen) return true; d.copy(p); d.x *= s; e.copy(d).applyMatrix4(S.vp); const w = S.vp.elements, k = w[3] * p.x * s + w[7] * p.y + w[11] * p.z + w[15]; return k < .02 || abs(e.x) > 1 + r / k * 2 || abs(e.y) > 1 + r / k * 1.6; };   // off his half of the screen?
function start(S, f, way, s) { if (!out(S, way[0], f.size * .6, s)) return false; f.on = 1; f.way = way; f.k = 1; f.still = f.gone = f.t = 0; f.look = null; f.p.copy(way[0]); f.v.copy(way[1]).sub(way[0]).setLength(f.cr); f.h.copy(f.v).normalize(); f.roll = f.bend = 0; return true; }
const orbit = V(); function ring(S, k, fi) { const a = S.a - (k % 3) * .4 - (k > 2 ? .2 : 0), o = k > 2 ? 1 : -1, n = 1 - fi, q = sin(a), bob = .03 * sin(S.T * .9 + k * 2); at(-.12 + .2 * fi - .24 * S.solo + (.62 - .22 * fi - .1 * S.solo + .04 * o) * cos(a), (.46 + .06 * S.solo - .12 * q + .08 * o) * n + (.68 + .05 * q + .05 * o) * fi + bob, .93 - .1 * q + .04 * o + .08 * fi, orbit); orbit.y = max(orbit.y, .6 + .24 * sm(-.34, -.52, orbit.z)); return orbit; }   // round and round, low side near, high side far
function tick1(i, L, dt) {
  const S = st[i], s = i ? -1 : 1, F = S.f; S.h += (cl(L.hal || 0) - S.h) * min(1, dt * .9); const h = S.h, live = F.some(f => f.on); if (h < .15 && !live) return; S.T += dt; S.solo = L === W.live ? 1 : 0; const fi = S.fi = cl((S.fi || 0) + (L.fight ? dt : -dt) * .8), low = W.gfx.g.level === 0;
  // how many are in the school just now
  let n = h < .43 ? 0 : h > .68 ? 6 : 3 + Math.round((h - .43) * 12); if (low) n = min(n, 4); if (L.fight) n = min(n, 4); if (n && h < .68) { S.stay += dt; if (S.stay > 19) { n = 0; if (S.stay > 25) S.stay = 0; } } S.a -= dt * .82; S.gap -= dt;
  // strays and the oddballs turn up on their own clocks
  const N = S.next; for (let k = 0; k < 4; k++) N[k] -= dt; if (h >= .15 && h < .43 && N[0] <= 0) { const f = F[Math.random() * 3 | 0], g = F[3 + (Math.random() * 3 | 0)], w = ROUTE.stray[Math.random() * 2 | 0]; if (!f.on && start(S, f, w, s)) { N[0] = 11 - 16 * (h - .15) + rand(0, 4); if (h > .29) { g.lag = 1; g.lw = w; } } }
  for (const f of F) if (f.lag && !f.on) { f.lag -= dt; if (f.lag <= 0) { f.lag = 0; start(S, f, f.lw, s); } }
  if (!L.fight) { if (h > .7 && N[1] <= 0 && !F[MUSKIE].on && start(S, F[MUSKIE], ROUTE.muskie[Math.random() * 2 | 0], s)) N[1] = rand(17, 25); if (h > .57 && N[2] <= 0 && !F[HAT].on && start(S, F[HAT], ROUTE.hat[0], s)) N[2] = rand(20, 28); if (h > .7 && N[3] <= 0 && !F[STARE].on && !F[MUSKIE].on && start(S, F[STARE], ROUTE.stare[0], s)) N[3] = rand(21, 30); }
  for (let k = 0; k < F.length; k++) { const f = F[k]; if (k < 6 && !f.on && k < n && S.gap <= 0 && !f.lag) { if (start(S, f, k % 2 ? [TM, TL] : [TL, TL], s)) { f.way = null; f.v.set(.2, -.3, -.15); S.gap = .5; } } if (!f.on) continue;
    let sp = f.cr;
    if (f.way) { const w = f.way[f.k]; if (f.still > 0) { f.still -= dt; go(f, w, .05, dt, 4); f.v.y += .02 * sin(S.T * 2.2) * dt * 4; (f.look = f.lk).copy(EYE).sub(f.p); const a = .5 + .25 * sin(S.T * .8), c = cos(a), q = sin(a), x = f.look.x; f.look.x = x * c + f.look.z * q; f.look.z = f.look.z * c - x * q; f.look.y *= .75; if (f.still <= 0 || L.fight) { f.still = 0; f.look = null; f.way = ROUTE.out; f.k = 1; } } else { f.t += dt; if (go(f, w, sp * (k === STARE ? min(1, .25 + f.p.distanceTo(w) * 3) : 1), dt, k === MUSKIE ? 1.5 : 2.2) < (k === MUSKIE ? .2 : .13) || f.t > 6) { f.t = 0; if (k === STARE && w === GAZE) f.still = 4.2; else if (f.k < f.way.length - 1) f.k++; else f.gone = 1; } if (f.gone && out(S, f.p, f.size * .7, s)) f.on = f.gone = 0; } }
    else if (k < n) { const w = ring(S, k, fi); go(f, w, sp * cl(.45 + 3.6 * f.p.distanceTo(w), .5, 1.7), dt, 3.2); }
    else { go(f, f.p.x < -.35 ? TL : TR, sp * 1.25, dt, 1.8); f.v.y += dt * .25; if (out(S, f.p, f.size * .7, s)) f.on = 0; }
    for (let j = 0; j < F.length; j++) if (j !== k && F[j].on) { d.copy(f.p).sub(F[j].p); const long = j === MUSKIE; if (long) d.addScaledVector(F[j].h, -cl(d.dot(F[j].h), -.34, .34)); const r = long ? .17 + f.size * .42 : (f.size + (k === MUSKIE ? 0 : F[j].size)) * .36, q = d.length(); if (q < r && q > .001) f.v.addScaledVector(d, dt * (long ? 5 : k > 5 ? .25 : 2.4) * (r - q) / r / q); }   // elbow room
    d.copy(f.p).sub(EYE); { const a = d.dot(TIP), x = d.dot(R_) - a * TIP.dot(R_), y = d.dot(U_) - a * TIP.dot(U_), r = .06 + f.size * .24, w = f.size * .5 + .08; if (abs(x) < w && y < r) f.v.y += dt * 15 * (r - y) * (1 - abs(x) / w); }
    d.copy(f.p).sub(EYE); { const q = d.length(); if (q < .52 + f.size * .3) f.v.addScaledVector(d, dt * 1.6 / q); } if (f.p.x < -1.02 && f.v.x < 0) f.v.x *= 1 - min(1, dt * 6); if (f.p.y < .62) f.v.y += dt * .8; if (f.p.y < 1.36 && f.p.z < -.6 && f.v.z < 0) f.v.z = f.v.z * (1 - min(1, dt * 14)) + (f.p.z < -.68 ? dt * 3 : 0); finish(f, dt); }
}
const HOLES = [[-.86, .34, -.72], [.02, .72, -.68], [-.98, .3, -.28]];   // where the bubbles come from
export function tick(dt) {
  if (!W) return; const {live, split} = W, L0 = split.on ? live.duo?.[0] : live.on && live.i === 0 ? live : null, L1 = split.on ? live.duo?.[1] : live.on && live.i === 1 ? live : null;
  if (!ready) { const soon = [L0, L1].some(L => L && (L.hal || 0) + (L.due || 0) > .1); wait += dt; if (!soon && (small || W.gfx.g.level === 0 || wait < 4)) return; if ((step2 = (step2 + 1) % (soon ? 4 : 14)) === 0) build(); return; }
  [L0, L1].forEach((L, i) => { if (L?.hal != null) { gone[i] = 0; tick1(i, L, dt); } else if (gone[i] < 1 && (gone[i] += dt) >= 1) st[i] = mk(); });   // he got up: next time he sits down it starts from nothing, so nobody inherits last night's fish
}
let step2 = 0; const gone = [1, 1];
// world.js calls this right before drawing someone's view (i = whose), and with -1 for everything else
export function show(i, cam) {
  if (!G) return; const S = st[i]; if (!S) { G.visible = false; return; } S.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); S.seen = true; const s = i ? -1 : 1, on = S.f.some(f => f.on), b = W.gfx.g.level ? sm(.55, .8, S.h) * (1 - .6 * (S.fi || 0)) : 0; G.visible = on || b > .01; if (!G.visible) return;
  S.f.forEach((f, k) => pose(fish[k], f, s)); bub.visible = b > .01; if (!bub.visible) return; for (let k = 0; k < NB; k++) { const [x, y, z] = HOLES[k % 3], c = (S.T * (.11 + .013 * (k % 5)) + k * .381) % 1, r = (.009 + .0045 * (k * 7 % 5)) * b * sm(0, .12, c) * (1 + .5 * c), w = .05 * sin(S.T * 2.1 + k * 2.3) * c; M.makeScale(r * (1 + .1 * sin(S.T * 7 + k)), r, r).setPosition((x + w + .06 * sin(k * 5)) * s, y + c * 1.15, z + .05 * cos(k * 3 + S.T * 1.7)); bub.setMatrixAt(k, M); } bub.instanceMatrix.needsUpdate = true;
}
// ---- the same fish in somebody else's scene, swimming along in front of a runner who heads down -z (the puke run). They come past him from behind, high along the walls, and stay up out of the way.
// const air = fishAhead(scene, {hal}); air.wall(z) every frame if something solid is coming (they turn and leave before it); air.stop() when done.
const RUN = [[-.35, 1.94, -.9, .9], [.3, 2.14, -1.3, .9], [-.1, 2.28, -1.8, .75], [.25, 1.92, -2.2, 1], [-.2, 2.1, -2.8, 1], [.1, 2.26, -1, .7], [0, 2.18, -2.5, .7], [.95, 2, -1.1, .25], [-1, 1.92, -.6, .2]];   // middle, height, how far ahead, how far they weave
let pool = null;
export function fishAhead(scene, {hal = 1, ticks = W.ticks} = {}) {
  while (!ready) build(); if (!pool) { const g = new THREE.Group(); g.name = 'airfish_run'; const m = CAST.map(([k, s]) => { const q = swimmer(k, s * (s > .7 ? 2.3 : 2.7)); g.add(q); return q; }); W.warp?.(g); pool = {g, m, f: CAST.map(([k, s]) => swim(k, s * 2.6, 2.2))}; } scene.add(pool.g); warm(pool.g, scene);
  const {g, m, f} = pool, n = hal < .15 ? 0 : hal < .43 ? 2 : hal < .7 ? 6 : 9, to = V(); let t = 0, wall = -99; g.visible = n > 0; f.forEach((q, k) => { q.on = 0; q.t = .3 + (k < 6 ? k * .28 : k === MUSKIE ? 3.2 : 1.4 + (k - 6) * .5); q.back = 0; m[k].visible = false; });
  const run = dt => { t += dt; for (let k = 0; k < n; k++) { const q = f[k], [x, y, z, w8] = RUN[k], sd = x < 0 ? -1 : 1; if (!q.on) { if (q.back || t < q.t || wall > -15) continue; q.on = 1; q.p.set(sd * 1.42, 2.05, 4.6); q.v.set(0, 0, -3); q.h.set(0, 0, -1); q.roll = q.bend = 0; }
    if (wall > z - 4.5) q.back = 1; if (q.back) to.set(sd * 1.42, 2.02, 7); else if (q.p.z > .8) to.set(sd * 1.42, 2.05, -1); else to.set(cl(x + w8 * sin(t * (.85 + k % 3 * .12) + k * 2.1), -1.25, 1.25), y + .06 * sin(t * 1.3 + k), z + .3 * sin(t * .45 + k * 1.7)); d.copy(to).sub(q.p); const L = d.length(); d.multiplyScalar(cl(L * 1.4, 0, q.back ? 5 : 3.4) / (L || 1)); if (q.p.z > .8 || q.back) d.x *= 3; q.v.lerp(d, 1 - Math.exp(-dt * 2.4)); q.look = q.lk.set(q.v.x, q.v.y * .5, q.back ? 1.2 : q.p.z > .8 ? -1.2 : -.4);
    if (k === STARE && !q.back && q.p.z < .4) { const w = sin(t * .55); if (w > .35) q.look.set(-q.p.x * .4 + .5, -.1, 1); }   // the bass looks back to see how it's going
    finish(q, dt); if (q.p.y < 1.84) q.p.y = 1.84; q.ph += dt * 7; q.amp = .12; if (q.back && q.p.z > 4.6) q.on = 0; pose(m[k], q); } };
  ticks.add(run); const stop = () => { ticks.delete(run); g.removeFromParent(); g.visible = false; }; return {stop, wall: z => { wall = z; }, group: g};
}
