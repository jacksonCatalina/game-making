// Last bottle on the shelf. Two hands on it. Nobody lets go.
import * as W from './world.js'; import {el, $, run, scene, slam, toast, clamp, rnd, wait} from './ui.js'; import * as T from './data.js'; import {fx, mumble, music} from './audio.js'; import {drinkModel} from './drinks.js'; import {game, dumb} from './main.js'; import {onBtn, nav, both, rumble} from './pads.js';
// gives back who won it: 0, 1, or -1 when it hits the floor
export async function fightFor(kind) {
  const {THREE, S, actors} = W, d = T.DRINKS[kind], a = [actors.stand1, actors.stand2], home = a.map(q => [q.base.x, q.base.z, q.ry]), b = drinkModel(THREE, kind); b.scale.multiplyScalar(2.4); S.store.add(b); music('mus_boss');
  a.forEach((q, i) => { q.base.x = i ? .62 : -.62; q.base.z = 3.55; q.ry = i ? -1.1 : 1.1; q.mood = 'yell'; });
  await scene(() => slam('LAST<br>ONE!', `Both of you have a hand on the ${d.s2 || d.n}. Mash to win it.`, 1500, {boss: 1})); nav.on = false;
  const s = el(`<div class="tugw"><div class="arm"><h2>${game.duo ? `MASH ${both('a')}` : 'TAP YOUR SIDE!'}</h2><div class="ab2"><u></u><b></b></div></div>${game.duo ? '' : [0, 1].map(i => `<div class="th t${i}">${T.NAME[i]}<small>${matchMedia('(hover:hover)').matches ? `or mash ${i ? 'L' : 'A'}` : 'TAP TAP TAP'}</small></div>`).join('')}</div>`, $('ui')), u = s.querySelector('u'), g = s.querySelector('.ab2 b'); mumble(T.WHO[0], 8); mumble(T.WHO[1], 8);
  let pos = 0, t = 0; const w = await new Promise(ok => {
    const hit = i => { if (run.paused) return; pos += (i ? 1 : -1) * .045 * (1 + t * .05); fx.click(); W.quake(.1); rumble(i, 40, .4); }, off = game.duo ? onBtn((i, k) => k === 'a' && hit(i)) : () => {}, key = e => { if (e.repeat || game.duo) return; const k = e.key.toLowerCase(); if (k === 'a') hit(0); if (k === 'l') hit(1); }; addEventListener('keydown', key); s.querySelectorAll('.th').forEach((e, i) => e.addEventListener('pointerdown', () => hit(i)));
    const f = dt => { if (run.paused) return; t += dt; if (run.test) for (const i of [0, 1]) if (Math.random() < dt * 6) hit(i); pos -= pos * dt * .15; const k = clamp(pos, -1, 1); g.style.left = u.style.width = 50 + k * 46 + '%'; b.position.set(k * .4, (W.cam.aspect < 1 ? .62 : .98) + .02 * Math.sin(t * 31), W.cam.aspect < 1 ? 4.1 : 3.8); b.rotation.set(.1 * Math.sin(t * 17), t, -k * .7); if (Math.abs(pos) >= 1 || t > 9) { W.ticks.delete(f); removeEventListener('keydown', key); off(); ok(Math.abs(pos) >= .35 ? pos > 0 ? 1 : 0 : -1); } }; W.ticks.add(f); });
  s.remove(); b.removeFromParent(); nav.on = true; a.forEach((q, i) => { [q.base.x, q.base.z, q.ry] = home[i]; q.mood = 'idle'; });
  if (w < 0) { fx.crash(); W.quake(1.6); await scene(() => slam('CRASH!', 'You broke it. NOBODY gets it. Cleanup on aisle two.', 1700, {low: 1})); game.p.forEach(p => dumb(p, `broke a full ${d.n} fighting over it`)); }
  else { fx.good(); a[w].mood = 'cheer'; a[1 - w].mood = 'sad'; await scene(() => slam(`${T.NAME[w].toUpperCase()}<br>GETS IT`, rnd(['Fingernails were involved.', 'There was biting.', 'Somebody’s shoulder made a sound.']), 1400)); a[0].mood = a[1].mood = 'idle'; dumb(game.p[1 - w], `lost a fistfight over ${d.n}`); }
  music('mus_80s'); return w;
}
