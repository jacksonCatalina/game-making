// The 3D side: places, people, cameras. Everything is in metres.
import {isBeast, beastActor} from './beasts.js';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {makeTruck, WHEELS} from './truck3d.js';
import {makeCooler} from './lib/sled.js'; import {makeLazy, park} from './sleds3d.js'; import * as old3d from './old3d.js'; import * as home from './home3d.js';
import {makeFish} from './fishmodels.js'; import * as gfx from './gfx.js'; import {buildShore, iceTexture} from './shore.js';
import {tvCanvas, tv} from './tv.js'; import {person} from './people.js'; import {isFolk, folkActor} from './folk.js';
export {THREE, makeFish};
window.createImageBitmap = undefined;               // textures load as plain images, which pages in a sandbox allow
const V = (x, y, z) => new THREE.Vector3(x, y, z), $ = id => document.getElementById(id);
export const small = Math.min(innerWidth, innerHeight) < 560 || /Android|iPhone|iPad/i.test(navigator.userAgent);
export const R = new THREE.WebGLRenderer({canvas: $('view'), antialias: !small || devicePixelRatio < 2, powerPreference: 'high-performance'});
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.25;
gfx.init(R); export let ratio = Math.min(devicePixelRatio || 1, gfx.maxRatio(small)); export const setGfx = (n, faces) => { gfx.setLevel(n, faces); slow = 0; ratio = Math.min(devicePixelRatio || 1, gfx.maxRatio(small)); gfx.apply(S); size(); redress(); }; export {gfx};
export const cam = new THREE.PerspectiveCamera(60, 1, .05, 400);
const env = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(R), .04).texture;
export const S = {}; for (const k of ['shack', 'out', 'home', 'run', 'porch', 'store', 'ice']) { S[k] = new THREE.Scene(); S[k].name = k; }
export let stage = 'shack'; export const setStage = k => { stage = k; };
export const G = {};                                // named things other files need

