/* The fishing itself: no drawing, no sound. main.js and the balance test (tools/balance.mjs) both run this.
   Depths are feet below the ice. Input each step: {want: depth your hand asks for, reel: holding, set: flicked} */
export let BOTTOM = 19; export const setBottom = d => { BOTTOM = d; };
export const SPECIES = {
  bluegill: {n: 'Bluegill', pts: [1, 4], len: [4, 10.5], lb: [.1, 1.1], pull: [.22, .5], like: [.7, 4.5], scare: 9.5, at: [.45, .85], see: 4.5, big: 0},
  perch: {n: 'Perch', pts: [1, 5], len: [5, 14], lb: [.1, 1.6], pull: [.22, .6], like: [.7, 5], scare: 10.5, at: [.84, .985], see: 4.5, big: 0},
  crappie: {n: 'Crappie', pts: [2, 6], len: [6, 15.5], lb: [.2, 2.2], pull: [.25, .7], like: [.2, 2.2], scare: 7, at: [.3, .7], see: 5, big: 0},
  walleye: {n: 'Walleye', pts: [8, 20], len: [14, 31], lb: [1, 11], pull: [1.5, 3.9], like: [.8, 5], scare: 10.5, at: [.8, .97], see: 6, big: 1, pause: 1},
  pike: {n: 'Northern pike', pts: [10, 25], len: [18, 42], lb: [1.8, 21], pull: [2, 5], like: [1.6, 9], scare: 16, at: [.35, .9], see: 8, big: 1, chase: 1},
  muskie: {n: 'Muskie', pts: [40, 75], len: [34, 55], lb: [11, 48], pull: [5.2, 9.5], like: [1.8, 10], scare: 18, at: [.25, .8], see: 9, big: 2, chase: 1},
  eelpout: {n: 'Eelpout', pts: [3, 7], len: [14, 29], lb: [1, 8], pull: [1, 2], like: [.3, 6], scare: 15, at: [.93, .99], see: 5, big: 0, odd: 1},
  bass: {n: 'Largemouth bass', pts: [7, 12], len: [11, 21], lb: [1, 6.5], pull: [1.2, 2.4], like: [.8, 6], scare: 12, at: [.5, .9], see: 6, big: 1, odd: 1},
  boot: {n: 'An old boot', pts: [0, 0], len: [12, 12], lb: [3, 3], pull: [.7, .7], like: [0, 99], scare: 99, at: [.97, .99], see: 5, big: 0, odd: 1, junk: 1},
  rod: {n: "Somebody's lost rod", pts: [0, 0], len: [28, 28], lb: [1, 1], pull: [.4, .4], like: [0, 99], scare: 99, at: [.97, .99], see: 5, big: 0, odd: 1, junk: 1},
  tangle: {n: "Your buddy's line", pts: [0, 0], len: [0, 0], lb: [0, 0], pull: [1.6, 1.6], like: [0, 99], scare: 99, at: [.5, .8], see: 5, big: 0, odd: 1, junk: 1}};
// how many come by a minute, and what they are
export const BAIT = {
  spike: {n: 'Spike', rate: 19, sink: 7.5, size: -.06, mix: {bluegill: .44, perch: .32, crappie: .219, walleye: .013, pike: .007, muskie: .001}},
  waxy: {n: 'Waxy', rate: 15.5, sink: 7.8, size: .06, mix: {bluegill: .38, perch: .31, crappie: .276, walleye: .021, pike: .011, muskie: .002}},
  small: {n: 'Small minnow', rate: 7.4, sink: 8.5, size: .06, mix: {bluegill: .11, perch: .35, crappie: .366, walleye: .115, pike: .052, muskie: .0067}},
  medium: {n: 'Medium minnow', rate: 3.7, sink: 9.5, size: .02, mix: {bluegill: .02, perch: .245, crappie: .21, walleye: .30, pike: .20, muskie: .025}},
  big: {n: 'Big minnow', rate: 2.0, sink: 10.5, size: .16, mix: {bluegill: .005, perch: .065, crappie: .03, walleye: .36, pike: .44, muskie: .10}}};
