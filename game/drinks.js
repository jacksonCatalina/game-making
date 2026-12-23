// Models for the weird stuff, plus makeBeer for the normal stuff.
export const WILD = {
  shine: {jar: 1, c: '#dfe9ea', lid: '#c9a227', bg: '#f3e7c4', fg: '#3a2412', a: "GRANDPA'S", b: 'SHINE', s: '180 proof-ish'},
  milk: {jug: 1, c: '#f4f2ea', lid: '#2f6fc0', bg: '#ffffff', fg: '#1d4a8c', a: 'MUSKIE', b: 'MILK', s: 'do not refrigerate'},
  worm: {can: 1, c: '#5a2a68', lid: '#c9ced3', bg: '#5a2a68', fg: '#b6ff3a', a: 'LIQUID', b: 'CRAWLER', s: 'now with real dirt'},
  thunder: {can: 1, c: '#15171b', lid: '#c9ced3', bg: '#15171b', fg: '#ffe11f', a: 'THUNDER', b: 'JUICE', s: 'banned in 14 states'},
  mystery: {jug: 1, c: '#7a4a2a', lid: '#222', bg: '#d9c39a', fg: '#5b1a12', a: 'MYSTERY', b: 'JUG', s: '???'},
  wine: {jug: 1, c: '#5a1228', lid: '#d9b14c', bg: '#f6ecd8', fg: '#6b1230', a: 'CHÂTEAU', b: 'TEMU', s: '5 liters of red-ish'},
  nightcap: {can: 1, c: '#8d6bc0', lid: '#e6dff2', bg: '#e9defa', fg: '#5b2f96', a: "GRANDMA'S", b: 'NIGHTY', s: 'sparkling. 10 mg.'},
  jungle: {jug: 1, c: '#ff5a2a', lid: '#1f8a3b', bg: '#ffe14a', fg: '#0f6a2c', a: 'JUNGLE', b: 'JUICE', s: 'do not light on fire'}};
const cache = {};
export function drinkModel(T, kind) {
  const w = WILD[kind]; if (!w) return globalThis.makeBeer(T, kind); if (cache[kind]) return cache[kind].clone();
  const g = new T.Group(), std = (c, r = .4, o = {}) => new T.MeshStandardMaterial({color: c, roughness: r, ...o}), add = (geo, m, y) => { const q = new T.Mesh(geo, m); q.position.y = y; q.castShadow = true; g.add(q); return q; };
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.fillStyle = w.bg; x.fillRect(0, 0, 512, 256); x.textAlign = 'center'; x.fillStyle = w.fg; for (const cx of [128, 384]) { x.font = '400 46px "Alfa Slab One",Impact'; x.fillText(w.a, cx, 84, 236); x.font = '400 66px "Alfa Slab One",Impact'; x.fillText(w.b, cx, 156, 236); x.font = '700 26px "Barlow Condensed",sans-serif'; x.fillText(w.s, cx, 206, 236); } x.strokeStyle = w.fg; x.lineWidth = 8; x.strokeRect(0, 6, 512, 244); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const lab = new T.MeshStandardMaterial({map: t, roughness: .5});
  const r = w.can ? .034 : w.jar ? .042 : .055, h = w.can ? .17 : w.jar ? .14 : .17; add(new T.CylinderGeometry(r, r, h, 28), std(w.c, w.jar ? .08 : .4, w.jar ? {transparent: true, opacity: .72} : {}), h / 2); const l = add(new T.CylinderGeometry(r * 1.012, r * 1.012, h * (w.can ? .86 : .56), 28, 1, true), lab, h * .48); l.rotation.y = Math.PI / 2 + .1;
  if (w.can) { add(new T.CylinderGeometry(r * .82, r, .008, 28), std(w.lid, .25, {metalness: .8}), h + .004); } else { add(new T.CylinderGeometry(r * .5, r, .03, 24), std(w.c, .4), h + .015); add(new T.CylinderGeometry(r * .5, r * .5, .035, 20), std(w.lid, .4), h + .042); if (w.jug) { const q = add(new T.TorusGeometry(.024, .007, 8, 18), std(w.c, .4), h + .012); q.position.x = r * .82; } }
  cache[kind] = g; return g.clone();
}
