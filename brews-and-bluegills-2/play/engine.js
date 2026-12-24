// What's under the hood: the Pearl's lumpy V8 and the snowmobile's two-stroke. Loops that follow the real speed.
import {play, load} from './audio.js';
for (const n of ['v8_start', 'v8_idle', 'v8_load', 'v8_bang', 'sn_start', 'sn_idle', 'sn_whine', 'sn_track']) load(n);
const R = Math.random, clamp = x => Math.min(1, Math.max(0, x)), GEAR = [0, .3, .57, .8, 1.12];
// every file starts and ends with a bit of its own loop, so the seam never clicks
const loop = async (n, vol = 0) => { const h = await play(n, {loop: true, vol}); if (h?.s) { h.s.loopStart = .1; h.s.loopEnd = h.s.buffer.duration - .2; } return h; };
const to = (h, g, r) => { if (!h?.g) return; const t = h.s.context.currentTime; h.g.gain.setTargetAtTime(Math.max(0, g), t, .06); if (r) h.s.playbackRate.setTargetAtTime(r, t, .05); };
// kind: 'v8' or 'sled'.  set(speed 0..1, on the gas?, seconds, how close 0..1) every frame
export async function motor(kind, o = {}) {
  const v8 = kind === 'v8', vol = o.vol ?? 1, [lo, hi, tr] = await Promise.all([loop(v8 ? 'v8_idle' : 'sn_idle'), loop(v8 ? 'v8_load' : 'sn_whine'), v8 ? null : loop('sn_track')]); let rpm = 0, gear = 1, on = !o.off, dip = 0, flare = o.start ? 1 : 0, dead = false, t = 0, pop = 0;
  const e = {h: [lo, hi, tr],
    set(s, gas = true, dt = .016, near = 1) { if (dead) return; t += dt; s = clamp(s); dip = Math.max(0, dip - dt); flare = Math.max(0, flare - dt * 1.4); pop -= dt; let want;
      if (v8) { if (s > GEAR[gear] + .02 && gear < 4) { gear++; dip = .2; if (R() < .3) e.bang(.5); } else if (gear > 1 && s < GEAR[gear - 1] - .05) gear--; const k = (s - GEAR[gear - 1]) / (GEAR[gear] - GEAR[gear - 1]); want = s < .03 ? 0 : .3 + .62 * clamp(k); if (dip > 0) want *= .55; } else want = s < .03 ? 0 : .18 + .8 * s + .035 * Math.sin(t * 5.3) * Math.sin(t * 1.9);
      if (!gas) want *= .5; want = Math.max(want, flare * .85); rpm += (want - rpm) * Math.min(1, dt * (want > rpm ? 7 : 4)); const k = on ? vol * near : 0;
      if (v8) { to(lo, k * .62 * (1 - .75 * rpm), .9 + .85 * rpm); to(hi, k * .75 * Math.min(1, rpm * 1.5) * (gas ? 1 : .55), .6 + .78 * rpm); } else { to(lo, k * .5 * Math.max(0, 1 - rpm * 1.7), .92 + 1.1 * rpm); to(hi, k * .42 * clamp((rpm - .12) * 1.8) * (gas ? 1 : .5), .55 + .8 * rpm); to(tr, k * .4 * clamp(s * 1.4), .55 + .75 * s); } },
    rev() { flare = 1; }, bang(k = 1) { if (dead || pop > 0) return; pop = .7; play('v8_bang', {vol: .55 * vol * k, rate: .9 + .2 * R()}); },
    off() { if (!on) return; on = false; if (v8) e.bang(); e.set(0, false); }, on() { if (on || dead) return; on = true; flare = 1; play(v8 ? 'v8_start' : 'sn_start', {vol: .5 * vol}); },
    stop(f = .35) { if (dead) return; dead = true; for (const h of [lo, hi, tr]) h?.stop(f); }};
  e.set(0, false); return e;
}
export const crankUp = (kind, vol = .7) => play(kind === 'v8' ? 'v8_start' : 'sn_start', {vol});
// a sled or a truck pulling up from far off: roars in, settles down, idles for a while. Hold on to what it gives you and stop it
export async function pullUp(kind, secs = 2.2, vol = .8) { const m = await motor(kind, {vol}); let t = 0; const {ticks} = await import('./world.js'), f = dt => { t += dt; const k = Math.min(1, t / secs); m.set(.85 * (1 - k) ** .8, k < .8, dt, .25 + .75 * k); }; ticks.add(f); return {stop(s) { ticks.delete(f); m.stop(s ?? .6); }}; }
