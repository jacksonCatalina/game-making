// Robot players fish thousands of turns: node tools/balance.mjs
import {Fishing, BAIT, RODS, SPECIES, BOTTOM, rng} from '../game/sim.js';
export function turn(o, skill = .75, seed = 1) {
  const r = rng(seed), g = new Fishing({...o, rand: r}), dt = 1 / 30; let want = 18, react = 0, got = [], lost = 0, reel = false, set = false, seen = null, rt = 0;
  for (let i = 0; i < 30 * 200 && (g.left > 0 || g.fight); i++) {
    const t = i * dt; set = false;
    if (!g.fight) { let best = null; for (const f of g.fish) if (!f.fake && !f.shy && (!best || f.i + SPECIES[f.k].big * .3 > best.i + SPECIES[best.k].big * .3)) best = f; const base = best ? best.y - .5 : 17; const s = best ? SPECIES[best.k] : SPECIES.perch; const pause = s.pause && (t % 3) > 1.8; want = base + (pause ? 0 : (.25 + .12 * (1 - skill) * Math.sin(t)) * Math.sin(t * (s.big ? 9 : 7))) + (1 - skill) * 1.6 * Math.sin(t * .7);
      if (g.bite?.hot) { if ((react += dt) > .25 + (1 - skill) * .8 * r() + .12) { set = r() < .5 + skill * .5; react = 0; } } else react = 0; reel = false; }
    else { const q = g.fight, ok = q.ten < .55 + .3 * skill && q.run <= 0; if (ok !== seen) { rt += dt; if (rt > .14 + .28 * (1 - skill)) { seen = ok; rt = 0; } } else rt = 0; reel = !!seen; }
    g.step(dt, {want, reel, set}); for (const e of g.events()) { if (e.k === 'catch') { got.push(e); if (e.junk) continue; g.busy = .2; } if (e.k === 'snap' || e.k === 'slack') lost++; }
  }
  return {pts: got.reduce((a, e) => a + e.pts, 0), n: got.length, lost, got};
}
if (process.argv[1].endsWith('balance.mjs')) {
  const N = +process.argv[2] || 250, show = (n, o, sk) => { let p = [], n_ = 0, l = 0, big = 0, mu = 0; for (let i = 0; i < N; i++) { const q = turn(o, sk, i * 7919 + 3); p.push(q.pts); n_ += q.n; l += q.lost; big += q.got.filter(e => e.big === 1).length; mu += q.got.filter(e => e.big > 1).length; } p.sort((a, b) => a - b); const m = p.reduce((a, b) => a + b) / N; console.log(n.padEnd(26), 'avg', m.toFixed(1).padStart(5), ' 10%', String(p[N * .1 | 0]).padStart(3), ' mid', String(p[N >> 1]).padStart(3), ' 90%', String(p[N * .9 | 0]).padStart(3), ' fish', (n_ / N).toFixed(1), ' big', (big / N).toFixed(2), ' musk', (mu / N).toFixed(3), ' lost', (l / N).toFixed(2)); };
  if (process.argv[3] === 'spots') { const {SPOTS} = await import('../game/spots.js'); const {setBottom} = await import('../game/sim.js'); for (const k in SPOTS) { setBottom(SPOTS[k].d); for (const [rod, bait] of [['noodle', 'waxy'], ['reliable', 'medium'], ['meat', 'big']]) show(k + ' ' + rod + '+' + bait, {rod, bait, spot: SPOTS[k]}, .7); } process.exit(); }
  for (const rod in RODS) for (const bait in BAIT) show(rod + ' + ' + bait, {rod, bait}, .75);
  for (const sk of [.35, .55, .9]) for (const bait of ['spike', 'medium', 'big']) show(`skill ${sk} ${bait}`, {rod: bait === 'spike' ? 'noodle' : 'reliable', bait}, sk);
  for (const d of [.3, .6, .9]) show(`medium, drunk ${d}, fun ${d}`, {rod: 'reliable', bait: 'medium', drunk: d, fun: d}, .75);
}
