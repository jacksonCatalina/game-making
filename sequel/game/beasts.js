// The four-legged cast: real models with bones. Paws are placed first, then the legs are solved to reach them.
import * as THREE from 'three';
const base = new URL('./people/', import.meta.url).href, TL = new THREE.TextureLoader(), sin = Math.sin, cos = Math.cos, abs = Math.abs, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// name -> model file, height in metres, how it sits at rest
export const BEASTS = {charlie: ['charlie', .72], beanS: ['beanS', .6], peanut: ['peanut', .5], peanutB: ['peanut', .5, 1], raccoon: ['raccoon', .55]};
export const isBeast = n => n.split('_')[0] in BEASTS;
const cache = {}, ang = (y, z) => Math.atan2(z, y);
async function load(f) {
  const [b, map] = await Promise.all([fetch(base + f + '.bst').then(r => r.arrayBuffer()), new Promise((ok, no) => TL.load(base + f + '.jpg', ok, undefined, no))]);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); let p = 4 + n; const take = (T, c) => { const a = new T(b.slice(p, p + c * T.BYTES_PER_ELEMENT)); p += c * T.BYTES_PER_ELEMENT; return a; };
  const pos = Float32Array.from(take(Int16Array, h.nv * 3), v => v / 16000), uv = Float32Array.from(take(Uint16Array, h.nv * 2), v => v / 65535), nor = Float32Array.from(take(Int8Array, h.nv * 3), v => v / 127), si = take(Uint8Array, h.nv * 4), sw = take(Uint8Array, h.nv * 4), idx = take(Uint16Array, h.ni);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  const m = new THREE.MeshStandardMaterial({map, roughness: .92, envMapIntensity: .8}); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float rf=pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.);outgoingLight+=diffuseColor.rgb*(.10+rf*.35*vec3(1.,.85,.69));\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'beast';
  return {h, g, m};
}
const LEG = ['fL', 'fR', 'bL', 'bR'];
export async function beastActor(n) {
  const id = n.split('_')[0], [file, tall, sits] = BEASTS[id], {h, g, m} = await (cache[file] ??= load(file)), J = h.J, B = {}, bones = h.bones.map(k => { const b = new THREE.Bone(); b.name = k; return B[k] = b; });
  h.bones.forEach((k, i) => { const p = h.par[i]; B[k].position.fromArray(J[k]); if (p >= 0) { B[k].position.sub(V(...J[h.bones[p]])); bones[p].add(B[k]); } });
  const root = new THREE.Group(), inner = new THREE.Group(), mesh = new THREE.SkinnedMesh(g, m); root.name = n; root.add(inner); inner.scale.setScalar(tall); mesh.add(bones[0]); inner.add(mesh); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones)); mesh.castShadow = true; mesh.receiveShadow = false; mesh.frustumCulled = false;
  const L = {}; for (const k of LEG) { const a = J[k + '1'], b = J[k + '2'], c = J[k + '3'], v = [b[1] - a[1], b[2] - a[2]], w = [c[1] - b[1], c[2] - b[2]]; L[k] = {a, b, c, l1: Math.hypot(...v), l2: Math.hypot(...w), r1: ang(...v), r2: ang(...w), s: Math.sign(v[0] * w[1] - v[1] * w[0]) || 1, f: k[0] === 'f'}; }
  const bj = J.body, cj = J.chest, hF = L.fL.a[1], hB = L.bL.a[1], len = L.fL.a[2] - L.bL.a[2], ph = Math.random() * 9;
  // everything the pose needs, eased toward so moods blend
  const C = {y: 0, z: 0, p: 0, c: 0, nx: 0, ny: 0, nz: 0, tx: 0, ty: 0, roll: 0, sit: sits ? 1 : 0, up: 0};
  const rot = (y, z, a) => [y * cos(a) - z * sin(a), y * sin(a) + z * cos(a)], paw = {}; for (const k of LEG) paw[k] = [0, 0, 0];
  const P = {puff: true, beast: true, pose: null, mood: 'idle', talk: 0, over: null, faceLock: null, tall: 1, B, J: {top: V(0, 1, 0)}, snap() { P.q = 1; }, hand: () => null, grip: null, o: root, mouthWorld: () => mesh.localToWorld(V(...J.nose).sub(V(...J.head)).applyMatrix4(B.head.matrixWorld.clone().premultiply(mesh.matrixWorld.clone().invert()))), tick(dt, T) {
    const t = T + ph, md = P.mood, D = {y: .003 * sin(t * 2.2), z: 0, p: 0, c: 0, nx: .03 * sin(t * 1.3), ny: .22 * sin(t * .43) * sin(t * .19), nz: .06 * sin(t * .31), tx: 0, ty: .22 * sin(t * 5), roll: 0, sit: sits ? 1 : 0, up: 0}, go = {walk: 7, jog: 11, run: 15, fight: 12, punch: 12}[md] || 0; let fast = 14;
    const G = LEG.map(() => [0, 0]);
    if (md === 'walk' || md === 'stagger') { D.sit = 0; const v = md === 'walk' ? 7 : 5; LEG.forEach((k, i) => { const q = t * v + [0, Math.PI, Math.PI * 1.5, Math.PI / 2][i]; G[i] = [Math.max(0, sin(q)) * .09, -cos(q) * .11]; }); D.y += .012 * sin(t * v * 2); D.nx += .05 * sin(t * v); if (md === 'stagger') { D.roll = .16 * sin(t * 1.9); D.ny = .4 * sin(t * 1.3); } }
    else if (md === 'run' || md === 'jog') { D.sit = 0; const v = md === 'run' ? 15 : 11, q0 = t * v; LEG.forEach((k, i) => { const q = q0 + [0, .55, Math.PI * .95, Math.PI * .95 + .5][i]; G[i] = [Math.max(0, sin(q)) * .16, -cos(q) * .2]; }); D.y += .05 + .055 * sin(q0 * 1 + 1.2); D.p = .12 * sin(q0 + .4); D.c = .16 * sin(q0 + 1.6); D.nx = -.1 - .8 * D.p; D.tx = .5; D.ty = .1 * sin(t * 9); D.ny = 0; fast = 30; }
    else if (md === 'cheer' || md === 'dance' || md === 'laugh') { const q = t * 8.5, j = Math.max(0, sin(q)); D.sit = md === 'laugh' && sits ? 1 : 0; D.y += .11 * j; D.p = -.1 * j; D.nx = -.22 + .12 * sin(q); D.ny = .2 * sin(t * 4); D.ty = .75 * sin(t * 19); D.tx = .5; D.up = j; if (md === 'dance') D.roll = .1 * sin(t * 5); fast = 24; }
    else if (md === 'yell' || md === 'rant') { const b = Math.max(0, sin(t * 11)) ** 3; D.nx = -.28 + .3 * b; D.p = -.05 * b; D.y += .015 * b; D.z = .02 * b; D.ty = .1 * sin(t * 17); D.tx = .45; D.ny = 0; fast = 30; }
    else if (md === 'sad' || md === 'cry') { D.nx = .5; D.ny = .1 * sin(t * .6); D.tx = -.5; D.ty = .04 * sin(t * 2); } else if (md === 'fear' || md === 'shake') { D.y -= .07; D.nx = .22; D.tx = -.7; D.z = .006 * sin(t * 47); D.roll = .012 * sin(t * 51); fast = 60; }
    else if (md === 'punch' || md === 'fight') { const b = Math.max(0, sin(t * 9)); D.sit = 0; D.p = -.18 * b; D.nx = -.2 * b; D.y += .03 * b; G[0] = [.2 * b, .1 * b]; D.ty = .3 * sin(t * 12); fast = 26; }
    else if (md === 'out') { D.sit = 0; D.roll = 1.5; D.nx = .15; D.ny = 0; D.ty = 0; D.tx = -.2; }
    if (P.talk > 0) { P.talk -= dt; D.nx += -.1 + .1 * sin(t * 13) * abs(sin(t * 4)); D.nz += .12 * sin(t * 2.7); D.ty *= 1.5; }
    const e = P.q ? 1 : 1 - Math.exp(-dt * fast), slow = P.q ? 1 : 1 - Math.exp(-dt * 9); P.q = 0; for (const k in C) C[k] += (D[k] - C[k]) * (k === 'sit' || k === 'roll' ? slow : e); LEG.forEach((k, i) => { paw[k][0] += (G[i][0] - paw[k][0]) * e; paw[k][1] += (G[i][1] - paw[k][1]) * e; });
    if (P.over) P.over(C, t);
    // body: when it sits the rump goes down and the chest stays up
    const s = C.sit, rump = hB * .5 * s, up = -Math.asin(Math.min(.95, (hF * (1 + .04 * s) - hB + rump) / len)) * s + Math.asin(0) + C.p, zs = -.02 * s, by = C.y - rump, off = rot(0, 0, 0);
    // turn round the back hips, not the body joint
    const hb = [hB - bj[1], L.bL.a[2] - bj[2]], hr = rot(hb[0], hb[1], up), oy = by + hb[0] - hr[0], oz = zs + C.z + hb[1] - hr[1]; B.body.position.set(bj[0], bj[1] + oy, bj[2] + oz); B.body.rotation.x = up; B.chest.rotation.x = C.c;
    const w1 = up, w2 = up + C.c, bp = [bj[1] + oy, bj[2] + oz], d = rot(cj[1] - bj[1], cj[2] - bj[2], w1), cp = [bp[0] + d[0], bp[1] + d[1]];
    for (const k of LEG) { const l = L[k], par = l.f ? w2 : w1, o = l.f ? rot(l.a[1] - cj[1], l.a[2] - cj[2], w2) : rot(l.a[1] - bj[1], l.a[2] - bj[2], w1), h0 = l.f ? cp : bp, hy = h0[0] + o[0], hz = h0[1] + o[1];
      let ty = l.c[1] + paw[k][0] + (C.up > .02 ? C.up * .1 : 0), tz = l.c[2] + paw[k][1] + C.z; if (l.f) tz += (hz - l.a[2]) * .9 * s; else { tz += len * .30 * s; ty += .0 * s; } if (C.roll > .8) { ty += .02; tz += (l.f ? .08 : -.08); }
      let vy = ty - hy, vz = tz - hz, D2 = Math.hypot(vy, vz), mx = (l.l1 + l.l2) * .9985, mn = abs(l.l1 - l.l2) + .01, q = Math.min(mx, Math.max(mn, D2)), al = Math.acos(Math.min(1, Math.max(-1, (l.l1 * l.l1 + q * q - l.l2 * l.l2) / (2 * l.l1 * q)))), ba = ang(vy, vz), a1 = ba - l.s * al, ky = l.l1 * cos(a1), kz = l.l1 * sin(a1), ey = q * cos(ba), ez = q * sin(ba), a2 = ang(ey - ky, ez - kz), t1 = a1 - l.r1, t2 = a2 - l.r2;
      B[k + '1'].rotation.x = t1 - par; B[k + '2'].rotation.x = t2 - t1; B[k + '3'].rotation.x = -t2 + Math.min(.9, paw[k][0] * 4.5) * (l.f ? 1 : 1); }
    B.neck.rotation.set(C.nx * .55 - w2 * .5, C.ny * .5, C.nz * .4); B.head.rotation.set(C.nx * .45 - w2 * .45, C.ny * .5, C.nz * .6); if (B.tail1) { B.tail1.rotation.set(C.tx * .8 - w1 * .4, C.ty * .5, 0); B.tail2.rotation.set(C.tx * .4, C.ty * .7, 0); B.tail3?.rotation.set(C.tx * .3, C.ty * .7, 0); }
    inner.rotation.z = C.roll; inner.position.y = abs(sin(Math.min(1.57, abs(C.roll)))) * h.half * tall * (abs(C.roll) > .4 ? 1 : 0); inner.scale.x = P.flip ? -tall : tall;
  }};
  P.snap(); P.tick(.016, 0); return {n, id, o: root, P, H: tall, home: null, nod: 0, lean: 0, sway: 0, turn: 0, squash: 0, mood: 'idle', ph, base: V(), talk: 0, drunk: 0, hid: false, hide() {}};
}
