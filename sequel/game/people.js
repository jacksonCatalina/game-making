// The new cast: painted characters with real bones. Poses are written as directions, moods move them.
import { ride, MOVES } from './moves.js';
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), sin = Math.sin, cos = Math.cos;
const tpl = new Map(), TL = new THREE.TextureLoader(), base = new URL('./people/', import.meta.url).href;
const tex = f => new Promise(ok => TL.load(base + f, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; ok(t); }, undefined, () => ok(null)));
const rim = {value: new THREE.Color('#ffd9b0')};
export function paint(map, side = THREE.FrontSide) { // soft painterly light with a warm edge, like the pictures
  const m = new THREE.MeshStandardMaterial({map, roughness: .92, metalness: 0, side, envMapIntensity: .9});
  m.onBeforeCompile = s => { s.uniforms.rimC = rim; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 rimC;').replace('#include <opaque_fragment>', `float rf=pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.);outgoingLight+=diffuseColor.rgb*(.10+rf*.55*rimC);\n#include <opaque_fragment>`); };
  return m;
}
export async function load(id) {
  if (tpl.has(id)) return tpl.get(id);
  const p = (async () => {
    const [ab, map, f] = await Promise.all([fetch(base + id + '.bin').then(r => { if (!r.ok) throw Error('no person ' + id); return r.arrayBuffer(); }), tex(id + '.jpg'), tex(id + '_f.jpg')]);
    const n = new DataView(ab).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, n))); let o = 4 + n; const take = (C, c) => { const a = new C(ab, o, c); o += Math.ceil(a.byteLength / 4) * 4; return a; };
    const q = take(Uint16Array, h.nv * 3), nr = take(Int8Array, h.nv * 3), uv = take(Uint16Array, h.nv * 2), wi = take(Uint8Array, h.nv * 4), ww = take(Uint8Array, h.nv * 4), ix = take(h.w === 2 ? Uint16Array : Uint32Array, h.ni), pos = new Float32Array(h.nv * 3);
    for (let i = 0; i < pos.length; i++) pos[i] = h.lo[i % 3] + q[i] / 65535 * (h.hi[i % 3] - h.lo[i % 3]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(wi, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(ww, 4, true)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.addGroup(0, h.nb, 0); g.addGroup(h.nb, h.ni - h.nb, 1); g.boundingSphere = new THREE.Sphere(V(0, .5, 0), 1.4);
    const T = {h, g, body: paint(map), faces: {rest: f}}; for (const m of h.faces) tex(id + '_' + m + '.jpg').then(t => T.faces[m] = t); return T;
  })(); tpl.set(id, p); p.catch(() => tpl.delete(id)); return p;
}
// ---- poses: limbs point somewhere (x = their left, y = up, z = forward) or a hand goes TO something: hL/hR = [place, dx, dy, dz] ----
// w = palm turn, c = finger curl, b = wrist bend, e = where the elbow goes, o = [toe out, toe up]
const d = (...a) => a, leg = {lL: d(.13, -1, .04), lR: d(-.11, -1, .0), sL: d(.05, -1, -.05), sR: d(-.04, -1, -.03), oL: d(.35, 0), oR: d(-.25, 0)};
const seat = {lL: d(.5, -.13, 1), lR: d(-.5, -.13, 1), sL: d(.05, -1, .06), sR: d(-.05, -1, .06), oL: d(.4, 0), oR: d(-.4, 0), y: -1, hip: .12};
const kneeL = {pL: d(-.15, -1, .1), hL: ['knee', -.035, .012, .012], eL: d(.9, -.1, -.35), wL: .9, cL: .55, bL: .55}, kneeR = {pR: d(.15, -1, .1), hR: ['knee', .035, .012, .012], eR: d(-.9, -.1, -.35), wR: .9, cR: .55, bR: .55};
const armsDown = {aL: d(.3, -1, -.04), aR: d(-.3, -1, -.04), fL: d(.12, -1, .3), fR: d(-.12, -1, .3), cL: .5, cR: .5};
export const GRIP = { along: .31, out: .034, z: -.010, th: [.55, .3, -.2] }, CANS = new Set(['drink', 'sitdrink', 'gulp', 'toast']);
export const POSE = {
  apose: null,
  stand: {...leg, ...armsDown, side: .02},
  hips: {pL: d(-1, 0, -0.3), pR: d(1, 0, -0.3), ...leg, hL: ['hip', .012, 0, .0], hR: ['hip', -.012, 0, .0], eL: d(1, .1, -.45), eR: d(-1, .1, -.45), cL: .7, cR: .7, bL: .5, bR: .5, lean: -.06, nod: -.06, lL: d(.17, -1, .06), lR: d(-.17, -1, .02)},
  crossed: {pL: d(0, 0.1, -1), pR: d(0, 0.1, -1), ...leg, hL: ['belly', -.085, .195, .012], hR: ['belly', .1, .2, .045], eL: d(.8, -1.4, .3), eR: d(-.8, -1.4, .3), cL: .5, cR: .5, bL: .25, bR: .25, lean: -.05, nod: .06, side: .03},
  sit: {...seat, ...kneeL, ...kneeR, lean: .34, nod: .02},
  sitrod: {pR: d(0.8, -0.5, 0), ...seat, ...kneeL, hR: ['front', -.115, .015, .17], eR: d(-.8, -.6, -.2), cR: 1.35, lean: .36, nod: .34},
  sitdrink: {pR: d(.67, -.56, .21), ...seat, ...kneeL, hR: ['mouth', -.024, .03, .036], eR: d(-1, -.12, .35), cR: 1.12, lean: .02, nod: -.42},
  sitback: {pL: d(0, -1, 0), pR: d(0, -1, 0), ...seat, hL: ['thigh', 0, .012, 0], hR: ['thigh', 0, .012, 0], eL: d(1, -.2, -.4), eR: d(-1, -.2, -.4), cL: .4, cR: .4, bL: .3, bR: .3, lean: -.12},
  cheer: {...leg, aL: d(1, .22, .2), aR: d(-1, .22, .2), fL: d(.3, 1, .08), fR: d(-.3, 1, .08), cL: 1.7, cR: 1.7, lean: -.1, nod: -.12, lL: d(.5, -1, .5), lR: d(-.5, -1, .5), sL: d(.02, -1, -.32), sR: d(-.02, -1, -.32), oL: d(.5, 0), oR: d(-.5, 0)},
  toast: {pR: d(1, 0, 0), ...leg, ...armsDown, aR: d(-.42, -.25, .8), fR: d(.12, .62, .8), cR: 1.12, nod: -.1, side: .04},
  hold: {pL: d(0, 1, 0.1), pR: d(0, 1, 0.1), ...leg, hL: ['belly', .1, .13, .13], hR: ['belly', -.1, .13, .13], eL: d(1, -.8, -.1), eR: d(-1, -.8, -.1), cL: .7, cR: .7, lean: -.1},
  drink: {pR: d(.67, -.56, .21), ...leg, ...armsDown, hR: ['mouth', -.024, .03, .036], eR: d(-1, -.12, .35), cR: 1.12, nod: -.38, lean: -.1},
  gulp: {pL: d(-1, 0, -.3), pR: d(.67, -.56, .21), ...leg, hL: ['hip', .012, 0, 0], eL: d(1, 0, -.4), cL: .7, bL: .5, hR: ['mouth', -.024, .03, .036], eR: d(-1, -.12, .35), cR: 1.12, nod: -.66, lean: -.2},
  point: {pR: d(0.5, -1, 0), ...leg, lock: 'R', aL: d(.75, -.75, -.15), fL: d(.15, .15, 1), cL: 1.7, hR: ['aim', -.1, .06, 1], eR: d(-.5, -1, 0), cR: .15, lean: .42, nod: -.12, twist: .16, lL: d(.32, -1, .55), lR: d(-.3, -1, .1), sL: d(.08, -1, -.32), sR: d(-.12, -1, -.45), oL: d(.35, 0), oR: d(-.5, 0)},
  phone: {pR: d(1, 0, 0), ...leg, ...armsDown, hR: ['ear', -.035, -.015, .012], eR: d(-1, -.8, .2), cR: 1, tilt: -.1, side: -.03},
  wave: {pR: d(0, 0, 1), ...leg, ...armsDown, aR: d(-.8, .25, .25), fR: d(-.12, 1, .2), cR: .1},
  crank: {pL: d(0, -0.9, -0.4), pR: d(0, -0.9, -0.4), ...leg, hL: ['belly', .02, .3, .17], eL: d(1, -.1, -.1), cL: 1.4, hR: ['belly', -.06, .13, .19], eR: d(-1, -.3, 0), cR: 1.4, lean: .36, nod: .25, lL: d(.42, -1, .4), lR: d(-.42, -1, .1), sL: d(.05, -1, -.3), sR: d(-.1, -1, -.3), oL: d(.4, 0), oR: d(-.5, 0)},
  drive: {pL: d(0, -1, 0.2), pR: d(0, -1, 0.2), ...seat, lL: d(.25, -.1, 1), lR: d(-.25, -.1, 1), hL: ['front', .1, .13, .25], hR: ['front', -.1, .13, .25], eL: d(.8, -1, 0), eR: d(-.8, -1, 0), cL: 1.4, cR: 1.4, lean: .02},
  pee: {...leg, hL: ['belly', .022, -.045, .045], hR: ['belly', -.022, -.035, .05], eL: d(1, -.4, -.2), eR: d(-1, -.4, -.2), cL: 1.1, cR: 1.1, lean: -.16, nod: -.2, lL: d(.24, -1, .1), lR: d(-.24, -1, .1), sL: d(.04, -1, -.12), sR: d(-.04, -1, -.12)},
  sick: {pL: d(0, -0.6, -1), pR: d(0, -0.6, -1), ...leg, hL: ['knee', .0, .03, .012], hR: ['knee', .0, .03, .012], eL: d(1, .1, -.3), eR: d(-1, .1, -.3), cL: .5, cR: .5, bL: .2, bR: .2, lean: 1.05, nod: -.1, hip: .62, lL: d(.2, -1, .5), lR: d(-.2, -1, .3), sL: d(.0, -1, -.32), sR: d(-.03, -1, -.32)},
  beg: {pL: d(0, -1, 0.2), pR: d(0, -1, 0.2), hL: ['belly', .012, .23, .13], hR: ['belly', -.012, .23, .13], eL: d(.8, -1, 0), eR: d(-.8, -1, 0), cL: 1, cR: 1, lL: d(.15, -1, .1), lR: d(-.15, -1, .1), sL: d(.05, -.12, -1), sR: d(-.05, -.12, -1), oL: d(0, -1.4), oR: d(0, -1.4), y: -.8, k: 1, nod: -.25},
  fight: {pL: d(-1, -0.2, -0.1), pR: d(1, -0.2, -0.1), ...leg, hL: ['chest', .07, .06, .17], hR: ['chest', -.06, .03, .12], eL: d(.9, -1, 0), eR: d(-.9, -1, 0), cL: 1.7, cR: 1.7, lL: d(.25, -1, .45), lR: d(-.3, -1, -.05), sL: d(.0, -1, -.25), sR: d(-.05, -1, -.35), lean: .2, twist: -.15},
  flex: {...leg, aL: d(1, .16, .08), aR: d(-1, .16, .08), fL: d(-.28, 1, .06), fR: d(.28, 1, .06), cL: 1.7, cR: 1.7, bL: .5, bR: .5, lean: -.12, lL: d(.25, -1, .1), lR: d(-.25, -1, .1)},
  gun: {pL: d(-.3, 1, 0), pR: d(1, -0.2, 0), ...leg, hL: ['chest', -.02, .03, .25], hR: ['chest', -.06, .025, .12], eL: d(.7, -1, 0), eR: d(-1, -.35, -.1), cL: 1.1, cR: 1.2, nod: .06, turn: .1, twist: -.2, tilt: -.1, lL: d(.2, -1, .32), lR: d(-.26, -1, -.05), sR: d(-.05, -1, -.2), lean: .1},
  lie: {...leg, aL: d(.8, -.6, .1), aR: d(-.7, .6, .1), fL: d(.4, -.9, .2), fR: d(-.2, 1, .1), cL: .4, cR: .4, lL: d(.24, -1, 0), lR: d(-.2, -1, .18), sR: d(-.02, -1, -.3), flat: -1},
  face: {pL: d(0, 0, 1), pR: d(0, 0, 1), ...leg, aL: d(.8, .5, .1), aR: d(-.8, .4, .1), fL: d(.2, 1, .1), fR: d(-.2, 1, .1), cL: .4, cR: .4, flat: 1},
  shrug: {pL: d(0, 1, 0.3), pR: d(0, 1, 0.3), ...leg, aL: d(.42, -1, .05), aR: d(-.42, -1, .05), fL: d(.75, .12, .65), fR: d(-.75, .12, .65), cL: .15, cR: .15, tilt: .15, lean: -.05},
  head: {pL: d(-1, -0.2, 0), pR: d(1, -0.2, 0), ...leg, hL: ['ear', .03, .07, .01], hR: ['ear', -.03, .07, .01], eL: d(1, .1, .3), eR: d(-1, .1, .3), cL: .5, cR: .5, lean: .12, nod: .2},
  dance: {...leg, aL: d(.8, -.1, .35), aR: d(-.8, -.1, .35), fL: d(.0, .7, .7), fR: d(-.0, .7, .7), cL: 1.5, cR: 1.5, lL: d(.3, -1, .3), lR: d(-.3, -1, .3), sL: d(.02, -1, -.22), sR: d(-.02, -1, -.22)},
  ride: {pL: d(0, -1, 0.1), pR: d(0, -1, 0.1), ...seat, lL: d(.42, -.3, 1), lR: d(-.42, -.3, 1), sL: d(.02, -1, -.12), sR: d(-.02, -1, -.12), hL: ['front', .14, .1, .24], hR: ['front', -.14, .1, .24], eL: d(1, -.4, 0), eR: d(-1, -.4, 0), cL: 1.4, cR: 1.4, lean: .3, nod: -.1},
};
const KEYS = ['aL', 'aR', 'fL', 'fR', 'lL', 'lR', 'sL', 'sR'], NUM = ['lean', 'side', 'twist', 'nod', 'turn', 'tilt', 'y', 'k', 'flat', 'dx', 'dy', 'dz', 'roll', 'hip', 'cL', 'cR', 'bL', 'bR'];
const free = (p, ...s) => { for (const x of s.length ? s : ['L', 'R']) p['h' + x] = null; }; // let go of whatever the hand was on
// a plain, natural run: legs swing, knees fold on the way through, elbows bent, arms opposite the legs
const trot = (p, a, swing, fold, lean, hop) => { free(p); p.cL = p.cR = 1.45; p.lean = lean + .015 * sin(a * 2); p.nod = -lean * .5; p.twist = .1 * sin(a); p.turn = -.05 * sin(a); p.side = 0; p.tilt = 0; p.hip = .5; p.fast = 1; p.dy = hop * Math.abs(cos(a));
  for (const [s, m, o] of [['L', 1, 0], ['R', -1, Math.PI]]) { const q = a + o, th = Math.atan(swing * sin(q) + .1), kn = th - .16 - fold * Math.max(0, cos(q)), up = -.5 * swing / .62 * sin(q) - .08, fo = up + 1.42; p['l' + s] = [m * .07, -cos(th), sin(th)]; p['s' + s] = [m * .01, -cos(kn), sin(kn)]; p['a' + s] = [m * .3, -cos(up), sin(up)]; p['f' + s] = [-m * .16, -cos(fo), sin(fo)]; p['o' + s] = [m * .1, 0]; } };
