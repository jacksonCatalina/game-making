// The night before: a beer run to Stump Lake Liquor in Rice Lake.
import * as W from './world.js'; import {wait, say, slam, run} from './ui.js'; import {fx, play, music, load, opt} from './audio.js'; import * as LQ from './liquor3d.js';
const {THREE, S, G, put, clear, shot, actors} = W; let built = null;
function build() {   // the place itself lives in liquor3d.js: the outside, the inside (built the first time somebody walks in)
  const s = S.store, out = LQ.outside(); s.background = new THREE.Color('#0f1a3a'); s.fog = new THREE.Fog('#16234a', 24, 80); s.environment = S.home.environment;
  const sky = new THREE.HemisphereLight('#a9bff0', '#6a7186', .95), moon = new THREE.DirectionalLight('#dfe8ff', 1.3); moon.position.set(-6, 10, 9); moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); Object.assign(moon.shadow.camera, {left: -10, right: 10, top: 9, bottom: -9, near: 1, far: 34}); moon.shadow.bias = -.001; moon.shadow.normalBias = .03;
  const spot = new THREE.SpotLight('#fff0cf', 60, 14, .85, .6, 1.5); spot.position.set(0, 7, 4.2); spot.target.position.set(0, 3.6, 0); const warm = new THREE.PointLight('#ffc978', 9, 9, 1.6); warm.position.set(0, 2.2, 2.4); s.add(sky, moon, spot, spot.target, warm, out);
  const flakes = W.snowfall(s, 420, 18);
  // the haul: cases, bottles and one very proud pile
  const haul = new THREE.Group(), cs = (x, y, z, bg, t, c, ry = 0) => { const q = LQ.beerCase(t, bg, c); q.position.set(x, y - .15, z); q.rotation.y = ry; haul.add(q); }; cs(-.46, .15, 0, '#2c5fae', 'BUSCH LT', '#fff', .05); cs(0, .15, .02, '#2c5fae', 'BUSCH LT', '#fff', -.06); cs(.46, .15, 0, '#d9a83a', 'COORS', '#6a1f12', .04); cs(-.23, .45, 0, '#d9a83a', 'COORS', '#6a1f12', -.05); cs(.24, .45, .01, '#2c5fae', 'BUSCH LT', '#fff', .07);
  ['loko_red', 'loko_blue', 'loko_green', 'crappy_40', 'loko_red', 'crappy_40'].forEach((k, i) => { const b = globalThis.makeBeer(THREE, k); b.scale.setScalar(1.25); b.position.set(-.34 + i * .135, i < 5 ? .6 : 0, i < 5 ? 0 : .3); if (i === 5) b.position.set(-.8, 0, .1); haul.add(b); }); haul.visible = false; s.add(haul); built = {haul, out, flakes, sky, moon, spot, warm, room: null, in: false}; inside(false);
}
// step in out of the cold. Same lights, moved: adding new ones makes the game stutter
export function inside(on) {
  if (!built) build(); const b = built, s = S.store; if (on && !b.room) s.add(b.room = LQ.inside()); if (b.room) b.room.visible = on; b.out.visible = b.flakes.visible = !on; b.in = on; const L = on ? ['#2a1710', '#ffd9b0', '#4a4a6a', .5, '#ffd49c', .62, [3, 9, 8], 17, 7, [0, 3.9, 6], [0, .8, -1], [.2, 2.45, 1.7]] : ['#0f1a3a', '#a9bff0', '#6a7186', .95, '#cfdcff', 1.1, [-6, 10, 9], 32, 3.4, [0, 7, 4.2], [0, 4.1, 0], [0, 2.1, 2.9]];
  s.background.set(L[0]); s.fog.color.set(on ? L[0] : '#16234a'); b.sky.color.set(L[1]); b.sky.groundColor.set(L[2]); b.sky.intensity = L[3]; b.moon.color.set(L[4]); b.moon.intensity = L[5]; b.moon.position.set(...L[6]); b.spot.intensity = L[7]; b.warm.intensity = L[8]; b.spot.position.set(...L[9]); b.spot.target.position.set(...L[10]); b.warm.position.set(...L[11]);
}
export const ready = () => { if (!built) build(); };
export async function beerRun(part) {   // part 0: drive there. part 1: come out with the haul
  inside(false); const t = G.truck, home = {p: t.parent, pos: t.position.clone(), r: t.rotation.y}, haul = built.haul; let x0 = 0; const wheels = []; t.traverse(o => { if (/^wheel_/.test(o.name)) wheels.push(o); });
  S.store.add(t); t.visible = true; haul.visible = false; W.setStage('store'); music('mus_country'); if (opt.kind !== 'plain') load('lyr_ice'); let mv = null; const f = dt => { if (!run.paused) mv?.(dt); }; W.ticks.add(f);
  try {
    if (!part) {
    // rolling into town
    t.rotation.y = Math.PI / 2; t.position.set(-27, 0, 11); mv = dt => { x0 = 5.6 * dt; t.position.x += x0; t.position.y = .012 * Math.abs(Math.sin(t.position.x * 3)); wheels.forEach(w => { w.rotation.x += x0 / .38; }); };
    shot([-8.6, 1.3, 14.4], [-17, 1.7, 9.6], 46, {st: 'store', drift: [.1, 0, 0], fit: 6}); slam('THE NIGHT<br>BEFORE', 'Rice Lake. 8:58 p.m. The store closes at 9.', 2300, {low: 1}); await wait(2400);
    // into the lot
    t.position.set(-15, 0, 6.4); t.rotation.y = Math.PI / 2; let v = 7.5; mv = dt => { v = Math.max(0, Math.min(v, (-4.4 - t.position.x) * 1.5)); t.position.x += v * dt; t.rotation.y = Math.PI / 2 + .45 * Math.max(0, 1 - (-4.4 - t.position.x) / 5); wheels.forEach(w => { w.rotation.x += v * dt / .38; }); };
    shot([1.6, 1.8, 15.5], [.5, 3.2, 0], 44, {st: 'store', fit: 11.5, max: 72, drift: [.1, 0, -.3]}); fx.whoosh(); await wait(2100); await slam('STUMP LAKE<br>LIQUOR', 'Two minutes. No plan.', 1700, {low: 1}); mv = null; t.position.set(-4.4, 0, 6.4); t.rotation.y = Math.PI / 2 + .45;
    await Promise.all([put('stand1', 'store', -.75, 1.9, .25), put('stand2', 'store', .45, 1.8, -.25)]); shot([-.15, 1.5, 5], [-.15, 1.35, 1.8], 40, {st: 'store', fit: 2.1, drift: [0, 0, -.1]}); await say('jackson', 'In and out. One case.', {ms: 1500}); await say('sam', 'One case. EACH. Per hour.', {ms: 1800});
    } else {
    t.position.set(-4.4, 0, 6.4); t.rotation.y = Math.PI / 2 + .45; await Promise.all([put('cheer1', 'store', -.95, 1.7, .2, 0, 'yell'), put('cheer2', 'store', .95, 1.7, -.2, 0, 'yell')]); haul.position.set(0, 0, 2.5); haul.visible = true; shot([0, 1.1, 5.9], [0, 1.15, 1.8], 42, {st: 'store', fit: 2.7, drift: [0, .02, -.14]}); play('v_beer_jack', {vol: .9}); fx.clink(); await slam('SUPPLIES<br>SECURED', 'And they forgot the ice. On purpose.', 1900, {q: 1.6, low: 1});
    await say('nar', 'You fellas havin’ a party?', {name: 'Liquor store guy', ms: 1700, at: () => ({x: innerWidth / 2, y: innerHeight * .3})}); await say('sam', 'Nope. Just us two.', {ms: 1500}); await say('nar', '...You boys be safe.', {name: 'Liquor store guy', ms: 1500, at: () => ({x: innerWidth / 2, y: innerHeight * .3})});
    }
  } finally { W.ticks.delete(f); haul.visible = false; clear('store'); home.p.add(t); t.position.copy(home.pos); t.rotation.set(0, home.r, 0); t.visible = true; }
}