export const RODS = {
  noodle: {n: 'The Noodle', line: '2 lb', hold: 2.3, small: 1.42, big: 1.05, keen: 1.35, reel: 1.05},
  reliable: {n: 'Old Reliable', line: '6 lb', hold: 5.4, small: 1, big: 1, keen: 1, reel: 1},
  meat: {n: 'The Meat Stick', line: '15 lb', hold: 14, small: .5, big: .95, keen: .6, reel: 1.05}};
// what he's swallowed only shows up once he's drunk enough to see it
export const seeing = p => { const h = Math.min(1, p.hal), k = Math.max(0, Math.min(1, (p.drunk - 35) / 35)); return h * Math.max(k, h >= .9 ? .75 : h >= .6 ? .35 : 0); };
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const mix = (r, k) => r[0] + (r[1] - r[0]) * k, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// a run that will really pop the line if you keep reeling (little ones just wiggle)
export const letGo = q => false;

const WAY = {pike: 'dart', perch: 'sink', crappie: 'float', walleye: 'smooth', bluegill: 'smooth', catfish: 'sink', burbot: 'sink', laker: 'sink'};
export class Fishing {
  constructor({bait = 'spike', rod = 'reliable', drunk = 0, fun = 0, halluc = 0, spot = {}, buff = null, rand = Math.random, secs = 90, hard = false} = {}) {
    Object.assign(this, {hard, spot, buff: buff || {}, bait, rod, drunk, fun, halluc, r: rand, left: secs, t: 0, lure: 0, v: 0, act: 0, recent: 0, fish: [], fight: null, bite: null, busy: 0, busyWhy: '', ev: [], next: .6, ghost: 3, jerk: 0, dir: 0, go: 0, wob: rand() * 99, odd: 0, tease: 5});
    this.hot = .2 + rand() * .6;
  }
  emit(k, o = {}) { this.ev.push({k, ...o}); }
  events() { const e = this.ev; this.ev = []; return e; }
  // ---- choosing what swims by ----
  pick() {
    const m = BAIT[this.bait].mix, rod = RODS[this.rod], w = {}; let sum = 0;
    for (const k in m) sum += w[k] = m[k] * (this.spot.mix?.[k] ?? 1) * (this.spot.rate ?? 1) * (this.buff.mix?.[k] ?? 1) * (this.buff.rate ?? 1) * (SPECIES[k].big ? rod.big * (1 + this.fun * (SPECIES[k].big > 1 ? .75 : .55)) : rod.small);
    return {w, sum};
  }
  spawn() {
    const {w, sum} = this.pick(); let x = this.r() * sum, k; for (k in w) if ((x -= w[k]) <= 0) break;
    this.add(k); if (!SPECIES[k].big && this.r() < .4) this.add(k);          // panfish like company
  }
  add(k, o = {}) {
    const s = SPECIES[k], size = clamp(this.r() ** (1.55 - .5 * this.fun) + (BAIT[this.bait].size + (this.spot.size ?? 0)) * this.r() * 1.6), y = BOTTOM * clamp(mix(s.at, this.r()), .1, .985);
    const f = {k, size, y, home: y, i: .12 + .15 * this.r(), x: 1, side: this.r() < .5 ? -1 : 1, life: 13 + this.r() * 13 + s.big * 5, ph: this.r() * 9, age: 0, ...o}; this.fish.push(f); return f;
  }
  distract(sec, why) { this.busy = Math.max(this.busy, sec); this.busyWhy = why; this.bite = null; if (!this.fight) this.lure = 0; for (const f of this.fish) f.i *= .4; }
  jolt(a) { this.jerk = Math.max(this.jerk, a); }                              // a belly laugh, a burp, a phone buzzing
  step(dt, inp) {
    this.t += dt; if (!this.fight || this.left > 0) this.left = Math.max(0, this.left - dt);
    const D = this.drunk, B = BAIT[this.bait];
    this.jerk = Math.max(this.buff.shake && !this.fight ? .1 : 0, this.jerk - dt * 1.6);
    if (this.busy > 0 && !this.fight) { this.busy -= dt; this.lure = 0; this.v = 0; this.act *= .9; if (this.busy <= 0) this.emit('ready', {why: this.busyWhy}); }
    // ---- your hand: a little late and a little wobbly when you have had a few ----
    if (!this.fight && this.busy <= 0) {
      this.wob += dt; const w = this.wob, sway = 1.5 * Math.max(0, D - .08) * (.7 + 1.3 * D) * (1.5 * Math.sin(w * 1.7) + .9 * Math.sin(w * 2.9 + 1)) + this.jerk * 2.4 * Math.sin(w * 31), goal = clamp(inp.want + sway, 0, BOTTOM);
      const old = this.lure, k = 1 - Math.exp(-dt / (.05 + .2 * D)); let d = (goal - old) * k; d = clamp(d, -26 * dt, B.sink * 1.55 * dt); this.lure = clamp(old + d, 0, BOTTOM - .15);
      this.v = (this.lure - old) / dt; const sg = Math.sign(this.v); this.go = sg && sg !== this.dir ? 0 : this.go + Math.abs(this.v) * dt; this.dir = sg || this.dir; this.act += (Math.abs(this.v) * (this.go > 2.6 ? .3 : 1) - this.act) * (1 - Math.exp(-dt / .38)); this.recent += (this.act - this.recent) * (1 - Math.exp(-dt / 1.5));
    }
    // ---- who is down there ----
    const small = RODS[this.rod].small, p = this.pick(); this.next -= dt * p.sum / 1 * (this.fight ? .5 : 1);
    if (this.next <= 0) { this.spawn(); this.next = -Math.log(1 - this.r() * .95) * 60 / B.rate * 1.08; if (this.fish.length > 5) this.next += 2; }
    if ((this.tease -= dt) <= 0) { this.tease = 3.5 + this.r() * 6; if (this.fish.length < 2) { const k = this.r() < .6 ? 'perch' : 'crappie'; this.add(k, this.r() < .3 ? {size: this.r() * .3} : {shy: 1, life: 7 + this.r() * 6}); } }   // some only sniff, some are real but tiny
    if (this.halluc > .05 && (this.ghost -= dt) <= 0) { this.ghost = (9 - 6.5 * this.halluc) * (.6 + this.r() * .8); this.add(this.r() < .5 ? 'muskie' : 'pike', {fake: 1, size: .5 + this.r() * .5, life: 5 + this.r() * 5, i: .7}); }
    for (const f of this.fish) {
      const s = SPECIES[f.k]; f.age += dt; f.life -= dt; f.x = clamp(f.x - dt * (f.life > 1.5 ? .8 : -.9), f.life > 1.5 ? .08 : 0, 1.2);
      const gap = this.lure - f.y, near = Math.abs(gap) < s.see && this.lure > 1.5 && this.busy <= 0 && !this.fight;
      if (near && !f.fake) {
        const a = this.act, [lo, hi] = s.like; let g = 0;
        if (a > s.scare) { f.i -= dt * 1.5; if (!f.spook && this.r() < dt * .8) { f.life = Math.min(f.life, 1.2); f.spook = 1; this.emit('spook'); } }
        else if (a > hi) g = -.2; else if (a >= lo) g = s.big > 1 ? .2 : s.big ? .26 : .5 * RODS[this.rod].keen; else g = s.pause && this.recent > .9 ? .4 : -.07;
        if (s.pause && a < .5 && this.recent > .8) g = .4; if (s.chase && this.v < -.8 && a < hi) g += .16;
        if (gap > .8) g *= .55; if (g > 0) g *= 1 - .8 * D * D;                                               // they like it just over their heads
        f.good = g > .1; f.i = clamp(f.i + g * dt, 0, f.shy ? .7 : 1); if (f.shy && f.i >= .7 && !f.gone) { f.gone = 1; f.life = Math.min(f.life, 1.6); this.emit('sniff'); } if (f.i > .5 && !f.spook && !f.gone) f.life = Math.max(f.life, 2.5);
      } else if (f.fake) f.i = .7 + .3 * Math.sin(f.age * 3); else f.i = Math.max(.1, f.i - .05 * dt);
      f.ph += dt; const goal = near && f.i > .3 && !f.shy ? this.lure + .35 : f.home + .8 * Math.sin(f.ph * .8), sp = (.8 + 4.2 * f.i) * (1 + s.big * .35); f.y = clamp(f.y + clamp(goal - f.y, -sp * dt, sp * dt), 1, BOTTOM - .2);
    }
    this.fish = this.fish.filter(f => f.life > 0);
    // ---- bites ----
    if (!this.fight && !this.bite && this.busy <= 0) {
      for (const f of this.fish) if (!f.fake && !f.shy && f.i > .97 && Math.abs(this.lure - f.y) < 1.1 && this.r() < dt * 2.4) {
        let k = f.k; if (this.odd < 2 && this.r() < .034 * (this.spot.odd ?? 1)) { k = ['eelpout', 'eelpout', 'bass', 'bass', 'boot', 'rod', 'tangle'][this.r() * 7 | 0]; this.odd++; f.k = k; }
        this.bite = this.tempt(f); this.emit('nibble'); break;
      }
    }
    if (this.bite) {
      const b = this.bite, e = b.q[b.k], late = inp.late || 0; b.t += dt; b.u += dt; const top = e.up + e.hold, end = top + (e.red ? b.win : 0);
      b.heat = b.u < e.up ? e.pk * b.u / e.up : b.u < top ? e.pk : e.red && b.u < end ? 1 : Math.max(0, e.pk * (1 - (b.u - end) / .28));
      if (!b.hot && e.red && b.u >= top) { b.hot = true; this.emit('bite', {big: SPECIES[b.f.k].big}); }
      if (inp.set) { if (b.hot) this.hook(b.f); else if (b.t > .3 + late) { this.emit('early'); b.f.i = .15; b.f.life = Math.min(b.f.life, 1.3); b.f.spook = 1; this.bite = null; } }
      else if (e.red) { if (b.u > end + .06 + late) { b.f.i = .3; this.bite = null; if (this.r() < .3) { this.emit('stolen'); this.busy = 2.2; this.busyWhy = 'bait'; } else this.emit('miss'); } }
      else if (b.u > end + .28 + e.gap) { b.k++; b.u = 0; this.emit('bump'); }
    }
    if (this.fight) this.pull(dt, inp);
  }
  // He bumps it. Every bump goes green, then yellow, and most of them quit right there. One goes all the way to red: that's the one.
  tempt(f) {
    const s = SPECIES[f.k], D = this.drunk, r = this.r, n = s.big > 1 ? 2 + (r() * 3 | 0) : s.big ? 1 + (r() * 3 | 0) : r() < .25 ? 0 : r() < .6 ? 1 : 2, q = [];
    for (let i = 0; i <= n; i++) q.push({up: .34 + .2 * r(), hold: .06 + .26 * r(), pk: .6 + .14 * r(), gap: .18 + .4 * r(), red: i === n});
    return {f, t: 0, u: 0, k: 0, q, heat: 0, win: (.68 - .16 * D - .14 * D * D - (s.big ? .05 : 0)) * (this.hard ? .85 : 1), hot: false};
  }
  hook(f) {
    const s = SPECIES[f.k], rod = RODS[this.rod]; this.fish = this.fish.filter(g => g !== f); this.bite = null; for (const g of this.fish) g.i *= .5;
    this.fight = {k: f.k, size: f.size, d: Math.max(3, this.lure), max: this.lure, F: mix(s.pull, f.size), stam: 1, ten: .3, over: 0, slack: 0, run: 0, calm: .7 + this.r(), runs: 0, last: false, t: 0, hold: rod.hold * (this.buff.hold ?? 1), s};
    this.emit('hook', {fish: f.k, size: f.size, big: s.big, pull: this.fight.F / this.fight.hold});
  }
  // How each one fights: darts all over, glides, dives for the bottom, floats up, or a bit of everything.
  // Landing him: he swims up and down the bar, hold to float the green up, let go and it sinks. Keep him in the green and he comes in; lose him and he works loose.
  // fp = where he is, zp = middle of the green, zh = half its height (all 0 top .. 1 bottom), stam = how much of him is left to land (0 = got him, 1 = gone)
  pull(dt, inp) {
    const q = this.fight, big = q.s.big, D = this.drunk, junk = q.s.junk; q.t += dt;
    if (q.fp == null) { q.load = q.F / q.hold; q.fp = q.goal = .55; q.zp = .62; q.fv = q.zv = 0; q.stam = .66; q.turn = .9; q.zh = Math.max(.115, .225 - .09 * q.load) * (1 - .22 * D) + Math.min(.05, (inp.late || 0) * .2); if (this.hard) q.zh *= .88; }
    if (q.t < .7) return;   // a beat to see what just happened
    if (!junk && (q.turn -= dt) <= 0) { const way = WAY[q.k] || 'mix', wild = big && this.r() < (way === 'dart' ? .42 : way === 'smooth' ? .14 : big > 1 ? .38 : .26), amp = wild ? .55 : [.2, .32, .4][big]; let g = q.fp + (this.r() * 2 - 1 + (way === 'sink' ? .45 : way === 'float' ? -.45 : 0)) * amp; if (g < .08 || g > .92) g = q.fp - (g - q.fp); q.goal = Math.min(.93, Math.max(.07, g)); q.turn = (wild ? .55 : .8) + this.r() * [1.3, .9, .7][big]; q.run = wild ? .7 : 0; if (wild) { q.runs++; this.emit('run', {big}); } }
    if (big && !q.last && q.stam < .22 && q.t > 2) { q.last = true; q.goal = q.fp > .5 ? .12 : .9; q.turn = 1; q.run = .9; this.emit('run', {big, last: 1}); }     // sees the light and goes nuts
    q.run = Math.max(0, q.run - dt); const k = q.run > 0 ? 9 : 5; q.fv += ((q.goal - q.fp) * k - q.fv * 4.2) * dt * (1 + .25 * big); q.fp = Math.min(.96, Math.max(.04, q.fp + q.fv * dt));
    q.zv += ((inp.reel ? -1.75 : 1.65) + this.jerk * .3 + 1.1 * D * D * Math.sin(this.t * 3.1)) * dt * (q.in ? .7 : 1); q.zv *= 1 - dt * .7; q.zv = Math.min(1.1, Math.max(-1.1, q.zv)); q.zp += q.zv * dt; const e = this.hard ? .03 : q.zh; if (q.zp > 1 - e) { q.zp = 1 - e; q.zv *= -.45; } if (q.zp < e) { q.zp = e; q.zv *= -.3; }
    q.in = Math.abs(q.fp - q.zp) < q.zh + .025; q.off = q.in ? 0 : Math.sign(q.fp - q.zp);
    q.stam += dt * (1 + q.t / 18) * (q.in ? -[.3, .15, .11][big] * RODS[this.rod].reel : q.t < 1.1 ? 0 : [.11, .13, .105][big] * (this.fish.length < 3 ? .65 : 1)); q.ten += ((q.in ? .5 + .35 * Math.min(1, q.load) : .3) + (q.run > 0 ? .25 : 0) - q.ten) * Math.min(1, dt * 6); q.d = Math.max(0, q.max0 ??= Math.max(4, q.max)) * Math.max(0, q.stam);
    if (q.stam >= 1) { this.fight = null; const why = q.load > .3 ? 'snap' : 'slack'; this.emit(why, {fish: q.k, size: q.size}); if (why === 'snap') { this.lure = 0; this.busy = 4; this.busyWhy = 'tie'; } return; }
    if (q.stam <= 0) { this.fight = null; this.lure = 0; const s = q.s, pts = Math.round(mix(s.pts, q.size)), len = mix(s.len, q.size), lb = s.lb[0] + (s.lb[1] - s.lb[0]) * q.size ** 1.6; this.emit('catch', {fish: q.k, size: q.size, pts, len: Math.round(len * 4) / 4, lb: Math.round(lb * 10) / 10, big: s.big, junk: !!s.junk}); }
  }
}
