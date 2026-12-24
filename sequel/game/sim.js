/* The fishing itself: no drawing, no sound. main.js and the balance test (tools/balance.mjs) both run this.
   Depths are feet below the ice. Input each step: {want: depth your hand asks for, reel: holding, set: flicked} */
export let BOTTOM = 19; export const setBottom = d => { BOTTOM = d; };
export const SPECIES = {
  bluegill: {n: 'Bluegill', pts: [1, 4], len: [4, 10.5], lb: [.1, 1.1], pull: [.22, .5], like: [.7, 4.5], scare: 9.5, at: [.45, .85], see: 4.5, big: 0},
  perch: {n: 'Perch', pts: [1, 5], len: [5, 14], lb: [.1, 1.6], pull: [.22, .6], like: [.7, 5], scare: 10.5, at: [.84, .985], see: 4.5, big: 0},
  crappie: {n: 'Crappie', pts: [2, 6], len: [6, 15.5], lb: [.2, 2.2], pull: [.25, .7], like: [.25, 3], scare: 7.5, at: [.3, .7], see: 5, big: 0},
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
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const mix = (r, k) => r[0] + (r[1] - r[0]) * k, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// a run that will really pop the line if you keep reeling (little ones just wiggle)
export const letGo = q => q.run > 0 && (q.s.big > 0 || .16 + q.F * (.32 + .68 * q.stam) / q.hold * 2.9 > 1.1);

export class Fishing {
  constructor({bait = 'spike', rod = 'reliable', drunk = 0, fun = 0, halluc = 0, spot = {}, buff = null, rand = Math.random, secs = 90} = {}) {
    Object.assign(this, {spot, buff: buff || {}, bait, rod, drunk, fun, halluc, r: rand, left: secs, t: 0, lure: 0, v: 0, act: 0, recent: 0, fish: [], fight: null, bite: null, busy: 0, busyWhy: '', ev: [], next: .6, ghost: 3, jerk: 0, dir: 0, go: 0, wob: rand() * 99, odd: 0, tease: 5});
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
      this.wob += dt; const w = this.wob, sway = D * D * (1 + 2.6 * D) * (1.5 * Math.sin(w * 1.7) + .9 * Math.sin(w * 2.9 + 1)) + this.jerk * 2.4 * Math.sin(w * 31), goal = clamp(inp.want + sway, 0, BOTTOM);
      const old = this.lure, k = 1 - Math.exp(-dt / (.05 + .16 * D)); let d = (goal - old) * k; d = clamp(d, -26 * dt, B.sink * 1.55 * dt); this.lure = clamp(old + d, 0, BOTTOM - .15);
      this.v = (this.lure - old) / dt; const sg = Math.sign(this.v); this.go = sg && sg !== this.dir ? 0 : this.go + Math.abs(this.v) * dt; this.dir = sg || this.dir; this.act += (Math.abs(this.v) * (this.go > 2.6 ? .3 : 1) - this.act) * (1 - Math.exp(-dt / .38)); this.recent += (this.act - this.recent) * (1 - Math.exp(-dt / 1.5));
    }
    // ---- who is down there ----
    const small = RODS[this.rod].small, p = this.pick(); this.next -= dt * p.sum / 1 * (this.fight ? .5 : 1);
    if (this.next <= 0) { this.spawn(); this.next = -Math.log(1 - this.r() * .95) * 60 / B.rate * 1.25; if (this.fish.length > 5) this.next += 2; }
    if ((this.tease -= dt) <= 0) { this.tease = 3.5 + this.r() * 6; if (this.fish.length < 2) { const k = this.r() < .6 ? 'perch' : 'crappie'; this.add(k, this.r() < .3 ? {size: this.r() * .3} : {shy: 1, life: 7 + this.r() * 6}); } }   // some only sniff, some are real but tiny
    if (this.halluc > .05 && (this.ghost -= dt) <= 0) { this.ghost = (9 - 6.5 * this.halluc) * (.6 + this.r() * .8); this.add(this.r() < .5 ? 'muskie' : 'pike', {fake: 1, size: .5 + this.r() * .5, life: 5 + this.r() * 5, i: .7}); }
    for (const f of this.fish) {
      const s = SPECIES[f.k]; f.age += dt; f.life -= dt; f.x = clamp(f.x - dt * (f.life > 1.5 ? .8 : -.9), f.life > 1.5 ? .08 : 0, 1.2);
      const gap = this.lure - f.y, near = Math.abs(gap) < s.see && this.lure > 1.5 && this.busy <= 0 && !this.fight;
      if (near && !f.fake) {
        const a = this.act, [lo, hi] = s.like; let g = 0;
        if (a > s.scare) { f.i -= dt * 1.5; if (!f.spook && this.r() < dt * .8) { f.life = Math.min(f.life, 1.2); f.spook = 1; this.emit('spook'); } }
        else if (a > hi) g = -.2; else if (a >= lo) g = s.big > 1 ? .2 : s.big ? .26 : .29 * RODS[this.rod].keen; else g = s.pause && this.recent > .9 ? .4 : -.07;
        if (s.pause && a < .5 && this.recent > .8) g = .4; if (s.chase && this.v < -.8 && a < hi) g += .16;
        if (gap > .8) g *= .55; if (g > 0) g *= 1 - .8 * D * D;                                               // they like it just over their heads
        f.i = clamp(f.i + g * dt, 0, f.shy ? .7 : 1); if (f.shy && f.i >= .7 && !f.gone) { f.gone = 1; f.life = Math.min(f.life, 1.6); this.emit('sniff'); } if (f.i > .5 && !f.spook && !f.gone) f.life = Math.max(f.life, 2.5);
      } else if (f.fake) f.i = .7 + .3 * Math.sin(f.age * 3); else f.i = Math.max(.1, f.i - .05 * dt);
      f.ph += dt; const goal = near && f.i > .3 && !f.shy ? this.lure + .35 : f.home + .8 * Math.sin(f.ph * .8), sp = (.8 + 4.2 * f.i) * (1 + s.big * .35); f.y = clamp(f.y + clamp(goal - f.y, -sp * dt, sp * dt), 1, BOTTOM - .2);
    }
    this.fish = this.fish.filter(f => f.life > 0);
    // ---- bites ----
    if (!this.fight && !this.bite && this.busy <= 0) {
      for (const f of this.fish) if (!f.fake && !f.shy && f.i > .97 && Math.abs(this.lure - f.y) < 1.1 && this.r() < dt * 2.4) {
        let k = f.k; if (this.odd < 2 && this.r() < .034 * (this.spot.odd ?? 1)) { k = ['eelpout', 'eelpout', 'bass', 'bass', 'boot', 'rod', 'tangle'][this.r() * 7 | 0]; this.odd++; f.k = k; }
        this.bite = {f, t: 0, nib: this.r() < .55 ? .35 + this.r() * .55 : .12, win: 1.1 - .25 * D - .4 * D * D, hot: false}; this.emit('nibble'); break;
      }
    }
    if (this.bite) {
      const b = this.bite; b.t += dt;
      if (!b.hot && b.t > b.nib) { b.hot = true; this.emit('bite', {big: SPECIES[b.f.k].big}); }
      if (inp.set) { if (b.hot) this.hook(b.f); else if (b.t > .3 + (inp.late || 0)) { this.emit('early'); b.f.i = .35; this.bite = null; } }
      else if (b.hot && b.t > b.nib + b.win + (inp.late || 0)) { b.f.i = .3; this.bite = null; if (this.r() < .3) { this.emit('stolen'); this.busy = 2.2; this.busyWhy = 'bait'; } else this.emit('miss'); }
    }
    if (this.fight) this.pull(dt, inp);
  }
  hook(f) {
    const s = SPECIES[f.k], rod = RODS[this.rod]; this.fish = this.fish.filter(g => g !== f); this.bite = null; for (const g of this.fish) g.i *= .5;
    this.fight = {k: f.k, size: f.size, d: Math.max(3, this.lure), max: this.lure, F: mix(s.pull, f.size), stam: 1, ten: .3, over: 0, slack: 0, run: 0, calm: .7 + this.r(), runs: 0, last: false, t: 0, hold: rod.hold * (this.buff.hold ?? 1), s};
    this.emit('hook', {fish: f.k, size: f.size, big: s.big, pull: this.fight.F / this.fight.hold});
  }
  pull(dt, inp) {
    const q = this.fight, big = q.s.big, D = this.drunk; q.t += dt;
    if (q.s.junk) q.run = 0;
    else if (q.run > 0) { q.run -= dt; if (q.run <= 0) { q.calm = (big ? 1.5 : 1.2) + this.r() * 1.6 + (1 - q.stam) * 1.2; this.emit('tired'); } }
    else if ((q.calm -= dt) <= 0) { q.run = big > 1 ? 1.1 + this.r() * 1.3 : big ? .75 + this.r() * .8 : .25 + this.r() * .3; q.runs++; this.emit('run', {big}); }
    if (big && !q.last && q.d < 4.5 && q.stam > .2) { q.last = true; q.run = big > 1 ? 1.7 : 1; this.emit('run', {big, last: 1}); }     // sees the light and goes nuts
    const st = .32 + .68 * q.stam, F = q.F * st, load = F / q.hold, run = q.run > 0;
    const goal = (inp.reel ? .16 + load * (run ? 2.9 : .95) : run ? Math.min(.8, .2 + load * .5) : .07) + this.jerk * .5 + (.08 * D + .3 * D * D * D) * Math.sin(this.t * 5) * (inp.reel ? 1 : 0);
    q.ten += (goal - q.ten) * (1 - Math.exp(-dt / (goal > q.ten ? .34 : .24)));
    if (inp.reel) q.d -= dt * (run ? 1.2 : 7.6 / (1 + 1.5 * F ** .75)) * RODS[this.rod].reel; else if (run) q.d = Math.min(BOTTOM, q.d + dt * (1.4 + 1.5 * big)); else q.d += dt * .25;
    q.stam = Math.max(0, q.stam - dt * ((run ? .1 : .03) + .1 * Math.min(1, q.ten)) / (big > 1 ? 1.5 : big ? .85 : .4));
    q.over = q.ten > 1 ? q.over + dt * (q.ten > 1.5 ? 2 : 1) : Math.max(0, q.over - dt * 1.5); q.slack = q.ten < .13 ? q.slack + dt : 0;
    if (q.over > .42) { this.fight = null; this.emit('snap', {fish: q.k, size: q.size}); this.lure = 0; this.busy = 5; this.busyWhy = 'tie'; return; }
    if (q.slack > 3.2 && !q.s.junk && this.r() < dt * .8) { this.fight = null; this.emit('slack', {fish: q.k, size: q.size}); return; }
    if (q.d <= 0) { this.fight = null; this.lure = 0; const s = q.s, pts = Math.round(mix(s.pts, q.size)), len = mix(s.len, q.size), lb = s.lb[0] + (s.lb[1] - s.lb[0]) * q.size ** 1.6; this.emit('catch', {fish: q.k, size: q.size, pts, len: Math.round(len * 4) / 4, lb: Math.round(lb * 10) / 10, big: s.big, junk: !!s.junk}); }
  }
}
