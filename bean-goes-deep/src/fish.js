// All fish of a kind are drawn at once, and every one of them wiggles on his own.
import {T, bake, scene, uT} from './world.js'; import {makeFish} from '../lib/fishmodels.js'; import {FISH, LOOK} from './data.js';
const MAX = 14, kinds = {}, m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YZX'), p = new T.Vector3(), s = new T.Vector3(), gold = new T.Color(1.9, 1.35, .3), white = new T.Color(1, 1, 1);
export function buildFish() {
  for (const k of new Set(Object.keys(FISH).map(k => LOOK[k] || k))) { const parts = bake(makeFish(k)); kinds[k] = parts.map(({g, m}) => {
    const mat = new T.MeshPhongMaterial({map: m?.map || null, vertexColors: !m, side: 2, shininess: 55, specular: '#4a5558', alphaTest: m?.transparent ? .4 : 0}); mat.onBeforeCompile = h => { h.uniforms.uT = uT; h.vertexShader = 'uniform float uT;attribute vec2 aP;\n' + h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{float b=clamp(.5-position.x,0.,1.);transformed.z+=sin(position.x*5.+uT*aP.y+aP.x)*.13*b*b*step(.01,aP.y);}'); };
    const im = new T.InstancedMesh(g, mat, MAX), ap = new T.InstancedBufferAttribute(new Float32Array(MAX * 2), 2); g.setAttribute('aP', ap); im.frustumCulled = false; im.count = 0; im.setColorAt(0, white); scene.add(im); return {im, ap}; }); }
}
export function drawFish(list) {
  const n = {}; for (const f of list) { const k = LOOK[f.k] || f.k, i = n[k] = (n[k] ?? -1) + 1; if (i >= MAX) continue; e.set(f.rx || 0, f.ry, f.rz || 0); q.setFromEuler(e); m4.compose(p.set(f.x, f.y, f.z), q, s.setScalar(f.size)); for (const {im, ap} of kinds[k]) { im.setMatrixAt(i, m4); im.setColorAt(i, f.gold ? gold : white); ap.setXY(i, f.ph, f.k === 'boot' ? 0 : f.wig || 6); } }
  for (const k in kinds) for (const {im, ap} of kinds[k]) { im.count = Math.min(MAX, (n[k] ?? -1) + 1); im.visible = im.count > 0; im.instanceMatrix.needsUpdate = im.instanceColor.needsUpdate = ap.needsUpdate = true; }
}