// ---- models ----
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder); const cache = {};
const bytes = b => Uint8Array.from(atob(b), c => c.charCodeAt(0)).buffer;
// ---- the painted people. A name in the scenes is a person standing one way: who, how. ----
const WHO = {sit: [0, 'sitrod'], stand: [0, 'stand'], cheer: [0, 'cheer'], hold: [0, 'hold'], gun: [0, 'gulp'], fall: [0, 'drink'], aug: [0, 'crank'], ex: [0, 'stand']};
export const TALL = {jackson: 1.8, sam: 1.79, nikki: 1.67, kieran: 1.66, grandpa: 1.77, bibs: 1.77, coat: 1.77, grandma: 1.66, mary: 1.6, wayne: 1.74, randy: 1.8, randyo: 1.8, warden: 1.84, alex: 1.86, indy: 1.06, ivy: .94, duane: 1.86, lorna: 2.06, skeeter: 1.76, clerk: 1.78, gary: 1.92, knutA: 1.58, knutB: 1.58, rhA: 1.85, rhB: 1.95, rhC: 1.74, rick: 1.84, leech: 1.58, mc: 1.84};
const SAME = {homeJ: ['jackson', 'stand'], homeS: ['sam', 'stand'], randy: ['randyo', 'stand']};
export let crew = ['jackson', 'sam']; let castN = 'jackson,sam'; const CASTS = {};
export const whoIs = n => { const m = /^(sit|stand|cheer|hold|gun|fall|aug|ex)([12])$/.exec(n); if (m) return [crew[m[2] - 1], WHO[m[1]][1]]; if (SAME[n]) return SAME[n]; const mad = n.endsWith('_mad'), id = n.replace(/_mad$|_\d$/, ''); return [id, mad ? 'hips' : 'stand']; };
const grab = async n => { const m = await import(`./models/${n}.js`), g = await new Promise((ok, no) => loader.parse(bytes(m.default), '', ok, no)); return g.scene; };
export const model = n => cache[n] ??= DOGS[n] ? grab(DOGS[n]).then(o => rig(n, o)) : folk(n);
// what Tom's drinks do to a body, until the next round: s = size, h = head size
export const morph = {}; const shape = a => { const m = stage === 'shack' ? null : morph[crew.indexOf(a.id)], w = m || a.mz; if (!w || !a.P) return; a.o.scale.setScalar(m?.s || 1); if (!a.hid) a.P.B.head?.scale.setScalar(m?.h || 1); a.mz = !!m; };
const DOGS = {bean: 'bean'}, HAIR = {nikki: 1, kieran: 1, grandpa: 1, bibs: 1, coat: 1};   // long hair hangs off the shoulders, so it can't just shrink with the head
async function folk(n) {
  if (isBeast(n)) { const a = actors[n] = await beastActor(n); a.o.userData.actor = a; return a.o; }
  if (isFolk(n)) { const a = actors[n] = await folkActor(n); a.o.userData.actor = a; return a.o; }
  const [id, pose] = whoIs(n), P = await person(id, TALL[id] || 1.76), root = P.o; root.name = n; P.pose = pose; P.quick = 9; P.snap();
  const H = P.J.top.y * P.tall, a = actors[n] = {n, id, o: root, P, H, home: pose, nod: 0, lean: 0, sway: 0, turn: 0, squash: 0, mood: 'idle', ph: P.phase, base: V(0, 0, 0), talk: 0, drunk: 0, hid: false, hide: h => { a.hid = h; for (const k of ['neck', 'head']) P.B[k]?.scale.setScalar(k === 'head' && h && !HAIR[id] ? .001 : 1); }};
  root.userData.actor = a; return root;
}
export const redress = () => {}; const HEAD = [];
export const actors = {};
function rig(n, o0) { let o = o0;                                // lets a frozen model nod, lean and wobble, bent in the shader by height
  const root = new THREE.Group(); root.name = n; if (n === 'bean') o.scale.multiplyScalar(.1); root.add(o); root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root), H = box.max.y, sit = n.startsWith('sit'), kid = n === 'indy' || n === 'ivy';
  const u = {uInv: {value: new THREE.Matrix4()}, uMat: {value: new THREE.Matrix4()}, uB: {value: new THREE.Vector4()}, uY: {value: new THREE.Vector3(sit ? .5 : H * .5, H * (sit ? .77 : kid ? .7 : .845), H)}, uS: {value: 0}};
  const wire = () => o.traverse(m => { if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; for (const k of [].concat(m.material)) { if (k.userData.rig) continue; k.userData.rig = 1; k.envMapIntensity = .35;
    const cl = k.userData.cloth; k.customProgramCacheKey = () => cl ? 'rigcloth' : 'rig';
    k.onBeforeCompile = s => { Object.assign(s.uniforms, u);
      if (cl) { Object.assign(s.uniforms, {wT: {value: cl.t}, wK: {value: cl.k}, wA: {value: cl.a}}); s.fragmentShader = `uniform sampler2D wT;uniform float wK,wA;\n#ifdef USE_MAP\n#define wUv vMapUv\n#elif defined(USE_NORMALMAP)\n#define wUv vNormalMapUv\n#else\n#define wUv vBumpMapUv\n#endif\n` + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n float wH = texture2D(wT, wUv * wK).r; diffuseColor.rgb *= .88 + .24 * wH;').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec2 q = wUv * wK; vec2 d = vec2(texture2D(wT, q + dFdx(q)).r - wH, texture2D(wT, q + dFdy(q)).r - wH) * wA; vec3 sx = normalize(dFdx(-vViewPosition)), sy = normalize(dFdy(-vViewPosition)), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1) * faceDirection; normal = normalize(abs(dt) * normal - sign(dt) * (d.x * r1 + d.y * r2)); }`); } s.vertexShader = 'uniform mat4 uInv,uMat;uniform vec4 uB;uniform vec3 uY;uniform float uS;\n' + s.vertexShader.replace('#include <project_vertex>', `
      vec4 rp = uInv * modelMatrix * vec4(transformed, 1.); float hy = smoothstep(uY.x, uY.y, rp.y), ny = smoothstep(uY.y - .05, uY.y + .06, rp.y);
      { float a = uB.x * ny, c = cos(a), s2 = sin(a); vec3 p = rp.xyz - vec3(0., uY.y, .0); rp.xyz = vec3(p.x, p.y * c - p.z * s2, p.y * s2 + p.z * c) + vec3(0., uY.y, 0.); }
      { float a = uB.w * ny, c = cos(a), s2 = sin(a); vec3 p = rp.xyz - vec3(0., uY.y, .0); rp.xyz = vec3(p.x * c + p.z * s2, p.y, -p.x * s2 + p.z * c) + vec3(0., uY.y, 0.); }
      { float a = uB.y * hy, c = cos(a), s2 = sin(a); vec3 p = rp.xyz - vec3(0., uY.x, 0.); rp.xyz = vec3(p.x, p.y * c - p.z * s2, p.y * s2 + p.z * c) + vec3(0., uY.x, 0.); }
      { float a = uB.z * hy, c = cos(a), s2 = sin(a); vec3 p = rp.xyz - vec3(0., uY.x, 0.); rp.xyz = vec3(p.x * c - p.y * s2, p.x * s2 + p.y * c, p.z) + vec3(0., uY.x, 0.); }
      rp.y *= 1. + uS; rp.xz *= 1. - uS * .5;
      vec4 mvPosition = viewMatrix * uMat * rp; gl_Position = projectionMatrix * mvPosition;`); }; } });
  wire(); const heads = () => { const l = []; o.traverse(m => { if (HEAD.some(h => m.name.startsWith(h))) l.push(m); }); return l; }; let head = heads(), hid = false;
  const a = actors[n] = {n, o: root, body: o, file: o.userData.file, hi: o.userData.hi, swap: q => { o.removeFromParent(); o = a.body = q; a.hi = q.userData.hi; root.add(o); wire(); head = heads(); a.hide(hid); }, u, H, box, nod: 0, lean: 0, sway: 0, turn: 0, squash: 0, mood: 'idle', ph: Math.random() * 9, hop: 0, base: V(0, 0, 0), talk: 0, hide: h => { hid = h; head.forEach(m => m.visible = !h); }};
  root.userData.actor = a; return root;
}
// st: which place. o.pose changes how they stand, o.face pins a face
export async function put(n, st, x, z, ry = 0, y = 0, mood = 'idle', pose) { await model(n); const a = actors[n]; S[st].add(a.o); a.o.visible = true; a.base.set(x, y, z); a.o.position.set(x, y, z); a.o.rotation.set(0, ry, 0); a.ry = ry; a.mood = mood; a.spin = 0; a.tilt = 0; if (a.P) { a.P.pose = pose || a.home; a.P.mood = mood; a.P.over = null; a.P.faceLock = null; a.P.snap(); } if (seat.f) seat.f(a, st === 'ice' && pose === 'sit' && y >= .05 && y <= .2, y); return a; }
export const seat = {f: null};
export const pose = (n, p, o = {}) => { const a = actors[n]; if (a?.P) { a.P.pose = p || a.home; if (o.snap) a.P.snap(); if ('face' in o) a.P.faceLock = o.face; } return a; };
export const handOf = (n, s = 'R') => actors[n]?.P?.hand(s);
export const mouthAt = n => { const a = actors[n]; a.o.updateMatrixWorld(true); return a.P.mouthWorld(); };
// swap who plays the two leads. null = the guys. Same seats, same rods, different people.
export async function recast(ids) {
  ids ||= ['jackson', 'sam']; const to = ids.join(), names = Object.keys(WHO).flatMap(k => [k + 1, k + 2]); if (to === castN) return; const was = {}, old = CASTS[castN] ??= {};
  for (const n of names) { if (!cache[n]) continue; await cache[n]; const a = was[n] = actors[n]; old[n] = [cache[n], a]; delete cache[n]; delete actors[n]; if (!n.startsWith('sit')) a.o.removeFromParent(); }
  crew = ids; castN = to; for (const n in CASTS[to] || {}) [cache[n], actors[n]] = CASTS[to][n];
  for (const n of ['sit1', 'sit2']) { await model(n); const a = actors[n], b = was[n]; if (!b) continue; const p = b.o.parent, h = b.o.getObjectByName('grip'); a.base.copy(b.base); a.ry = b.ry; a.mood = 'idle'; a.o.visible = true; a.P.seatY = b.P.seatY; if (h) a.o.add(h); if (p) p.add(a.o); b.o.removeFromParent(); }
  reshadow();
}
export const clear = st => { for (const n in actors) if (!/^(sit)/.test(n) && n !== 'bean' && actors[n].o.parent === S[st]) actors[n].o.visible = false; };
function live2(a, t, dt, drunk) { // people with bones
  const P = a.P; P.mood = a.mood; if (a.talk > 0) { P.talk = Math.max(P.talk, .1); a.talk -= dt; } a.drunk = drunk;
  if (drunk > .05 && !P.over) P.over = (p, q) => { const d = a.drunk; p.side += d * .11 * Math.sin(q * 1.1); p.lean += d * .07 * Math.sin(q * .83); p.tilt += d * .16 * Math.sin(q * .71); p.nod += d * .1 * Math.abs(Math.sin(q * .5)); };
  a.o.position.copy(a.base); a.o.rotation.y = (a.ry || 0) + (a.spin || 0); a.o.rotation.x = a.tilt || 0; P.tick(dt, t);
}
function animate(a, t, dt, drunk = 0) {
  const s = Math.sin, p = t + a.ph; let nod = .03 * s(p * 1.3), lean = .012 * s(p * .9), sway = .012 * s(p * .7) + drunk * .1 * s(p * 1.1), turn = .1 * s(p * .37), hop = 0, sq = .004 * s(p * 1.6), spin = 0;
  if (a.mood === 'yell') { nod += -.12 + .1 * s(p * 19); lean += -.05; hop = .025 * Math.abs(s(p * 11)); }
  if (a.mood === 'rant') { nod += .09 * s(p * 12); turn += .3 * s(p * 5); lean += .09 + .04 * s(p * 7); sway += .05 * s(p * 6); }
  if (a.mood === 'cheer') { hop = .1 * Math.abs(s(p * 6)); sway += .07 * s(p * 6); sq = .03 * s(p * 12); }
  if (a.mood === 'no') { turn += .5 * s(p * 3.4); nod += .18; }
  if (a.mood === 'gulp') { nod = lean = sway = turn = hop = 0; sq = .004 * s(p * 22); }
  if (a.mood === 'cry') { nod += -.2 + .05 * s(p * 14); hop = .02 * Math.abs(s(p * 9)); spin = .1 * s(p * 9); }
  if (a.mood === 'laugh') { nod += -.18 + .08 * s(p * 21); lean += -.1 + .05 * s(p * 21); }
  if (a.mood === 'run') { hop = .11 * Math.abs(s(p * 9)); sway += .2 * s(p * 9); lean += .22; spin = .16 * s(p * 9); }
  if (a.mood === 'crank') { sway *= .25; turn *= .6; hop = 0; lean = (a.push || 0) + .004 * s(p * 3); nod -= (a.push || 0) * .5; }
  if (a.mood === 'sad') { nod += .4; lean += .12; }
  if (a.mood === 'drink') { nod += -.5; lean += -.12; }
  if (a.mood === 'sick') { nod += .35 + .05 * s(p * 5); lean += .3; sway += .08 * s(p * 3); }
  if (a.mood === 'out') { nod += .85; lean += .32 + .02 * s(p * 1.6); sway = .16; turn = .1; }
  if (a.mood === 'swing') { turn += .7 * s(p * 8); lean += .1; hop = .03 * Math.abs(s(p * 8)); }
  if (a.talk > 0) { a.talk -= dt; nod += .06 * s(p * 17); }
  const k = 1 - Math.exp(-dt * 14), B = a.u.uB.value; a.nod += (nod - a.nod) * k; a.lean += (lean - a.lean) * k; a.sway += (sway - a.sway) * k; a.turn += (turn - a.turn) * k; B.set(a.nod, a.lean, a.sway, a.turn); a.u.uS.value += (sq + a.squash - a.u.uS.value) * k;
  a.o.position.copy(a.base); a.o.position.y += hop; a.o.rotation.y = (a.ry || 0) + spin + (a.spin || 0); a.o.rotation.x = a.tilt || 0;
}
// ---- fewer, bigger meshes so phones keep up ----
function bake(g, skip = []) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), by = new Map(), gone = [];
  const no = o => { for (let p = o; p && p !== g; p = p.parent) if (skip.includes(p.name) || p.userData.actor) return true; return false; };
  g.traverse(o => { if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || !o.visible || no(o)) return; const q = o.geometry.clone(); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k); q.morphAttributes = {};
    if (!q.attributes.uv) q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2)); if (!q.index) q.setIndex([...Array(q.attributes.position.count).keys()]); const m4 = inv.clone().multiply(o.matrixWorld); q.applyMatrix4(m4);
    if (m4.determinant() < 0) { const I = q.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } }
    const key = o.material.uuid + (q.attributes.color ? 'c' : '') + o.castShadow + o.receiveShadow; (by.get(key) || by.set(key, []).get(key)).push({q, o}); gone.push(o); });
  const add = []; for (const L of by.values()) { let q; try { q = L.length > 1 ? mergeGeometries(L.map(l => l.q)) : L[0].q; } catch (e) { q = null; } if (!q) { L.forEach(l => gone.splice(gone.indexOf(l.o), 1)); continue; } const m = new THREE.Mesh(q, L[0].o.material); m.castShadow = L[0].o.castShadow; m.receiveShadow = L[0].o.receiveShadow; add.push(m); }
  gone.forEach(o => o.removeFromParent()); g.add(...add); return g;
}
const std = (c, r = .85, o = {}) => new THREE.MeshStandardMaterial({color: c, roughness: r, ...o});
const mesh = (g, G, m, p, r, s) => { const o = new THREE.Mesh(G, m); if (p) o.position.set(...p); if (r) o.rotation.set(...r); if (s) o.scale.set(...s); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
const boxG = (w, h, d) => new THREE.BoxGeometry(w, h, d);

// ---- inside the shack ----
export const tvTex = new THREE.CanvasTexture(tvCanvas); tvTex.colorSpace = THREE.SRGBColorSpace;
export async function buildShack() { home.install(); old3d.install();
  const [g1, g2, bean] = await Promise.all([model('sit1'), model('sit2'), model('bean')]), seat = g => { const q = new THREE.Group(); q.add(g, makeChair(THREE)); const h = new THREE.Object3D(); h.name = 'grip'; h.position.set(-.185, .695, .39); h.quaternion.set(-.010536, .194915, 0, .980764); h.add(makeRod(THREE)); g.add(h); return q; };
  const s = makeShack(THREE, {guy1: seat(g1), guy2: seat(g2), bean}); home.dress(s); S.shack.add(s); G.shack = s; S.shack.background = new THREE.Color('#05070c'); s.getObjectByName('snow').visible = false;
  const bp = bean.position.clone(), br = bean.rotation.y; actors.bean.base.copy(bp); actors.bean.ry = br; for (const n of ['sit1', 'sit2']) { const a = actors[n]; a.base.set(0, 0, 0); a.ry = 0; }
  const c = G.cooler = home.cooler(makeCooler(THREE, makeBeer)); c.position.set(-.83, .005, -.86); c.rotation.y = .12; c.getObjectByName('handle').rotation.x = 1.35; s.add(c);
  s.updateMatrixWorld(true); G.rods = [1, 2].map(i => s.getObjectByName('rod_' + i)); G.lines = [1, 2].map(i => s.getObjectByName('line_' + i)); G.rods.forEach(r => { r.userData.q = r.quaternion.clone(); r.userData.kind = 'reliable'; });
  G.lineM = [0, 1].map(i => { G.lines[i].visible = false; const m = mesh(s, new THREE.CylinderGeometry(.0011, .0011, 1, 5), std('#eaf6c8', .5, {emissive: '#b9d060', emissiveIntensity: .8})); m.castShadow = false; m.geometry.translate(0, .5, 0); m.removeFromParent(); return m; });
  G.holes = [V(-.43, 0, -.2), V(.43, 0, -.2)]; G.eyes = s.userData.eyes;
  s.traverse(o => { if (o.isPointLight && o.castShadow) { o.shadow.mapSize.set(small ? 512 : 1024, small ? 512 : 1024); o.shadow.autoUpdate = false; o.shadow.needsUpdate = true; } });
  const sc = s.getObjectByName('screen'); sc.material = new THREE.MeshBasicMaterial({map: tvTex, toneMapped: false}); G.tv = sc;
  G.shelter = home.outside(); G.style = home.STYLE; bake(s.getObjectByName('shell'));
  G.empties = new THREE.Group(); s.add(G.empties);
  // looking down the hole: ice walls, green-black water, and room for a fish to come up
  const ic = document.createElement('canvas'); ic.width = 64; ic.height = 128; { const x = ic.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#f2fbff'); g.addColorStop(.35, '#8fd0dc'); g.addColorStop(1, '#0a3540'); x.fillStyle = g; x.fillRect(0, 0, 64, 128); for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * .25})`; x.fillRect(Math.random() * 64, Math.random() * 80, 1 + Math.random() * 6, 1); } } const it = new THREE.CanvasTexture(ic); it.colorSpace = THREE.SRGBColorSpace;
  for (const h of G.holes) { const w = mesh(s, new THREE.CylinderGeometry(.124, .13, .62, 40, 1, true), new THREE.MeshStandardMaterial({map: it, roughness: .25, side: 1, emissive: '#5fb8c8', emissiveMap: it, emissiveIntensity: .35}), [h.x, -.305, h.z]); w.castShadow = false; const b = mesh(s, new THREE.CircleGeometry(.14, 30), new THREE.MeshBasicMaterial({color: '#03161c'}), [h.x, -.61, h.z], [-Math.PI / 2, 0, 0]); b.castShadow = false; }
  buildVexUnit(s);
  const water = G.water = [0, 1].map(i => { const w = mesh(s, new THREE.CircleGeometry(.122, 30), std('#1b6a78', .06, {metalness: .2, transparent: true, opacity: .32, emissive: '#1d7f8c', emissiveIntensity: .25}), [G.holes[i].x, -.09, G.holes[i].z], [-Math.PI / 2, 0, 0]); w.castShadow = false; return w; });
  const spl = G.splash = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(180), 3)), new THREE.PointsMaterial({color: '#cfeef5', size: .022, map: flake(), transparent: true, opacity: .9, depthWrite: false})); spl.frustumCulled = false; spl.visible = false; spl.userData = {v: Array.from({length: 60}, () => V(0, 0, 0)), t: 0}; s.add(spl);
  bake(s, ['shell', 'seat_1', 'seat_2', 'bean', 'screen', 'cooler', 'lights', 'line_1', 'line_2', 'vexunit']); G.lineM.forEach(m => s.add(m)); water.forEach(w => s.add(w)); s.add(spl);
  // one light rides with the camera to show off fish
  S.shack.add(cam); const L = G.heroLight = new THREE.PointLight('#fff1da', 0, 4, 2); L.position.set(.25, .3, .1); cam.add(L);
  G.hero = new THREE.Group(); cam.add(G.hero);
  for (let i = 0; i < 9; i++) mesh(G.empties, new THREE.SphereGeometry(.001), std('#000')).visible = false; G.empties.clear();
}
export function empty(kind) { const n = G.empties.children.length; if (n > 21) return; const b = makeBeer(THREE, kind); b.traverse(m => m.castShadow = false); bake(b); const a = n * 2.4; b.position.set(-.55 + (n % 7) * .17 + .05 * Math.sin(a), .035 + .068 * (n / 7 | 0), .98 - .03 * (n % 3)); b.rotation.set(Math.PI / 2, 0, a); G.empties.add(b); }
const ROD = {noodle: ['#7fd4e8', .55, 1.12, .9], reliable: ['#8c1f22', 1, 1, 1], meat: ['#2b2b30', 1.9, .96, 1.25]};
export function setRod(i, kind) { const r = G.rods[i]; if (r.userData.kind === kind) return; r.userData.kind = kind; const [c, thick, len, fat] = ROD[kind]; r.scale.set(thick < 1 ? .8 : fat * 1.05, thick < 1 ? .8 : fat * 1.05, len); r.traverse(m => { if (m.isMesh && (m.material.userData.blank || m.material.color.getHexString() === '8c1f22')) { m.material = m.material.clone(); m.material.userData.blank = 1; m.material.color.set(c); } }); }
export function splash(i, big = 0) { const s = G.splash, P = s.geometry.attributes.position, h = G.holes[i]; s.visible = true; s.userData.t = 1; for (let k = 0; k < 60; k++) { P.setXYZ(k, h.x, 0, h.z); s.userData.v[k].set((Math.random() - .5) * (.5 + big * .4), .7 + Math.random() * (1.1 + big), (Math.random() - .5) * (.5 + big * .4)); } }
// flat picture of a 3D fish, for the fish cam
const sprites = {}; tv.sprite = kind => { if (sprites[kind]) return sprites[kind]; const w = 320, h = 200, f = makeFish(kind), s = new THREE.Scene(), l = new THREE.DirectionalLight('#dff', 2.2), c = new THREE.OrthographicCamera(-.56, .56, .35, -.35, .1, 9), rt = new THREE.WebGLRenderTarget(w, h, {samples: 4}), px = new Uint8Array(w * h * 4), o = document.createElement('canvas'), old = R.getRenderTarget(), al = R.getClearAlpha(), cl = R.getClearColor(new THREE.Color()); l.position.set(.4, 2, 2); c.position.z = 3; s.add(f, l, new THREE.HemisphereLight('#cfe', '#244', 1.6)); R.setRenderTarget(rt); R.setClearColor('#000', 0); R.clear(); R.render(s, c); R.readRenderTargetPixels(rt, 0, 0, w, h, px); R.setRenderTarget(old); R.setClearColor(cl, al); rt.dispose(); o.width = w; o.height = h; const x = o.getContext('2d'), d = x.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = (j * w + i) * 4, b = ((h - 1 - j) * w + i) * 4; for (let k = 0; k < 3; k++) d.data[b + k] = 255 * Math.pow(px[a + k] / 255, 1 / 2.2); d.data[b + 3] = px[a + 3]; } x.putImageData(d, 0, 0); return sprites[kind] = o; };
let hero = null; export function showFish(kind, len = 10) { hideFish(); hero = makeFish(kind); const k = Math.min(1, .34 + len / 60) * (cam.aspect < 1 ? .33 : .5); hero.scale.setScalar(k); G.hero.position.set(0, cam.aspect < 1 ? .1 : .07, -.62); hero.userData.t = 0; G.hero.add(hero); G.heroLight.intensity = .75; }
export function hideFish() { if (hero) { G.hero.remove(hero); hero = null; } if (G.heroLight) G.heroLight.intensity = 0; }

