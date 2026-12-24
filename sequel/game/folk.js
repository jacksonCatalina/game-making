// The neighbors, the dogs and the junk: painted pictures puffed up into solid 3D. They bend, bounce and talk.
import * as THREE from 'three'; import {speech} from './people.js'; import {PROPS, propActor, propStill} from './props3d.js';
const base = new URL('./folk/', import.meta.url).href, TL = new THREE.TextureLoader();
export const SHEET = await fetch(base + 'puff.json').then(r => r.json()).catch(() => ({}));
// everybody in this list has a real model in people/ now, so the flat version is never used
export const REAL = new Set(['duane', 'lorna', 'gary', 'skeeter', 'clerk', 'knutA', 'knutB', 'rhA', 'rhB', 'rhC', 'rick', 'leech', 'mc']);
export const isFolk = n => n.split('_')[0] in PROPS || n.split('_')[0] in SHEET && !REAL.has(n.split('_')[0]);
export const NAMES = {duane: 'Duane', randy: 'Randy', randyo: 'Randy', knutA: 'Arne Knutson', knutB: 'Barne Knutson', lorna: 'Big Lorna', gary: 'Gadget Gary', skeeter: 'Uncle Skeeter', rhA: 'Curly', rhB: 'Moose', rhC: 'Goalie', rick: 'Pastor Rick', leech: 'The Leech Lady', clerk: 'Stump Lake Steve', mc: 'Chip Dazzle', charlie: 'Charlie', peanut: 'Peanut', peanutB: 'Peanut', beanS: 'Bean', wayne: 'Mayor Wayne', mary: 'Grandma Mary', alex: 'Alex Peterson', warden: 'The Warden', raccoon: 'The Raccoon', bibs: 'Grandpa', coat: 'Grandpa'};
// name -> how many faces we painted: 0 happy, 1 mad, 2 shocked or scheming, 3 other
export const FACES = {duane: 4, knut: 4, lorna: 4, gary: 4, skeeter: 2, raccoon: 2, rhA: 1, rhB: 1, rhC: 1, rick: 2, leech: 2, clerk: 2, mc: 2, charlie: 2, bean: 2, peanut: 4};
export const face = (who, k = 0) => { const id = who.startsWith('knut') ? 'knut' : who === 'beanS' ? 'bean' : who === 'peanutB' ? 'peanut' : who; return FACES[id] ? `${base}face_${id}${k % FACES[id]}.webp` : null; };
const geos = {}, texs = {};
const load = id => texs[id] ??= new Promise((ok, no) => TL.load(base + id + '.webp', t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; ok(t); }, undefined, no));
function geo(id) {
  if (geos[id]) return geos[id]; const s = SHEET[id], {w, h, z} = s, H = s.t, W = H * s.a, P = [], U = [], I = [], at = (i, j) => z[j * (w + 1) + i] / 1000 * H;
  for (const side of [1, -1]) { const o = P.length / 3; for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) { P.push((i / w - .5) * W, (1 - j / h) * H, side * at(i, j)); U.push(s.b ? i / w * .5 + (side < 0 ? .5 : 0) : i / w, 1 - j / h); }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = o + j * (w + 1) + i, b = a + 1, c = a + w + 1, d = c + 1; if (!z[a - o] && !z[b - o] && !z[c - o] && !z[d - o]) { const near = (x, y) => z[Math.min(h, Math.max(0, y)) * (w + 1) + Math.min(w, Math.max(0, x))]; if (!near(i - 1, j) && !near(i + 2, j) && !near(i, j - 1) && !near(i, j + 2)) continue; } side > 0 ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return geos[id] = g;
}
function mat(map, u) {
  const m = new THREE.MeshStandardMaterial({map, roughness: .9, alphaTest: .5, envMapIntensity: .8, side: THREE.FrontSide}), dm = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking, map, alphaTest: .5});
  const bend = s => { Object.assign(s.uniforms, u); s.vertexShader = 'uniform vec4 uB;uniform float uH;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    { float k = clamp(transformed.y / uH, 0., 1.), q = k * k; transformed.x += uB.x * q * uH; transformed.z += uB.y * q * uH; float a = uB.z * smoothstep(.2, 1., k), c = cos(a), s2 = sin(a); transformed.xz = mat2(c, -s2, s2, c) * transformed.xz; float st = uB.w * smoothstep(.45, 0., k); transformed.z += st * sign(transformed.x) * uH * .16; transformed.y += abs(st) * step(0., st * sign(transformed.x)) * uH * .04; }`); };
  m.onBeforeCompile = s => { bend(s); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float rf=pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.);outgoingLight+=diffuseColor.rgb*(.13+rf*.35*vec3(1.,.85,.69));\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'puff'; dm.onBeforeCompile = bend; dm.customProgramCacheKey = () => 'puffd'; return [m, dm];
}
export async function puff(id) { if (id in PROPS) return propStill(id); const map = await load(id), g = geo(id), u = {uB: {value: new THREE.Vector4()}, uH: {value: SHEET[id].t}}, [m, dm] = mat(map, u), o = new THREE.Mesh(g, m); o.customDepthMaterial = dm; o.castShadow = true; o.receiveShadow = false; o.userData.u = u; return o; }
const S = Math.sin;
// looks enough like one of the people for the rest of the game not to notice
export async function folkActor(n) {
  if (n.split('_')[0] in PROPS) return propActor(n);
  const id = n.split('_')[0], body = await puff(id), root = new THREE.Group(), H = SHEET[id].t, u = body.userData.u, ph = Math.random() * 9, B = u.uB.value; root.add(body); root.name = n; const dog = /charlie|peanut|bean/.test(id) && id !== 'peanutB', small = H < 1, sp = speech(); let stp = 0;
  const P = {puff: true, pose: null, mood: 'idle', talk: 0, over: null, faceLock: null, tall: H, B: {}, snap() {}, hand: () => null, grip: null, o: root, mouthWorld: () => root.localToWorld(new THREE.Vector3(0, H * .84, H * .12)), tick(dt, T) {
    const t = T + ph, m = P.mood; let x = .012 * S(t * 1.1), z = .01 * S(t * 1.7), tw = .1 * S(t * .5), st = 0, y = 0, sq = .006 * S(t * 2.1), roll = 0, pitch = 0;
    sp.step(dt, P.talk > 0, P.voice); if (P.talk > 0) { P.talk -= dt; sq += .02 * sp.open; z += .03 * sp.beat; x += .012 * S(t * 2.2); tw += .08 * S(t * 1.4); }
    if (m === 'run' || m === 'walk' || m === 'jog') { const v = m === 'walk' ? 7 : 13; st = 1.1 * S(t * v); y = (dog ? .16 : .05) * H * Math.abs(S(t * v)); roll = dog ? 0 : .07 * S(t * v); pitch = dog ? .12 * S(t * v) : .1; }
    else if (m === 'yell' || m === 'rant') { z += .05 + .025 * S(t * 6); sq += .015 * S(t * 8); x += .03 * S(t * 4); }
    else if (m === 'cheer' || m === 'dance' || m === 'laugh') { y = .09 * Math.abs(S(t * 7)) * (small ? .5 : 1); sq += .03 * S(t * 14); x += .06 * S(t * 7); tw += .25 * S(t * 3.5); }
    else if (m === 'sad' || m === 'cry') { z += .09; sq -= .03; } else if (m === 'fear' || m === 'shake') x += .012 * S(t * 47); else if (m === 'punch' || m === 'fight') { z += .06 * Math.max(0, S(t * 9)); tw += .35 * S(t * 9); y = .02 * Math.abs(S(t * 6)); } else if (m === 'out') roll = 1.45; else if (m === 'stagger') { x += .13 * S(t * 1.9); roll = .12 * S(t * 1.6); st = .6 * S(t * 5); }
    const k = 1 - Math.exp(-dt * 12); B.x += (x - B.x) * k; B.y += (z - B.y) * k; B.z += (tw - B.z) * k; B.w += (st - B.w) * (1 - Math.exp(-dt * 30)); body.position.y += (y - body.position.y) * Math.min(1, k * 2.5); body.rotation.z += (roll - body.rotation.z) * k; body.rotation.x += (pitch - body.rotation.x) * k; stp += (sq - stp) * Math.min(1, k * 3); body.scale.set((P.flip ? -1 : 1) * (1 - stp * .6), 1 + stp, 1 - stp * .4);
  }};
  return {n, id, o: root, P, H, home: null, nod: 0, lean: 0, sway: 0, turn: 0, squash: 0, mood: 'idle', ph, base: new THREE.Vector3(), talk: 0, drunk: 0, hid: false, hide() {}};
}
