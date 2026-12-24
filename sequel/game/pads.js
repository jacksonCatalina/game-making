// Controllers. Two of them, or one and half a keyboard, or two halves of a keyboard.
import {$, run, hurry} from './ui.js'; import {fx, wake} from './audio.js';
const BTN = ['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt', 'back', 'start', 'ls', 'rs', 'up', 'down', 'left', 'right'];
const KB = {k1: {up: 'w', down: 's', left: 'a', right: 'd', a: 'f', b: 'g', x: 'r', y: 't', lb: 'q', rb: 'e', start: 'escape'}, k2: {up: 'arrowup', down: 'arrowdown', left: 'arrowleft', right: 'arrowright', a: 'k', b: 'l', x: 'i', y: 'o', lb: 'u', rb: 'p'}};
const idle = () => ({x: 0, y: 0, ry: 0, held: {}, hit: {}}), down = new Set(), tapped = new Set(); export const src = {};   // every controller that exists, by name
export const slot = [null, null]; export const nav = {on: true, owner: -1, live: false}; export let blocked = false; export const joined = () => slot[0] && slot[1];
export const P = [0, 1].map(i => ({get x() { return src[slot[i]]?.x || 0; }, get y() { return src[slot[i]]?.y || 0; }, get ry() { return src[slot[i]]?.ry || 0; }, get held() { return src[slot[i]]?.held || {}; }, get hit() { return src[slot[i]]?.hit || {}; }}));
addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (!e.repeat) { down.add(k); tapped.add(k); } if (joined() && k.startsWith('arrow')) e.preventDefault(); }); addEventListener('keyup', e => down.delete(e.key.toLowerCase())); addEventListener('blur', () => down.clear());
// PS4 and PS5 pads over Bluetooth. Most browsers hand them over already sorted; when one doesn't, sort them here.
const SONY = /054c|playstation|dualsh|dualse|^wireless controller/i, HID = ['x', 'a', 'b', 'y', 'lb', 'rb', 'lt', 'rt', 'back', 'start', 'ls', 'rs'], EV = ['a', 'b', 'y', 'x', 'lb', 'rb', 'lt', 'rt', 'back', 'start', 'ps', 'ls', 'rs'];
const HAT = ['up', 'up right', 'right', 'down right', 'down', 'down left', 'left', 'up left'];
export function sony(g) {   // -> {h: buttons held, ry: right stick up/down}
  const h = {}, ev = g.axes.length === 8, on = b => b.pressed || b.value > .45; g.buttons.forEach((b, i) => { const k = (ev ? EV : HID)[i]; if (k) h[k] = on(b); }); let d = '';
  if (ev) { const x = g.axes[6] || 0, y = g.axes[7] || 0; d = (y < -.5 ? 'up ' : y > .5 ? 'down ' : '') + (x < -.5 ? 'left' : x > .5 ? 'right' : ''); } else if (g.axes.length > 9 && g.axes[9]) d = HAT[Math.round((g.axes[9] + 1) * 3.5)] || ''; else if (g.buttons.length > 17) ['up', 'down', 'left', 'right'].forEach((k, i) => { if (g.buttons[14 + i] && on(g.buttons[14 + i])) d += k + ' '; });
  for (const k of ['up', 'down', 'left', 'right']) h[k] = d.includes(k); return {h, ry: g.axes[ev ? 4 : g.axes.length > 5 ? 5 : 3]};
}
const dz = v => Math.abs(v || 0) < .22 ? 0 : v, gps = () => { try { return [...(navigator.getGamepads?.() || [])].filter(Boolean); } catch (e) { blocked = true; return []; } };
const ps = {}, watchers = new Set(); export const onBtn = f => { watchers.add(f); return () => watchers.delete(f); };
export const live = {f: null, back: null};           // what to do when a controller in use goes away, and when he gets one again
// Some computers report one controller twice (Steam, DS4Windows). Its double always presses A at the same moment as somebody who's already in.
const lastA = {}; export const twin = n => n[0] === 'p' && slot.some(m => m && m !== n && m[0] === 'p' && Math.abs(lastA[m] - lastA[n]) < 80);
export function poll() {
  const seen = new Set(), put = (n, x, y, ry, held) => { const s = src[n] ??= idle(); seen.add(n); s.hit = {}; for (const b in held) if (held[b] && !s.held[b]) s.hit[b] = 1; if (s.hit.a) lastA[n] = performance.now(); s.held = held; s.x = x; s.y = y; s.ry = ry; };
  for (const g of gps()) { const n = 'p' + g.index; let h = {}, ry = g.axes[3]; if (!g.connected) continue; ps[n] = SONY.test(g.id); if (ps[n] && g.mapping !== 'standard') ({h, ry} = sony(g)); else g.buttons.forEach((b, i) => { if (BTN[i]) h[BTN[i]] = b.pressed || b.value > .45; }); put(n, dz(g.axes[0]) || (h.right ? 1 : 0) - (h.left ? 1 : 0), dz(g.axes[1]) || (h.down ? 1 : 0) - (h.up ? 1 : 0), dz(ry), h); }
  for (const n in KB) { const h = {}; for (const b in KB[n]) h[b] = down.has(KB[n][b]) || tapped.has(KB[n][b]); put(n, (h.right ? 1 : 0) - (h.left ? 1 : 0), (h.down ? 1 : 0) - (h.up ? 1 : 0), 0, h); } tapped.clear();
  if (far) { const h = {...far.h}; for (const b in taps) { h[b] = true; if (src.net?.held[b]) delete src.net.held[b]; } taps = {}; put('net', far.x, far.y, far.r, h); }   // a tap that came and went between two frames still counts
  for (const n in src) for (const b in src[n].hit) if (n !== 'net') { outbox.push({n: ++tapN, b, t: performance.now()}); if (outbox.length > 16) outbox.shift(); }
  for (const n in src) if (!seen.has(n)) { delete src[n]; if (slot.includes(n)) live.f?.(slot.indexOf(n)); }
  for (let i = 0; i < 2; i++) if (slot[i] && !src[slot[i]]) for (const n in src) if (src[n].hit.a && !slot.includes(n) && !twin(n)) { slot[i] = n; src[n].hit = {}; live.back?.(i); break; }   // it can come back under a new number
  for (let i = 0; i < 2; i++) for (const b in P[i].hit) for (const f of [...watchers]) f(i, b); menus();
}
export const rumble = (i, ms = 120, k = .6) => { const n = slot[i]; if (n === 'net') return remote.buzz(ms, k); if (n?.[0] !== 'p') return; try { gps().find(g => g.index === +n.slice(1))?.vibrationActuator?.playEffect?.('dual-rumble', {duration: ms, strongMagnitude: k, weakMagnitude: k})?.catch?.(() => {}); } catch (e) {} };
// a little picture of the button to press, right for whatever that player is holding
// ---- somebody at another house (net.js) ----
let far = null, taps = {}, lagS = .1; const farKind = () => far?.w || 'pad';
// Player at the other house: how long ago (seconds) what he's reacting to happened. Trip there, trip back, and the picture getting made.
export const late = i => slot[i] === 'net' ? lagS : 0; export const lateMax = () => Math.max(late(0), late(1));
export const remote = {buzz: () => {}, lag: ms => { const v = Math.min(.3, Math.max(.085, .085 + ms / 1000)); lagS += (v - lagS) * .3; }, set: (x, y, r, h, t, w) => { far = {x, y, r, h, w}; for (const b of t) taps[b] = 1; }, tap: b => { taps[b] = 1; }, off: () => { far = null; taps = {}; }, get here() { return !!far; }};
// what this player is doing right now, whichever controller or half of the keyboard he picked up; the other house gets this
let mineOf = 'k1'; export function mine() { for (const n in src) if (n !== 'net' && (Object.keys(src[n].held).some(b => src[n].held[b]) || src[n].x || src[n].y)) { mineOf = n; break; } const s = src[mineOf] || idle(), n0 = performance.now(); while (outbox[0] && n0 - outbox[0].t > 400) outbox.shift(); const t = outbox.map(o => [o.n, o.b]); return {x: +s.x.toFixed(2), y: +s.y.toFixed(2), r: +s.ry.toFixed(2), h: Object.keys(s.held).filter(b => s.held[b]), t, w: mineOf[0] === 'k' ? mineOf : ps[mineOf] ? 'ps' : 'pad'}; }
const outbox = []; let tapN = 0; export const rumbleAll = (ms, k) => { for (const g of gps()) try { g.vibrationActuator?.playEffect?.('dual-rumble', {duration: ms, strongMagnitude: k, weakMagnitude: k})?.catch?.(() => {}); } catch (e) {} };
const PSN = {a: '✕', b: '○', x: '□', y: '△', lb: 'L1', rb: 'R1', start: 'OPTIONS'};
export const key = (i, b) => { let n = slot[i]; const w = n === 'net' ? farKind() : ''; if (w[0] === 'k') n = w; const t = n?.[0] === 'k' ? (KB[n][b] || '?').replace('escape', 'ESC') : ps[n] || w === 'ps' ? PSN[b] || b : b === 'start' ? 'START' : b; return `<kbd class="k_${b}">${t.toUpperCase()}</kbd>`; };
export const both = b => { const a = key(0, b), c = key(1, b); return a === c ? a : `${a}/${c}`; };
export const stick = i => (slot[i] === 'net' ? farKind() : slot[i]) === 'k1' ? '<kbd>W/S</kbd>' : (slot[i] === 'net' ? farKind() : slot[i]) === 'k2' ? '<kbd>↑/↓</kbd>' : '<kbd>STICK</kbd>';
// ---- walking around menus without a mouse ----
let enter = false; addEventListener('keydown', e => { if (e.key === 'Enter' && !e.repeat && !/^(BUTTON|A|INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || '')) enter = true; });
let cur = null, sig = '', rep = 0, lastT = 0; const sigOf = e => e.tagName + JSON.stringify(e.dataset), ok = e => !e.disabled && e.offsetParent !== null && getComputedStyle(e).pointerEvents !== 'none' && e.getBoundingClientRect().width > 4;
let busyAt = -1e4, boxWas = null, fresh = 0, aAt = 0;   // a choice that pops up right after talking or a mini game ignores whoever is still mashing A
const mark = e => { if (cur === e) return; cur?.classList.remove('pf'); cur = e; if (e) { sig = sigOf(e); e.classList.add('pf'); e.scrollIntoView?.({block: 'nearest'}); } };
function menus() {
  const now = performance.now(), dt = Math.min(.1, (now - lastT) / 1000); lastT = now; const S = joined() ? [0, 1].filter(i => nav.owner < 0 || nav.owner === i || $('over').firstChild).map(i => src[slot[i]]).filter(Boolean) : Object.values(src); if (!S.length) return mark(null);
  const hit = b => S.some(s => s.hit[b]), x = S.map(s => s.x).find(v => Math.abs(v) > .5) || 0, y = S.map(s => s.y).find(v => Math.abs(v) > .5) || 0; const ent = enter; enter = false; const gap = now - aAt; if (hit('a')) aAt = now; if (x || y || hit('a') || ent) nav.live = true; if (!nav.live && !joined()) return;
  if (!$('over').firstChild) { if ($('cine').firstChild) { busyAt = now; mark(null); if (hit('y') || hit('start')) $('cine').querySelector('.skip')?.click(); else if (hit('a')) { wake(); hurry(); } return; } if (!nav.on) { busyAt = now; return mark(null); } }
  const box = $('over').lastElementChild || $('ui').lastElementChild; if (!box) return mark(null); if (box !== boxWas) { boxWas = box; fresh = now - busyAt < 1500 && !$('over').firstChild ? now : -1e4; } if (cur && !(cur.isConnected && box.contains(cur) && !cur.disabled)) cur = null;
  const list = () => [...box.querySelectorAll('button,[data-v]')].filter(ok); if (!cur) { const L = list(); mark(L.find(e => sigOf(e) === sig) || L.find(e => /\bbtn\b/.test(e.className) && !/ [kr]\b/.test(e.className)) || L[0] || null); } if (!cur) return;
  const mv = x || y; rep = mv ? rep - dt : 0; if (mv && rep <= 0) { rep = rep < -.05 || !menus.on ? .32 : .15; menus.on = true; const r = cur.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, h = Math.abs(x) > Math.abs(y); let best = null, bs = 1e9; for (const e of list()) { if (e === cur) continue; const q = e.getBoundingClientRect(), dx = q.left + q.width / 2 - cx, dy = q.top + q.height / 2 - cy, al = h ? dx * Math.sign(x) : dy * Math.sign(y), off = h ? Math.max(0, Math.abs(dy) - (q.height + r.height) / 4) : Math.max(0, Math.abs(dx) - (q.width + r.width) / 4); if (al < 6) continue; const s = al + off * 2.5; if (s < bs) { bs = s; best = e; } } if (best) { mark(best); fx.tick?.(); } else if (y) for (const q of [box.querySelector('.bk'), box]) if (q) { const t = q.scrollTop; q.scrollTop += Math.sign(y) * 120; if (q.scrollTop !== t) break; } } if (!mv) menus.on = false;
  if (hit('a') && now - fresh < 1800 && (now - fresh < 500 || gap < 300)) return; const pz = box.classList.contains('pz'); if (hit('a') || ent) { wake(); const c = cur; c.click(); } else if (hit('b') || pz && hit('start')) [...box.querySelectorAll(pz ? '[data-v=go]' : '[data-v=x],[data-v=no],[data-v=b]')].filter(ok)[0]?.click();
}