// ---- cameras ----
const C = {p: V(0, 1, 2), t: V(0, 1, 0), p2: V(0, 1, 2), t2: V(0, 1, 0), fov: 60, fov2: 60, k: 0, drift: V(0, 0, 0), roll: 0}; export const camState = C; export let shake = 0; export const quake = a => { shake = Math.max(shake, a); };
export function shot(p, t, fov = 42, o = {}) { C.follow = null;
  if (o.fit) { const D = Math.hypot(p[0] - t[0], p[1] - t[1], p[2] - t[2]), W = f => 2 * D * Math.tan(f * Math.PI / 360) * cam.aspect; while (fov < (o.max || 60) && W(fov) < o.fit) fov++; const k = o.fit / W(fov); if (k > 1 && !o.max) p = p.map((v, i) => t[i] + (v - t[i]) * k); } C.p2.set(...p); C.t2.set(...t); C.fov2 = fov; C.drift.set(...(o.drift || [0, 0, 0])); C.k = o.glide || 0; C.eye = o.eye ?? null; if (!o.glide) { C.p.copy(C.p2); C.t.copy(C.t2); C.fov = C.fov2; } if (o.st) stage = o.st; }
export function follow(f) { C.follow = f; C.eye = null; }
// a big Vexilar on an upside-down bucket by your knee; its screen is live
export const vexCanvas = document.createElement('canvas'); vexCanvas.width = 600; vexCanvas.height = 760; const vexTex = new THREE.CanvasTexture(vexCanvas); vexTex.colorSpace = THREE.SRGBColorSpace; export const vexFresh = () => { vexTex.needsUpdate = true; };
export const wide = () => innerWidth >= 900 && innerHeight >= 561;
function buildVexUnit(s) { const g = G.vexunit = new THREE.Group(); g.name = 'vexunit'; const blue = std('#1c4f9e', .45), dark = std('#14171b', .5), w = .34, h = .42; const head = G.vexhead = new THREE.Group(); mesh(head, boxG(w + .05, h + .05, .09), blue, [0, 0, -.05]); mesh(head, boxG(w + .018, h + .018, .02), dark, [0, 0, .0]); const sc = mesh(head, new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map: vexTex, toneMapped: false}), [0, 0, .0125]); sc.castShadow = sc.receiveShadow = false; for (const x of [-1, 1]) { mesh(head, new THREE.CylinderGeometry(.017, .02, .025, 18), dark, [x * .1, -h / 2 - .035, -.02]); mesh(head, new THREE.TorusGeometry(.03, .008, 8, 18), blue, [x * (w / 2 + .03), .1, -.05], [0, Math.PI / 2, 0]); } mesh(head, new THREE.TorusGeometry(.09, .009, 8, 24, Math.PI), std('#b9bdc2', .3, {metalness: .8}), [0, h / 2 + .02, -.05]); g.add(head); s.add(g); g.visible = false; g.userData.b = mesh(g, new THREE.CylinderGeometry(.115, .145, 1, 28), std('#f0821e', .6)); }
export function placeVex(i) { const g = G.vexunit, e = G.eyes[i]; g.visible = i != null && i >= 0 && wide(); if (!g.visible) return; const p = V(e.at[0] * .86 + .47, .61, e.at[2] - .66); G.vexhead.position.copy(p); G.shack.updateMatrixWorld(true); const c = G.shack.localToWorld(V(e.at[0] * .86, e.at[1], e.at[2])); const eye = new THREE.Object3D(); eye.position.copy(c); eye.lookAt(G.shack.localToWorld(V(e.at[0] * .86 + .13, .42, e.at[2] - 1.1))); G.vexhead.quaternion.copy(eye.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI)).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), -.16)); g.userData.b.scale.y = .36; g.userData.b.position.set(p.x + .02, .18, p.z - .03); reshadow(); }
const rises = [null, null]; export function holeFish(i, kind, d, size) { let rise = rises[i]; if (d == null || !kind || d > 4.5) { if (rise) { rise.removeFromParent(); rises[i] = null; } return; } if (!rise || rise.userData.kind !== kind) { rise?.removeFromParent(); rise = rises[i] = makeFish(kind); rise.userData.kind = kind; rise.scale.setScalar(.2 + .38 * size + (kind === 'pike' || kind === 'muskie' ? .25 : 0)); G.shack.add(rise); } const h = G.holes[i]; rise.position.set(h.x + .035 * Math.sin(T * 5), -.1 - d * .055, h.z + .035 * Math.cos(T * 4.1)); rise.rotation.set(.5 * Math.sin(T * 3), .7 * Math.sin(T * 2.3), 1.32 + .16 * Math.sin(T * 15)); }
export function eyeShot(i, glide = 6, lean = false) { const e = G.eyes[i], h = e.hole, P = cam.aspect < 1; placeVex(live.on ? i : -1); if (wide() && lean) { shot([e.at[0] * .72, e.at[1] - .1, e.at[2] - .3], [h[0] + .1, .1, h[2] - .02], 58, {glide, eye: i, st: 'shack'}); return; } if (wide()) { shot([e.at[0] * .86, e.at[1] + .03, e.at[2] - .06], [e.at[0] * .86 + .13, .42, e.at[2] - 1.1], 73, {glide, eye: i, st: 'shack'}); return; } shot([e.at[0] * .86, e.at[1], e.at[2] - (P ? .02 : .06)], [h[0] * .86, P ? .3 : .42, h[2] - (P ? .16 : .2)], P ? 82 : 66, {glide, eye: i, st: 'shack'}); }
export const tvLook = {k: 0};
// two guys, one screen: each half looks out of its own head
export const split = {on: false, v: [{tv: 0, lean: 0, kick: 0}, {tv: 0, lean: 0, kick: 0}]}; const camS = new THREE.PerspectiveCamera(70, 1, .05, 60), sp = V(0, 0, 0), sq = V(0, 0, 0);
function drawSplit() { const w = innerWidth / 2, h = innerHeight; R.setScissorTest(true); for (let i = 0; i < 2; i++) { const e = G.eyes[i], H = e.hole, L = split.v[i], d = live.drunk[i], ph = i * 2.1; camS.aspect = w / h; camS.near = crew[i] === 'sam' ? .05 : .3; camS.fov = 74 * (1 + .05 * d * Math.sin(T * .9 + ph)); camS.updateProjectionMatrix(); sp.set(e.at[0] * .92, e.at[1] - .06 * L.lean, e.at[2] - .02 - .2 * L.lean); sq.set(H[0] * .8, .34 - .22 * L.lean, H[2] - .16); if (L.tv > 0) { G.tv.getWorldPosition(v3); sq.lerp(v3, L.tv); } sq.x += .05 * d * Math.sin(T * 1.1 + ph); sq.y += .035 * d * Math.sin(T * 1.7 + 1 + ph); if (L.kick > 0) { L.kick = Math.max(0, L.kick - .03); sp.x += .09 * L.kick * Math.sin(T * 47); sp.y += .06 * L.kick * Math.sin(T * 39); } camS.position.copy(sp); camS.up.set(0, 1, 0); camS.lookAt(sq); camS.rotateZ(.09 * d * Math.sin(T * .8 + ph) + .12 * L.kick * Math.sin(T * 31)); camS.updateMatrixWorld(true); heads(i); if (gfx.half(i, S.shack, camS)) continue; R.setViewport(i * w, 0, w, h); R.setScissor(i * w, 0, w, h); R.render(S.shack, camS); } R.setScissorTest(false); R.setViewport(0, 0, w * 2, h); heads(-1); }
const q1 = new THREE.Quaternion(), v1 = V(0, 0, 0), v2 = V(0, 0, 0), v3 = V(0, 0, 0);
export const project = v => { v1.copy(v).project(cam); return {x: (v1.x + 1) / 2 * innerWidth, y: (1 - v1.y) / 2 * innerHeight, ok: v1.z < 1}; };
export const headOf = n => { const a = actors[n]; if (!a || !a.o.visible || !a.o.parent) return null; return a.o.localToWorld(v3.set(0, a.H + .04, 0)); };
export function size() { const w = innerWidth, h = innerHeight; R.setPixelRatio(ratio); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (C.eye != null) eyeShot(C.eye, 0); }
addEventListener('resize', size); addEventListener('settle', () => { if (R.domElement.width !== Math.floor(innerWidth * R.getPixelRatio()) || R.domElement.height !== Math.floor(innerHeight * R.getPixelRatio())) size(); });   // iPhones report the new size late
// what the fishing screen asks of the 3D: rod bend, line and who is drunk
export const live = {i: 0, on: false, bend: 0, jig: 0, drunk: [0, 0], spin: 0, reel: 0, reveal: 0};
let T = 0, slow = 0; export const ticks = new Set();
export function frame(dt) {
  T += dt; for (const f of ticks) f(dt, T); if (gfx.g.level > 2) gfx.det?.tick(dt, T, stage);
  for (const n in actors) { const a = actors[n]; if (!a.o.visible || !a.o.parent) continue; let r = a.o; while (r.parent) r = r.parent; if (r !== S[stage]) continue; const dk = n === 'sit1' || n === 'stand1' ? live.drunk[0] : n === 'sit2' || n === 'stand2' ? live.drunk[1] : 0; if (a.P) { live2(a, T, dt, dk); shape(a); continue; } animate(a, T, dt, dk); a.o.updateMatrixWorld(true); a.u.uMat.value.copy(a.o.matrixWorld); a.u.uInv.value.copy(a.o.matrixWorld).invert(); }
  if (stage === 'shack' && G.rods) shackTick(dt);
  if (hero) { const u = hero.userData; u.t += dt; const k = Math.min(1, u.t * 2.2), e = 1 - (1 - k) ** 3; hero.position.y = -(1 - e) * .6; hero.rotation.set(.25 * Math.sin(u.t * 1.3), u.t < 1.4 ? .35 * Math.sin(u.t * 19) * (1.4 - u.t) : .5 * Math.sin((u.t - 1.4) * .9), .12 * Math.sin(u.t * 2.1)); }
  if (C.follow) C.follow(C, dt); else { const k = C.k ? 1 - Math.exp(-dt * C.k) : 1; C.p2.addScaledVector(C.drift, dt); C.p.lerp(C.p2, k); C.t.lerp(C.t2, k); C.fov += (C.fov2 - C.fov) * k; }
  cam.position.copy(C.p); v2.copy(C.t);
  if (C.eye != null) { if (tvLook.k > 0) { G.tv.getWorldPosition(v3); v2.lerp(v3, tvLook.k); } const d = live.drunk[C.eye] * (1 + live.spin); v2.x += .05 * d * Math.sin(T * 1.1); v2.y += .035 * d * Math.sin(T * 1.7 + 1); }
  if (shake > 0) { shake = Math.max(0, shake - dt * 1.8); const a = shake * .05; cam.position.x += a * (Math.random() - .5); cam.position.y += a * (Math.random() - .5); v2.y += a * (Math.random() - .5); }
  const f = C.fov * (1 + (C.eye != null ? .05 * live.drunk[C.eye] * Math.sin(T * .9) : 0)); if (Math.abs(cam.fov - f) > .01) { cam.fov = f; cam.updateProjectionMatrix(); }
  cam.up.set(0, 1, 0); cam.lookAt(v2); cam.rotateZ(C.roll + (C.eye != null ? .09 * live.drunk[C.eye] * Math.sin(T * .8) : 0)); if (cam.parent !== S[stage]) S[stage].add(cam); cam.updateMatrixWorld(true);
  if (split.on && stage === 'shack') drawSplit(); else if (gfx.g.level > 1) gfx.fancy(S[stage], cam); else R.render(S[stage], cam);
  if (dt > .045 && dt < .2) { if (++slow > 50 && gfx.g.level > 1 && ratio <= 1.05) { slow = 0; gfx.g.level--; gfx.apply(S); redress(); } else if (slow > 50 && ratio > .8) { slow = 0; ratio = Math.max(.75, ratio * .82); size(); } } else slow = Math.max(0, slow - .5);
}
// a wobbly stream of something wet between two points; call what it gives back to stop it
export function stream(st, a, b, color, w = .009) { const n = 22, geo = new THREE.SphereGeometry(w, 7, 6), m = new THREE.MeshStandardMaterial({color, roughness: .15, emissive: color, emissiveIntensity: .25}), I = new THREE.InstancedMesh(geo, m, n), M4 = new THREE.Matrix4(), A = V(...a), B = V(...b), p = V(0, 0, 0); I.frustumCulled = false; (st.isObject3D ? st : S[st]).add(I); const f = (dt, t) => { for (let i = 0; i < n; i++) { const k = (i / n + T * 1.9) % 1; p.lerpVectors(A, B, k); p.y = A.y + (B.y - A.y) * (k * .35 + k * k * .65); p.x += .006 * Math.sin(k * 25 + T * 9); M4.makeScale(1, 1.9, 1).setPosition(p); I.setMatrixAt(i, M4); } I.instanceMatrix.needsUpdate = true; }; ticks.add(f); const stop = () => { ticks.delete(f); I.removeFromParent(); }; stop.to = (x, y, z) => B.set(x, y, z); return stop; }
const tip = V(0, 0, 0), up = V(0, 1, 0), d1 = V(0, 0, 0);
function shackTick(dt) {
  for (let i = 0; i < 2; i++) { const du = live.duo?.[i], me = !!du || live.on && live.i === i, lv = du || live, r = G.rods[i], a = me ? -.05 - lv.bend * .5 + lv.jig * .22 : .03 * Math.sin(T * 2 + i * 2); r.quaternion.copy(r.userData.q).multiply(q1.setFromAxisAngle(d1.set(1, 0, 0), -a)); r.updateMatrixWorld(true); tip.set(...r.userData.tip); r.localToWorld(tip); const h = G.holes[i], L = G.lineM[i], vib = me && lv.bend > .3 ? .006 * Math.sin(T * 70) : 0; L.position.set(h.x + vib, -.4, h.z); d1.copy(tip).sub(L.position); const len = d1.length(); L.quaternion.setFromUnitVectors(up, d1.normalize()); L.scale.set(1, len, 1); }
  const s = G.splash; if (s.visible) { const P = s.geometry.attributes.position, u = s.userData; u.t -= dt; for (let k = 0; k < 60; k++) { const v = u.v[k]; v.y -= 4.5 * dt; P.setXYZ(k, P.getX(k) + v.x * dt, Math.max(-.02, P.getY(k) + v.y * dt), P.getZ(k) + v.z * dt); } P.needsUpdate = true; if (u.t <= 0) s.visible = false; }
}
export const heads = i => { if (i < 0 && G.vexunit) G.vexunit.visible = false; actors.sit1?.hide(i === 0); actors.sit2?.hide(i === 1); };
export const reshadow = () => S.shack.traverse(o => { if (o.isPointLight && o.castShadow) o.shadow.needsUpdate = true; });

