// The Vexilar: a tall zoomed strip you fish with, and the round dial spinning beside it like the real one.
import {BOTTOM, SPECIES, letGo} from './sim.js';
const c = i => i > .8 ? '#ff2f1f' : i > .5 ? '#ff9a1a' : '#3df06a';
// Fish on: the same strip turns into him against your green. Float it with the button, keep him in it, fill the meter.
function drawReel(x, W, H, q, o) {
  const t = performance.now() / 1000, L = 25, top = 8, bh = H - 16, cw = W - L - 7, Y = v => top + v * bh, k = 1 - q.stam, big = q.s.big, zt = Y(q.zp - q.zh), zh = q.zh * 2 * bh, sx = L + 2, on = q.in; x.clearRect(0, 0, W, H);
  const w = x.createLinearGradient(0, 0, 0, H); w.addColorStop(0, '#0f4a63'); w.addColorStop(1, '#041722'); x.fillStyle = w; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(190,235,255,.13)'; for (let i = 0; i < 7; i++) { const y = H - ((t * (26 + i * 7) + i * 97) % (H + 20)); x.beginPath(); x.arc(L + 8 + (i * 37) % Math.max(10, cw - 14), y, 2 + i % 3, 0, 7); x.fill(); }
  x.fillStyle = on ? 'rgba(92,255,120,.5)' : 'rgba(120,200,130,.3)'; x.strokeStyle = on ? '#b8ff9a' : '#6fae78'; x.lineWidth = 3; x.beginPath(); x.roundRect ? x.roundRect(sx, zt, cw, zh, 9) : x.rect(sx, zt, cw, zh); x.fill(); x.stroke(); if (on) { x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(sx + 6, zt + 5, cw - 12, 4); }
  const im = o.pic, s = Math.min(cw * (.72 + .07 * big), zh * 1.75), y = Y(q.fp), sh = on ? 0 : 2.2 * Math.sin(t * 40); x.save(); x.translate(sx + cw / 2 + sh, y); x.rotate(Math.max(-.7, Math.min(.7, q.fv * .9)) + .07 * Math.sin(t * 11)); if (im) { x.filter = on ? 'brightness(1.25)' : 'brightness(1.1) saturate(.8)'; x.drawImage(im, -s / 2, -s * .3125, s, s * .625); x.filter = 'none'; } else { x.fillStyle = '#ffb21a'; x.beginPath(); x.ellipse(0, 0, s * .36, s * .15, 0, 0, 7); x.fill(); } x.restore();
  meter(x, W, H, q, k, top, bh, t);
}
// Hard: no picture, no green box. He's the fat red bar, your lure is the yellow line. Stay on him.
function drawRed(x, W, H, q, o) {
  const t = performance.now() / 1000, L = 26, top = 8, bh = H - 16, cw = W - L - 6, Y = v => top + v * bh, k = 1 - q.stam, on = q.in, fl = .85 + .15 * Math.sin(t * 38); x.clearRect(0, 0, W, H); x.fillStyle = '#05080a'; x.fillRect(0, 0, W, H);
  for (let d = 0; d <= BOTTOM; d += 4) { x.fillStyle = 'rgba(120,150,170,.17)'; x.fillRect(L, Y(d / BOTTOM), cw, 1); } for (const [v, h, c] of [[.012, 6, '#ff2f1f'], [.988, 8, '#ff2f1f'], [.955, 3, '#ff9a1a']]) { x.globalAlpha = .55 * fl; x.fillStyle = c; x.fillRect(L, Y(v) - h / 2, cw, h); }
  const y = Y(q.fp), h = q.zh * 2 * bh; x.globalAlpha = .2; x.fillStyle = '#ff2f1f'; x.fillRect(L - 3, y - h / 2 - 5, cw + 6, h + 10); x.globalAlpha = (on ? .95 : .6) * fl; x.fillRect(L, y - h / 2, cw, h); x.globalAlpha = (on ? .8 : .35) * fl; x.fillStyle = '#ff9a1a'; x.fillRect(L, y - h / 2, cw, 5); x.fillRect(L, y + h / 2 - 5, cw, 5); x.globalAlpha = 1;
  const l = Y(q.zp); x.fillStyle = '#000'; x.fillRect(L - 2, l - 5, cw + 4, 10); x.fillStyle = on ? '#fff27a' : '#ffd23a'; x.fillRect(L, l - 3, cw, 6); x.fillStyle = '#fff'; for (const [a, b] of [[L + cw + 6, -11], [L - 6, 11]]) { x.beginPath(); x.moveTo(a, l - 7); x.lineTo(a + b, l); x.lineTo(a, l + 7); x.fill(); }
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; const say = (s, y, z, c) => { x.font = `400 ${z}px "Alfa Slab One",Impact`; x.lineWidth = z * .3; x.strokeStyle = '#000'; x.strokeText(s, L + cw / 2, y); x.fillStyle = c; x.fillText(s, L + cw / 2, y); };
  if (o.teach && q.t > .8) { const up = q.fp < q.zp, z = Math.min(20, cw / 5); say('FISH', y + (up ? -h / 4 : h / 4), z, '#fff'); say('YOU', l + (up ? 17 : -17), z, '#ffe45a'); }
  if (!on && q.t > .8) { const up = q.off < 0, b = 5 * Math.sin(t * 12); say(up ? '▲' : '▼', l + (up ? -24 - b : 24 + b), 26, '#fff'); }
  meter(x, W, H, q, k, top, bh, t);
}
// how close he is to being on the ice, and the FISH ON! flash
function meter(x, W, H, q, k, top, bh, t) {
  const col = k > .6 ? '#5cff6a' : k > .28 ? '#ffd23a' : '#ff4a2f'; x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(5, top, 14, bh); x.fillStyle = col; x.fillRect(5, top + bh * (1 - k), 14, bh * k); x.strokeStyle = '#f3dfb4'; x.lineWidth = 2; x.strokeRect(5, top, 14, bh);
  if (q.t < 1) { const a = Math.min(1, (1 - q.t) * 3), z = Math.min(64, W / 2.9) * (1 + .5 * Math.max(0, .25 - q.t) * 4); x.globalAlpha = Math.max(0, .75 - q.t * 1.6); x.fillStyle = '#fff6c8'; x.fillRect(0, 0, W, H); x.globalAlpha = a; x.font = `400 ${z}px "Alfa Slab One",Impact`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = z * .26; x.strokeStyle = '#000'; x.fillStyle = '#ffd23a'; for (const [s, d] of [['FISH', -.5], ['ON!', .5]]) { x.strokeText(s, W / 2, H * .3 + d * z); x.fillText(s, W / 2, H * .3 + d * z); } x.globalAlpha = 1; }
  if (k < .22 && q.t > 1.2) { const p = .5 + .5 * Math.sin(t * 18); x.strokeStyle = '#ff2f1f'; x.globalAlpha = .4 + .6 * p; x.lineWidth = 9; x.strokeRect(4, 4, W - 8, H - 8); x.globalAlpha = 1; }
}
export function drawVex(x, W, H, g, o = {}) {
  if (g?.fight && !o.off && g.fight.fp != null) return (g.hard ? drawRed : drawReel)(x, W, H, g.fight, o);
  const t = performance.now() / 1000, dial = o.dial, wide = W > H * .8; x.clearRect(0, 0, W, H);
  const L = 26, top = 8, bh = H - top - 8, Y = d => top + d / BOTTOM * bh, cw = W - L - 6;
  x.fillStyle = '#05080a'; x.fillRect(0, 0, W, H); x.font = '700 12px "Barlow Condensed",sans-serif'; x.textAlign = 'right'; x.textBaseline = 'middle';
  for (let d = 0; d <= BOTTOM; d += 4) { x.fillStyle = '#7d93a3'; x.fillText(d, L - 7, Math.min(H - 8, Math.max(8, Y(d)))); x.fillStyle = 'rgba(120,150,170,.17)'; x.fillRect(L, Y(d), cw, 1); }
  const bar = (d, h, col, w = 1, a = 1) => { x.globalAlpha = a; x.fillStyle = col; const y = Y(d); x.fillRect(L + cw * (1 - w) / 2, y - h / 2, cw * w, h); x.globalAlpha = a * .22; x.fillRect(L + cw * (1 - w) / 2 - 3, y - h / 2 - 4, cw * w + 6, h + 8); x.globalAlpha = 1; };
  const fl = .86 + .14 * Math.sin(t * 40); bar(.25, 7, '#ff2f1f', 1, fl); bar(.8, 3, '#3df06a', .9, .5 * fl); bar(BOTTOM - .1, 9, '#ff2f1f', 1, fl); bar(BOTTOM - .65, 4, '#ff9a1a', 1, .8 * fl); for (let i = 0; i < 4; i++) bar(BOTTOM - 1 - i * .4 - .2 * Math.sin(t * 3 + i * 9), 2, '#3df06a', .3 + .5 * Math.abs(Math.sin(i * 7 + t)), .3);
  if (g && !o.off) {
    for (const f of g.fish) { const s = SPECIES[f.k], str = f.fake ? .9 : Math.max(0, 1 - f.x) * .5 + f.i * .6, h = (4 + s.big * 4 + f.size * 5) * (H > 420 ? 1.25 : 1), a = Math.min(1, Math.max(0, 1.15 - f.x) * 1.25) * (f.fake ? (Math.sin(t * 23 + f.ph) > -.25 ? .85 : .15) : .8 + .2 * Math.sin(t * 27 + f.ph)); bar(f.y, h, c(Math.min(1, str)), .5 + .5 * Math.min(1, str), a); if (str > .62) bar(f.y, h * .42, '#ff2f1f', .42 + .4 * f.i, a); }
    if (g.fight) { const q = g.fight; bar(q.d, 13 + q.s.big * 6, '#ff2f1f', 1, .75 + .25 * Math.sin(t * 40)); bar(q.d + .5, 5, '#ff9a1a', .8, .8); }
    else if (g.busy <= 0) { const y = Y(g.lure) + (g.bite ? 3 * Math.sin(t * 45) : 0); bar(g.lure + (y - Y(g.lure)) / bh * BOTTOM, 4, g.bite ? '#ffce3a' : '#5cff8b', 1); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(L + cw + 6, y - 7); x.lineTo(L + cw - 5, y); x.lineTo(L + cw + 6, y + 7); x.fill(); x.beginPath(); x.moveTo(L - 4, y - 5); x.lineTo(L + 5, y); x.lineTo(L - 4, y + 5); x.fill(); }
  }
  const hot = g && !o.off && g.bite?.hot, nib = g && !o.off && g.bite && !hot, go = g?.fight && letGo(g.fight);   // the moments that matter, right where you're looking
  if (hot || nib || go) { const k = .5 + .5 * Math.sin(t * 18), col = nib ? '#ffce3a' : go ? '#ff9a1a' : '#ff2f1f', e = nib ? 4 : 9; if (!nib) { x.globalAlpha = .2 + .16 * k; x.fillStyle = col; x.fillRect(0, 0, W, H); x.globalAlpha = 1; } x.strokeStyle = col; x.lineWidth = e; x.strokeRect(e / 2, e / 2, W - e, H - e);
    if (!nib) { const s = hot ? 'BITE!' : 'LET GO!', z = Math.min(46, (W - 26) / (hot ? 3.3 : 4.5)) * (1 + .08 * k), d = g.fight ? g.fight.d : g.lure, y = Math.max(z, Math.min(H * .58, Y(d) + (Y(d) > H / 2 ? -z * 1.3 : z * 1.3))); x.font = `400 ${z}px "Alfa Slab One",Impact`; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = z * .28; x.strokeStyle = '#000'; x.strokeText(s, W / 2, y); x.fillStyle = '#fff'; x.fillText(s, W / 2, y); } }
  if (dial) { const D = dial.canvas.width, r = D / 2; dial.clearRect(0, 0, D, D); dial.fillStyle = '#0a0d10'; dial.beginPath(); dial.arc(r, r, r, 0, 7); dial.fill(); const arc = (d, w, col, a = 1) => { const q = -Math.PI / 2 + .25 + d / 30 * Math.PI * 2; dial.globalAlpha = a; dial.strokeStyle = col; dial.lineWidth = r * .2; dial.beginPath(); dial.arc(r, r, r * .78, q - w, q + w); dial.stroke(); dial.globalAlpha = 1; };
    arc(.3, .05, '#ff2f1f'); arc(BOTTOM, .07, '#ff2f1f'); arc(BOTTOM - .9, .04, '#ff9a1a'); if (g && !o.off) { for (const f of g.fish) if (f.x < .8 && !(f.fake && Math.sin(t * 23 + f.ph) < -.25)) arc(f.y, .025 + .02 * SPECIES[f.k].big, c(f.i)); if (g.fight) arc(g.fight.d, .06, '#ff2f1f'); else arc(g.lure, .018, '#5cff8b'); }
    dial.fillStyle = '#d9dee2'; dial.font = `900 ${r * .2}px "Barlow Condensed",sans-serif`; dial.textAlign = 'center'; dial.textBaseline = 'middle'; for (let d = 0; d < 30; d += 5) { const q = -Math.PI / 2 + .25 + d / 30 * Math.PI * 2; dial.fillText(d, r + Math.cos(q) * r * .53, r + Math.sin(q) * r * .53); } dial.fillStyle = '#ff7a1a'; dial.fillText('VEX', r, r); }
}
