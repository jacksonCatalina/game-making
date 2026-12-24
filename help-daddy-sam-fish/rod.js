// Sam's own ice rod, same one as in Brews and Bluegills
import * as T from './lib/three/build/three.module.js';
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
export const makeRod = () => iceRod();