// ---- outside at night, home, and what the mini games need ----
export const pineGeo = () => old3d.pine();
function sky(sc, top = '#070d1f', low = '#2a3b5e') { const c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 280); g.addColorStop(0, top); g.addColorStop(1, low); x.fillStyle = g; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * .9})`; x.fillRect(Math.random() * 512, Math.random() * 220, 1.4, 1.4); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 16), new THREE.MeshBasicMaterial({map: t, side: 1, fog: false, depthWrite: false})); m.renderOrder = -1; sc.add(m); return m; }
export function nightLights(sc, o = {}) { sc.environment = env; sc.add(new THREE.HemisphereLight('#a9c2ff', '#5b6a86', o.h ?? .9)); const m = new THREE.DirectionalLight('#cfdcff', o.m ?? 1.3); m.position.set(-6, 11, 7); sc.add(m); sc.fog = new THREE.Fog(o.fog || '#1b2845', o.near ?? 18, o.far ?? 90); sky(sc, '#070d1f', o.fog || '#1b2845'); return m; }
export const envDim = sc => sc.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.envMapIntensity === 1) m.envMapIntensity = .3; });
// a different shack, same holes: swaps the walls, roof and floor inside and the whole thing outside
export function setShack(k) { home.setStyle(k); if (G.style === home.STYLE) return; G.style = home.STYLE; const wipe = g => g.traverse(o => o.isMesh && o.geometry.dispose()); const was = G.shack.getObjectByName('shell'), now = bake(home.shell()); was.removeFromParent(); wipe(was); G.shack.add(now); const out = bake(home.outside()); wipe(G.shelter); G.shelter.clear(); G.shelter.add(...out.children); envDim(now); envDim(G.shelter); G.shack.traverse(o => { if (o.isPointLight && o.castShadow) o.shadow.needsUpdate = true; }); }
export function buildOut() {
  const sc = S.out; const moon = nightLights(sc, {near: 30, far: 150}); moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); Object.assign(moon.shadow.camera, {left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40}); moon.shadow.bias = -.002; moon.shadow.normalBias = .03;
  const it = new THREE.CanvasTexture(iceTexture()); it.wrapS = it.wrapT = THREE.RepeatWrapping; it.repeat.set(16, 16); it.anisotropy = 8; it.colorSpace = THREE.SRGBColorSpace; mesh(sc, new THREE.CircleGeometry(170, 40), std('#fff', .8, {map: it}), [0, 0, 0], [-Math.PI / 2, 0, 0]); buildShore(sc); { const a = gfx.addExtra(new THREE.SpotLight('#ffe3b0', 60, 26, .5, .6, 1.6)); a.position.set(5.3, .85, -.2); a.target.position.set(7.5, 0, 8); sc.add(a, a.target); const b = gfx.addExtra(new THREE.PointLight('#7fa8ff', 14, 14, 1.8)); b.position.set(-3.5, 3.4, -5); sc.add(b); } const m = mesh(sc, new THREE.CircleGeometry(5, 32), new THREE.MeshBasicMaterial({color: new THREE.Color('#fff6da').multiplyScalar(1.7), fog: false}), [-40, 46, -120]); m.castShadow = false;
  G.shelter.position.set(-2.6, 0, -1.5); G.shelter.rotation.y = .5; sc.add(G.shelter); bake(G.shelter); const glow = new THREE.PointLight('#ffb35a', 7, 6, 2); glow.position.set(-2.6, 1, -1.5); sc.add(glow);
  const t = G.truck = makeTruck(THREE); t.position.set(3.4, 0, -3); t.rotation.y = .5; bake(t, ['steering_wheel', ...WHEELS]); sc.add(t);
  const s = G.sled = makeLazy(ticks); s.position.set(1, 0, .8); s.rotation.y = .9; sc.add(s); s.visible = false; park({S, actors, ticks, get stage() { return stage; }});
  envDim(sc); snowfall(sc);
  // black paint is only as good as what it reflects: a night sky, a line of town lights, and a whole lot of snow
  const rs = new THREE.Scene(), cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const cx = cv.getContext('2d'), gr = cx.createLinearGradient(0, 0, 0, 256); for (const [k, c] of [[0, '#24365f'], [.3, '#3d5688'], [.47, '#8fa6cf'], [.495, '#ffd9a0'], [.515, '#5a6786'], [.56, '#8d9cb8'], [.72, '#4a566e'], [1, '#2b3448']]) gr.addColorStop(k, c); cx.fillStyle = gr; cx.fillRect(0, 0, 512, 256); cx.fillStyle = '#0d1622'; for (let i = 0; i < 90; i++) { const x = i * 5.8, h = 6 + (i * 37 % 17); cx.beginPath(); cx.moveTo(x - 4, 131); cx.lineTo(x, 131 - h); cx.lineTo(x + 4, 131); cx.fill(); } cx.fillStyle = '#fff'; for (const x of [60, 190, 330, 450]) cx.fillRect(x, 22, 46, 12); const ct = new THREE.CanvasTexture(cv); ct.colorSpace = THREE.SRGBColorSpace; rs.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 20), new THREE.MeshBasicMaterial({map: ct, side: 1, color: new THREE.Color(1.5, 1.5, 1.5)})));
  const re = new THREE.PMREMGenerator(R).fromScene(rs, 0).texture; t.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.clearcoat > 0 || m.metalness > .6 || m.transparent && m.roughness < .1) { m.envMap = re; m.envMapIntensity = m.metalness > .6 ? 1 : .62; m.needsUpdate = true; } });
}
let fk = null; function flake() { if (fk) return fk; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 3, 32, 32, 31); g.addColorStop(0, '#fff'); g.addColorStop(.45, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return fk = new THREE.CanvasTexture(c); }
export function snowfall(sc, n = 500, w = 16) { const P = new Float32Array(n * 3); for (let i = 0; i < n; i++) P.set([(Math.random() - .5) * w, Math.random() * 7, (Math.random() - .5) * w], i * 3); const p = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(P, 3)), new THREE.PointsMaterial({color: '#fff', size: .045, map: flake(), transparent: true, opacity: .85, depthWrite: false})); p.frustumCulled = false; sc.add(p); ticks.add(dt => { if (S[stage] !== sc) return; for (let i = 0; i < n; i++) { P[i * 3 + 1] -= dt * (.7 + (i % 7) * .08); P[i * 3] += dt * .25 * Math.sin(T + i); if (P[i * 3 + 1] < 0) P[i * 3 + 1] = 7; } p.geometry.attributes.position.needsUpdate = true; p.position.set(cam.position.x, 0, cam.position.z - 5); }); return p; }
export function buildHome() {
  const sc = S.home, g = new THREE.Group(); sc.add(g); sc.background = new THREE.Color('#2a2018'); sc.environment = env;
  sc.add(new THREE.HemisphereLight('#fff0dc', '#6b4a35', 1.1)); const l = new THREE.DirectionalLight('#ffe6c4', 1.7); l.position.set(2.5, 5, 4); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); Object.assign(l.shadow.camera, {left: -4, right: 4, top: 4, bottom: -4, near: .5, far: 14}); l.shadow.bias = -.001; l.shadow.normalBias = .02; sc.add(l);
  const wall = std('#d6bf96'), wood = std('#6e2f1e', .5), sofa = std('#3f2a20', .42), teal = std('#1f6f82', .9), rug = std('#9c3b34', 1), white = std('#f1ebe0', .7);
  mesh(g, boxG(8, .1, 7), std('#9a6b42', .6), [0, -.05, 0]); mesh(g, boxG(8, 6, .1), wall, [0, 3, -2.2]); mesh(g, boxG(.1, 6, 7), wall, [-3.6, 3, 0]); mesh(g, boxG(.1, 6, 7), wall, [3.6, 3, 0]); mesh(g, boxG(8, .14, .06), white, [0, .07, -2.12]); mesh(g, new THREE.CylinderGeometry(1.5, 1.5, .02, 40), rug, [0, .01, .2]);
  for (const [w, h, d, x, y, z] of [[2, .42, .8, -1.6, .25, -1.6], [2, .5, .22, -1.6, .65, -1.92], [.24, .62, .8, -2.7, .32, -1.6], [.24, .62, .8, -.5, .32, -1.6]]) mesh(g, boxG(w, h, d), sofa, [x, y, z]); for (const x of [-2.1, -1.15]) mesh(g, boxG(.42, .4, .14), std(x < -2 ? '#ece0c2' : '#1d4f7a', 1), [x, .65, -1.72], [-.2, .1, .1]); mesh(g, boxG(.62, .05, .86), std('#1d4f7a', 1), [-1.05, .48, -1.58]);
  const door = mesh(g, boxG(.95, 2.1, .06), std('#5b3a24', .5), [2.2, 1.05, -2.075]); mesh(g, new THREE.SphereGeometry(.04), std('#d8b04a', .3, {metalness: .8}), [1.85, 1, -2.02]); // the patio slider with teal curtains on a rod, red wood trim round everything, framed photos
  mesh(g, boxG(1.28, 2.16, .05), wood, [.82, 1.08, -2.135]); mesh(g, boxG(1.12, 2.06, .06), white, [.82, 1.03, -2.13]); for (const x of [.55, 1.09]) mesh(g, boxG(.46, 1.88, .06), new THREE.MeshBasicMaterial({color: '#16233f'}), [x, 1.05, -2.122]); mesh(g, boxG(.03, .2, .06), white, [.84, 1.05, -2.08]);
  mesh(g, new THREE.CylinderGeometry(.016, .016, 2.3, 10), std('#8d8478', .4, {metalness: .5}), [.55, 2.36, -2.03], [0, 0, Math.PI / 2]); for (let i = 0; i < 11; i++) mesh(g, new THREE.CylinderGeometry(.055, .065, 2.3, 10), teal, [-.55 + i * .085, 1.2, -2.03 + .025 * (i % 2)]);
  for (const [w, h, x, y] of [[1.09, .07, 2.2, 2.14], [.07, 2.14, 1.69, 1.07], [.07, 2.14, 2.71, 1.07]]) mesh(g, boxG(w, h, .05), wood, [x, y, -2.13]);
  for (const [x, y, w] of [[-2.35, 1.72, .36], [-2.85, 1.95, .3], [-.98, 1.72, .3], [3.12, 1.75, .36]]) { mesh(g, boxG(w, w * 1.15, .04), std('#1c1512', .5), [x, y, -2.13]); mesh(g, boxG(w * .8, w * .93, .045), std('#e9e2d2'), [x, y, -2.128]); mesh(g, boxG(w * .5, w * .6, .05), std('#77726a'), [x, y, -2.126]); }
  const clock = mesh(g, new THREE.CylinderGeometry(.2, .2, .04, 30), white, [-1.6, 1.95, -2.12], [Math.PI / 2, 0, 0]); mesh(g, boxG(.015, .13, .02), std('#111'), [-1.6, 2.0, -2.08], [0, 0, 0]); mesh(g, boxG(.015, .1, .02), std('#111'), [-1.56, 1.93, -2.08], [0, 0, 2.2]);
  mesh(g, new THREE.CylinderGeometry(.02, .02, 1.4, 10), std('#333'), [-3.1, .7, -1.7]); mesh(g, new THREE.ConeGeometry(.26, .34, 24, 1, true), new THREE.MeshBasicMaterial({color: '#ffd99a', side: 2}), [-3.1, 1.5, -1.7]);
  const toy = ['#e0483a', '#3b82c4', '#f2b632', '#57a65b', '#b05cc0']; for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .8 + .09 * i; mesh(g, i % 3 ? boxG(.09, .09, .09) : new THREE.SphereGeometry(.06, 14, 10), std(toy[i % 5], .5), [Math.cos(a) * r, .05, .4 + Math.sin(a) * r * .8], [0, a, 0]); }
  { const a = gfx.addExtra(new THREE.PointLight('#ffb765', 5, 6, 1.8)); a.position.set(-3, 1.5, -1.3); sc.add(a); }
  bake(g); envDim(sc);
}