// each mood nudges the pose: (p = working pose, t = time, s = how strong)
export const MOOD = {
  idle: (p, t) => { p.lean += .018 * sin(t * 1.7); p.turn += .16 * sin(t * .43) * sin(t * .19); p.tilt += .03 * sin(t * .8); },
  yell: (p, t) => { p.lean += .16 + .05 * sin(t * 15); p.nod += -.12 + .1 * sin(t * 11); p.dy += .008 * Math.abs(sin(t * 14)); p.gL[1] += .02 * Math.abs(sin(t * 13)); p.gR[1] += .02 * Math.abs(sin(t * 12)); p.cL = p.cR = Math.max(p.cL, 1.4); p.aL[2] += .5; p.aR[2] += .5; p.aL[1] += .25; p.aR[1] += .25; p.fL[1] += .7 + .3 * sin(t * 13); p.fR[1] += .7 + .3 * sin(t * 12 + 1); },
  rant: (p, t) => { p.turn += .25 * sin(t * 5); p.nod += .1 * sin(t * 9); p.lean += .1; p.twist += .12 * sin(t * 4.4); if (p.y > -.2) free(p, 'R'); p.gR[1] += .06 + .05 * sin(t * 9); p.gR[2] += .05; p.cR = 1.5; p.aR = [-.4, -.35, .8]; p.fR[1] += 1.3 + .6 * sin(t * 9); p.fR[2] += .4; p.aL[2] += .35 * (1 + sin(t * 3.3)); p.fL[1] += .5 + .5 * sin(t * 6.1); },
  talk: (p, t) => { p.nod += .06 * sin(t * 8); p.turn += .09 * sin(t * 2.3); p.tilt += .06 * sin(t * 3.1); p.lean += .04; { const g = Math.max(0, sin(t * 1.3) + .5 * sin(t * 3.1)); p.gR[1] += .07 * g; p.gR[2] += .03 * g; p.cR *= 1 - .5 * g; p.gL[1] += .012 * (1 + sin(t * 2.2)); } p.fR[1] += .35 + .35 * sin(t * 4.6); p.fR[2] += .4; p.aR[2] += .15; p.fL[1] += .12 * (1 + sin(t * 3.7 + 1)); },
  cheer: (p, t) => { const b = Math.abs(sin(t * 7)); free(p); p.cL = p.cR = 1.7; p.dy += .05 * b; p.aL = [1, .15 + .45 * b, .2]; p.aR = [-1, .15 + .45 * b, .2]; p.fL = [.28 - .2 * b, 1, .08]; p.fR = [-.28 + .2 * b, 1, .08]; if (p.y > -.2) { const q = .5 * (1 - b); p.lL = [.2 + q * .5, -1, q]; p.lR = [-.2 - q * .5, -1, q]; p.sL = [.03, -1, -q * .7]; p.sR = [-.03, -1, -q * .7]; } p.nod -= .15; p.side += .07 * sin(t * 7); },
  no: (p, t) => { p.turn += .42 * sin(t * 7.5); p.lean -= .05; }, nod: (p, t) => { p.nod += .16 + .16 * sin(t * 8); },
  gulp: (p, t) => { p.nod += -.04 + .03 * sin(t * 13); p.dy += .004 * sin(t * 13); p.lean -= .03; },
  cry: (p, t) => { p.nod += .3 + .06 * sin(t * 14); p.lean += .16; p.dy += .006 * sin(t * 15); p.hL = ['eye', .03, 0, .035]; p.hR = ['eye', -.03, 0, .035]; p.eL = [.8, -1, .2]; p.eR = [-.8, -1, .2]; p.cL = p.cR = .9; },
  laugh: (p, t) => { p.lean += -.1 + .09 * sin(t * 10); p.nod += -.16 + .1 * sin(t * 10 + 1); p.dy += .008 * sin(t * 20); p.fL[1] += .3; p.fR[1] += .3; if (p.y > -.2) { p.hL = ['belly', .02, .05, .02]; p.eL = [1, -.5, -.2]; p.cL = .5; } },
  run: (p, t) => trot(p, t * 9.2, .62, 1.05, .13, .03),
  walk: (p, t) => { free(p); p.cL = p.cR = .6; ride(p, 'walk', t); },
  jog: (p, t) => trot(p, t * 7.6, .42, .75, .07, .02),
  sneak: (p, t) => { free(p); p.cL = p.cR = .7; ride(p, 'sneak', t); },
  cast: (p, t) => { p.cR = 1.4; ride(p, 'cast', t % 2.6, 'arms'); },
  tussle: (p, t) => { p.cL = p.cR = 1.5; ride(p, 'tussle', t, p.y > -.2 ? 'all' : 'arms'); },
  chop: (p, t) => { p.cL = p.cR = 1.6; ride(p, 'chop', t % 4.4); },
  hammer: (p, t) => { p.cL = p.cR = 1.6; ride(p, 'hammer', t); },
  dig: (p, t) => { p.cL = p.cR = 1.5; ride(p, 'dig', t); },
  stagger: (p, t) => { MOOD.walk(p, t * .7); free(p); p.side += .2 * sin(t * 1.9); p.lean += .12 * sin(t * 1.3); p.tilt += .25 * sin(t * 1.6); p.aL = [.8, -.4 + .3 * sin(t * 2.1), .2]; p.aR = [-.8, -.4 - .3 * sin(t * 2.4), .2]; },
  crank: (p, t) => { const a = t * 9; p.gR[0] += .045 * cos(a); p.gR[2] += .045 * sin(a); p.twist += .1 * cos(a); p.dy += .006 * sin(a * 2); p.side += .03 * sin(a); },
  sad: (p, t) => { p.nod += .38; p.lean += .13; p.dy -= .006; p.turn += .08 * sin(t * 1.1); }, drink: (p, t) => { p.nod += .04 * sin(t * 5); },
  sick: (p, t) => { p.side += .08 * sin(t * 2.2); p.nod += .25 + .08 * sin(t * 3); p.lean += .16; if (p.hL && p.hL[0] !== 'knee' || !p.hL) { p.hL = ['belly', .03, .05, .02]; p.hR = ['belly', -.03, .07, .02]; p.eL = [1, -.5, -.2]; p.eR = [-1, -.5, -.2]; } },
  puke: (p, t) => { const h = Math.max(0, sin(t * 5)); p.lean += .12 * h; p.nod += .2 * h; p.dy += .01 * h; },
  out: (p, t) => { p.nod += .55 + .03 * sin(t * 1.4); p.tilt += .3; p.side += .12; p.lean += .1; }, swing: (p, t) => { free(p); p.side += .16 * sin(t * 4); p.twist += .2 * sin(t * 4); p.aL = [.8, .1 * sin(t * 4), .4]; p.aR = [-.8, -.1 * sin(t * 4), .4]; },
  fear: (p, t) => { p.dx += .004 * sin(t * 47); p.lean -= .16; p.hL = ['mouth', .035, -.02, .03]; p.hR = ['mouth', -.035, -.015, .03]; p.eL = [.6, -1, .3]; p.eR = [-.6, -1, .3]; p.cL = p.cR = .8; },
  dance: (p, t) => { const a = sin(t * 7.6); free(p); p.dy += .025 * Math.abs(cos(t * 7.6)); p.side += .15 * a; p.twist += .22 * sin(t * 3.8); p.tilt += .15 * a; p.fL[0] += .5 * a; p.fR[0] += .5 * a; p.aL[1] += .3 * a; p.aR[1] -= .3 * a; p.lL[2] += .25 * Math.max(0, a); p.lR[2] += .25 * Math.max(0, -a); p.sL[2] -= .5 * Math.max(0, a); p.sR[2] -= .5 * Math.max(0, -a); },
  shake: (p, t) => { p.dx += .006 * sin(t * 61); p.tilt += .05 * sin(t * 53); }, reel: (p, t) => { p.hL = ['front', -.055 + .02 * cos(t * 12), .06 + .02 * sin(t * 12), .2]; p.eL = [1, -.5, -.1]; p.cL = 1.5; p.gR[1] += .06 + .02 * sin(t * 5); p.lean -= .22; p.nod -= .1; p.side += .06 * sin(t * 6); },
  punch: (p, t) => { free(p); p.cL = p.cR = 1.7; const a = Math.max(0, sin(t * 9)), b = Math.max(0, -sin(t * 9)); p.aR = [-.2, -.5 + .5 * a, .5 + a]; p.fR = [.2 - .2 * a, .7 * (1 - a), .7 + a]; p.aL = [.2, -.5 + .5 * b, .5 + b]; p.fL = [-.2 + .2 * b, .7 * (1 - b), .7 + b]; p.twist += .3 * (a - b); }, still: () => {},
};
const fm4 = new THREE.Matrix4(), fz = V(), frame = (x, y, q) => { fz.crossVectors(x, y); fm4.makeBasis(x, y, fz); return q.setFromRotationMatrix(fm4); };
const HALF = [['elH', 'fore'], ['shH', 'arm'], ['knH', 'shin'], ['hpH', 'leg']], qCl = Q(), shN = V();
const FACE = {yell: 'yell', rant: 'yell', cheer: 'glad', laugh: 'glad', cry: 'cry', fear: 'yell', gulp: 'blink', sick: 'sick', puke: 'yell', out: 'blink', sad: 'sad', punch: 'yell', drink: 'blink'};
const ALT = {cry: ['sad', 'yell'], sad: ['sick'], sick: ['sad'], talk: ['yell'], laugh: ['yell'], glad: ['yell']};
const qa = Q(), qb = Q(), qc = Q(), qd = Q(), va = V(), vb = V(), vc = V(), vd = V(), ve = V(), eu = new THREE.Euler(), Z = V(0, 0, 1), Y = V(0, 1, 0), X = V(1, 0, 0);
export async function person(id, tall = 1.78) {
  const T = await load(id), h = T.h, bones = h.bones.map(n => { const b = new THREE.Bone(); b.name = n; return b; }); const at = h.jo.map(j => V(...j)), B = {}; bones.forEach((b, i) => { B[b.name] = b; const p = h.par[i]; b.position.copy(at[i]); if (p >= 0) { b.position.sub(at[p]); bones[p].add(b); } });
  const inner = new THREE.Group(), o = new THREE.Group(), fm = T.body.clone(); fm.onBeforeCompile = T.body.onBeforeCompile; fm.map = T.faces.rest; const mesh = new THREE.SkinnedMesh(T.g, [T.body, fm]); mesh.castShadow = true; mesh.frustumCulled = false; mesh.add(bones[0]); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones)); inner.add(mesh); o.add(inner); inner.scale.setScalar(tall);
  const J = Object.fromEntries(Object.entries(h.J).map(([k, v]) => [k, V(...v)])), rest = {}, len = {}; for (const s of 'LR') { rest['a' + s] = J['el' + s].clone().sub(J['sh' + s]).normalize(); rest['f' + s] = J['wr' + s].clone().sub(J['el' + s]).normalize(); rest['l' + s] = J['kn' + s].clone().sub(J['hp' + s]).normalize(); rest['s' + s] = J['an' + s].clone().sub(J['kn' + s]).normalize(); len['a' + s] = J['el' + s].distanceTo(J['sh' + s]); len['f' + s] = J['el' + s].distanceTo(J['wr' + s]) + J['wr' + s].distanceTo(J['ht' + s]) * .5; }
  const ri = {}, n0 = {}, hinge = {L: V(), R: V()}, roll = {L: 0, R: 0}; for (const s of 'LR') for (const q of 'af') { const n = n0[q + s] = V().crossVectors(rest[q + s], Z).normalize().multiplyScalar(1); ri[q + s] = frame(rest[q + s], n, Q()).invert(); }
  const S = Object.assign({bw: .12, bz: Array(8).fill(.09), th: .06}, h.shape), hy = J.hips.y, shy = J.shL.y, hd = J.head, mouth = V(...(S.mouth || [0, hd.y + .02, hd.z + .1])), eye = V(...(S.eyeL || [.03, hd.y + .075, hd.z + .09])), depth = y => { const u = Math.max(0, Math.min(6.999, (y - hy) / (shy - hy) * 7)), i = u | 0; return S.bz[i] + (S.bz[i + 1] - S.bz[i]) * (u - i); };
  const thigh = J.hpL.distanceTo(J.knL), shin = J.knL.distanceTo(J.anL), cur = {}; for (const k of KEYS) cur[k] = rest[k].clone(); for (const k of NUM) cur[k] = 0; const foot = {L: [0, 0], R: [0, 0]}, sock = {}, H = V(), qh = Q(), q1 = Q(), qt = Q(), qn = Q(), qHd = Q(), pSp = V(), pCh = V(), pNk = V(), pHd = V(), knee = {L: V(), R: V()}, hip = {L: V(), R: V()};
  const onChest = (v, r) => r.copy(v).sub(J.chest).applyQuaternion(qt).add(pCh), onHead = (v, r) => r.copy(v).sub(J.head).applyQuaternion(qHd).add(pHd), onHips = (v, r) => r.copy(v).sub(J.hips).applyQuaternion(qh).add(H);
  function place(sp, s, g, r) { // where in the world (well, in the body's own space) a hand should go
    const m = s === 'L' ? 1 : -1, [k, x, y, z] = sp; let up = 0;
    if (k === 'knee' || k === 'thigh') { const u = k === 'knee' ? .93 : .62; r.copy(hip[s]).lerp(knee[s], u); va.copy(knee[s]).sub(hip[s]).normalize(); vb.copy(Y).addScaledVector(va, -va.y); if (vb.lengthSq() < .05) vb.set(0, 0, 1); vb.normalize(); r.addScaledVector(vb, S.th * (k === 'knee' ? .8 : 1) + .012); r.x += x; r.y += y; r.z += z; }
    else if (k === 'hip') onHips(va.set(m * S.bw + x, hy + .07 + y, J.hips.z + z), r); else if (k === 'belly') onChest(va.set(x, hy + y, depth(hy + y) + z), r); else if (k === 'chest') onChest(va.set(x, shy + y, depth(shy) + z), r);
    else if (k === 'abs') r.set(x, y, z); else if (k === 'front') r.set(H.x + x, H.y + y + .06, H.z + z + .08); else if (k === 'mouth') onHead(va.set(mouth.x + x, mouth.y + y, mouth.z + z), r); else if (k === 'eye') onHead(va.set(m * Math.abs(eye.x) + x, eye.y + y, eye.z + z), r); else if (k === 'aim') onChest(J['sh' + s], r).add(vb.set(x, y, z).normalize().multiplyScalar((len['a' + s] + len['f' + s]) * .985)); else if (k === 'ear') onHead(va.set(m * .058 + x, eye.y - .012 + y, hd.z + z), r);
    r.x += g[0]; r.y += g[1]; r.z += g[2]; return r;
  }
  const P = {id, o, inner, mesh, B, J, shape: S, tall, pose: 'stand', mood: 'idle', talk: 0, quick: 9, phase: Math.random() * 9, faceName: 'rest', faceLock: null, over: null, seatY: null, blinkAt: 1 + Math.random() * 3,
    face(f) { P.faceLock = f; }, hand(s = 'R') { if (!sock[s]) { // a spot in the palm for a can: along the hand, out from the palm, a bit toward the little finger
      const g = sock[s] = new THREE.Group(), w = J['wr' + s], t = J['ht' + s], m = s === 'L' ? 1 : -1, f = t.clone().sub(w), L = f.length(); f.normalize(); const N = new THREE.Vector3(m * f.y, -m * f.x, 0).normalize(), k = L / .115;
      g.position.copy(f).multiplyScalar(GRIP.along * L).addScaledVector(N, GRIP.out * k); g.position.z += GRIP.z * k;
      g.quaternion.setFromUnitVectors(Y, Z); g.scale.setScalar(1 / tall); g.userData.dir = f.clone(); B['hand' + s].add(g); } return sock[s]; },
    snap() { P.tick(9, performance.now() / 1000); }, headWorld: v => (v || V()).setFromMatrixPosition(B.head.matrixWorld), mouthWorld: v => { v = v || V(); v.copy(mouth).sub(J.head); return B.head.localToWorld(v); },
    tick(dt, t) {
      t += P.phase; const src = POSE[P.pose] || POSE.stand, p = {gL: [0, 0, 0], gR: [0, 0, 0], oL: [...(src.oL || [.25, 0])], oR: [...(src.oR || [-.25, 0])]}; for (const k of KEYS) p[k] = [...(src[k] || POSE.stand[k])]; for (const k of NUM) p[k] = src[k] ?? (k === 'hip' ? .4 : 0); for (const s of 'LR') { p['h' + s] = src['h' + s] || null; p['e' + s] = src['e' + s] || null; p['p' + s] = src['p' + s] || null; }
      if (!src.lL && P.pose === 'apose') for (const k of KEYS) p[k] = rest[k].toArray();
      (MOOD[P.mood] || MOOD.idle)(p, t); if (P.talk > 0) { P.talk -= dt; if (P.mood === 'idle' || P.mood === 'still') MOOD.talk(p, t); } if (src.lock) for (const s of src.lock) { for (const q of 'afhep') if (src[q + s]) p[q + s] = [...src[q + s]]; p['c' + s] = src['c' + s] || 0; if (P.mood !== 'still') p['g' + s][1] = .02 * sin(t * 13); } if (P.over) P.over(p, t);
      const k = 1 - Math.exp(-dt * P.quick * (p.fast ? 3 : 1)), kf = 1 - Math.exp(-dt * P.quick * (p.fast ? 3 : .72)); for (const q of NUM) cur[q] += (p[q] - cur[q]) * k; for (const q of ['lL', 'lR', 'sL', 'sR']) cur[q].lerp(va.set(...p[q]).normalize(), k).normalize();
      // body: the pelvis takes part of the lean, the back rounds for the rest
      const hs = cur.hip, br = .012 * sin(t * 1.9); eu.set(cur.lean * hs, cur.twist * .35, cur.side * .5, 'YXZ'); qh.setFromEuler(eu); B.hips.quaternion.copy(qh); eu.set(cur.lean * (1 - hs) * .55, cur.twist * .3, cur.side * .3, 'YXZ'); B.spine.quaternion.setFromEuler(eu); q1.copy(qh).multiply(B.spine.quaternion); eu.set(cur.lean * (1 - hs) * .45 - br, cur.twist * .35, cur.side * .2, 'YXZ'); B.chest.quaternion.setFromEuler(eu); qt.copy(q1).multiply(B.chest.quaternion);
      const un = Math.min(.55, Math.max(-.3, cur.lean * .8)); eu.set(cur.nod * .4 - un * .45, cur.turn * .4 - cur.twist * .4, cur.tilt * .4 - cur.side * .4, 'YXZ'); B.neck.quaternion.setFromEuler(eu); qn.copy(qt).multiply(B.neck.quaternion); eu.set(cur.nod * .6 - un * .55, cur.turn * .6 - cur.twist * .4, cur.tilt * .6 - cur.side * .4, 'YXZ'); B.head.quaternion.setFromEuler(eu); qHd.copy(qn).multiply(B.head.quaternion);
      // keep the feet (or the seat) where they belong
      let y = hy; if (cur.y > -.2) { let low = 9; for (const s of 'LR') { va.copy(J['hp' + s]).sub(J.hips).applyQuaternion(qh); low = Math.min(low, va.y + cur['l' + s].y * thigh + cur['s' + s].y * shin - J['an' + s].y); } y = -low; } else if (cur.k > .5) y = thigh * .98 + .05; else y = (P.seatY ?? .44) / tall + S.th * .8;
      H.set(cur.dx, y + cur.dy, J.hips.z + cur.dz); B.hips.position.copy(H); pSp.copy(J.spine).sub(J.hips).applyQuaternion(qh).add(H); pCh.copy(J.chest).sub(J.spine).applyQuaternion(q1).add(pSp); onChest(J.neck, pNk); pHd.copy(J.head).sub(J.neck).applyQuaternion(qn).add(pNk);
      for (const s of 'LR') { const m = s === 'L' ? 1 : -1; // legs first: hands may want to rest on them
        qb.setFromUnitVectors(rest['l' + s], cur['l' + s]); B['leg' + s].quaternion.copy(qa.copy(qh).invert()).multiply(qb); qc.setFromUnitVectors(rest['s' + s], cur['s' + s]); const fo = foot[s]; fo[0] += (p['o' + s][0] - fo[0]) * k; fo[1] += (p['o' + s][1] - fo[1]) * k; qd.setFromAxisAngle(Y, fo[0] * .5); qc.premultiply(qd); B['shin' + s].quaternion.copy(qa.copy(qb).invert()).multiply(qc); eu.set(-fo[1], fo[0], 0, 'YXZ'); qd.setFromEuler(eu); B['foot' + s].quaternion.copy(qa.copy(qc).invert()).multiply(qd);
        onHips(J['hp' + s], hip[s]); knee[s].copy(hip[s]).addScaledVector(cur['l' + s], thigh);
        const ta = vd.set(...p['a' + s]).normalize(), tf = ve.set(...p['f' + s]).normalize();
        const m1 = cur['a' + s], up = Math.max(0, Math.min(1, (m1.y + .6) / 1.4)); eu.set(0, -m * Math.max(-.25, Math.min(.42, m1.z * .42 - m * m1.x * -.0 + (m * m1.x < 0 ? .18 : 0))), m * (up * up * .58 - .1), 'YXZ'); qCl.setFromEuler(eu); if (B['clav' + s]) B['clav' + s].quaternion.copy(qCl); else qCl.identity(); if (B['shH' + s]) { const v = 1 + .30 * up; B['shH' + s].scale.set(1 + .16 * up, v, v); B['arm' + s].scale.set(1, 1, 1); } shN.copy(J['sh' + s]).sub(J['cl' + s] || J['sh' + s]).applyQuaternion(qCl).add(J['cl' + s] || J['sh' + s]);
        if (p['h' + s]) { const t_ = place(p['h' + s], s, p['g' + s], vc); onChest(shN, va); t_.sub(va).applyQuaternion(qa.copy(qt).invert()); const l1 = len['a' + s], l2 = len['f' + s], D = Math.min(t_.length(), (l1 + l2) * .995); t_.normalize(); const a = (l1 * l1 - l2 * l2 + D * D) / (2 * D), r = Math.sqrt(Math.max(1e-6, l1 * l1 - a * a)); vb.set(...(p['e' + s] || [m, -1, -.2])); vb.addScaledVector(t_, -vb.dot(t_)).normalize(); ta.copy(t_).multiplyScalar(a).addScaledVector(vb, r); tf.copy(t_).multiplyScalar(D).sub(ta).normalize(); ta.normalize(); }
        cur['a' + s].lerp(ta, k).normalize(); cur['f' + s].lerp(tf, kf).normalize();
        // a real elbow: the hinge decides how the upper arm rolls, the palm decides how the forearm turns
        const A = cur['a' + s], F = cur['f' + s]; qb.setFromUnitVectors(rest['a' + s], A); vb.copy(n0['a' + s]).applyQuaternion(qb); va.crossVectors(A, F); const bend = va.length(); va.addScaledVector(vb, Math.max(0, .4 - bend)); if (va.lengthSq() < 1e-5) va.copy(vb); va.normalize(); hinge[s].lerp(va, k); if (hinge[s].lengthSq() < .05) hinge[s].copy(va);
        vc.copy(hinge[s]).addScaledVector(A, -hinge[s].dot(A)).normalize(); frame(A, vc, qb).multiply(ri['a' + s]); B['arm' + s].quaternion.copy(qCl).invert().multiply(qb);
        vc.copy(hinge[s]).addScaledVector(F, -hinge[s].dot(F)).normalize(); frame(F, vc, qc).multiply(ri['f' + s]);
        let want = -m * .25; if (p['p' + s]) { vd.set(...p['p' + s]); vd.addScaledVector(F, -vd.dot(F)); if (vd.lengthSq() > .02) { vd.normalize(); want = Math.atan2(ve.crossVectors(vc, vd).dot(F) * m, vc.dot(vd) * m); if (want * m > 2.2) want -= m * 2 * Math.PI; want = Math.max(-2, Math.min(2, want)); } } roll[s] += (want - roll[s]) * k; const w = roll[s];
        qd.setFromAxisAngle(F, w * .45); const q2 = qa.copy(qd).multiply(qc); B['fore' + s].quaternion.copy(qb).invert().multiply(q2); qd.setFromAxisAngle(rest['f' + s], w * .55); B['hand' + s].quaternion.copy(qd); qd.setFromAxisAngle(Z, -m * cur['b' + s]); B['hand' + s].quaternion.multiply(qd); if (B['fing' + s]) { B['fing' + s].quaternion.setFromAxisAngle(Z, -m * cur['c' + s] * .85); if (B['tips' + s]) B['tips' + s].quaternion.setFromAxisAngle(Z, -m * cur['c' + s] * 1.05); }
        if (B['thmb' + s] && J['tt' + s]) { // the thumb: relaxed, over the fingers in a fist, or along the side of a can
          const c = Math.min(1.2, cur['c' + s]), f = rest['f' + s], u = va.copy(J['tt' + s]).sub(J['tb' + s]).normalize(), can = CANS.has(p.pose) || p.grip === s, T = can ? GRIP.th : [.35, .62, -.62], q = can ? 1 : Math.min(1, Math.max(0, (c - .55) / .5));
          vb.copy(f).multiplyScalar(T[0]); vb.x += m * f.y * T[1]; vb.y -= m * f.x * T[1]; vb.z += T[2]; vb.normalize(); vb.lerp(u, 1 - q).normalize(); qd.setFromUnitVectors(u, vb); B['thmb' + s].quaternion.slerp(qd, k); }
        for (const [h, f] of HALF) if (B[h + s]) B[h + s].quaternion.identity().slerp(B[f + s].quaternion, .5);
      }
      inner.rotation.set(cur.flat * Math.PI / 2, 0, cur.roll); inner.position.set(0, Math.abs(cur.flat) * tall * .1, cur.flat * -tall * .45);
      // face: blinks, talking, moods
      const ph = P.pose === 'phone' && !P.over; if (ph && !P.ph) { P.ph = new THREE.Mesh(new THREE.BoxGeometry(.074, .152, .011), new THREE.MeshStandardMaterial({color: '#15171b', roughness: .35})); const sc = new THREE.Mesh(new THREE.PlaneGeometry(.066, .14), new THREE.MeshBasicMaterial({color: '#bfe3ff'})); sc.position.z = .0062; P.ph.add(sc); P.hand('R').add(P.ph); } if (P.ph) P.ph.visible = ph;
      const has = f => T.faces[f]; let f = P.faceLock || FACE[P.mood] || 'rest'; if (P.talk > 0 && (f === 'rest' || f === 'sad' || f === 'sick')) f = (sin(t * 23) + sin(t * 37) > -.1) ? (sin(t * 5.3) > .75 && has('yell') ? 'yell' : 'talk') : f; P.blinkAt -= dt; if (P.blinkAt < 0) { if (P.blinkAt < -.13) P.blinkAt = 1.4 + Math.random() * 3.6; if (f === 'rest' && has('blink')) f = 'blink'; }
      if (!has(f)) f = (ALT[f] || []).find(has) || 'rest'; if (fm.map !== T.faces[f]) { fm.map = T.faces[f]; P.faceName = f; }
    }};
  P.snap(); return P;
}
