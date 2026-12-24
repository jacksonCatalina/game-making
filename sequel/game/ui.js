// Buttons, bubbles, big yelling text and the clock everything waits on.
import {cam, headOf, project, actors, quake} from './world.js';
import {NAMES} from './folk.js';
import {fx, speak, mumble, hush, wake} from './audio.js';
export const $ = id => document.getElementById(id), rnd = a => a[Math.random() * a.length | 0], clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const run = {paused: false, skip: false, speed: 1, test: false};
// the wives' version swaps names and words on the way to the screen (never inside a picture)
export const look = {f: null, who: null}; export const tidy = t => look.f ? t.split(/(data:image[^"]+)/).map((s, i) => i % 2 ? s : look.f(s)).join('') : t; const shown = w => look.who?.[w] || w, seat = w => { if (look.who) for (const k in look.who) if (look.who[k] === w) return k; return w; };
export function el(html, p) { const t = document.createElement('template'); t.innerHTML = tidy(html.trim()); const e = t.content.firstElementChild; p?.append(e); return e; }
// ---- waiting (stops when paused, hurries when skipping) ----
const timers = new Set(); export function tickUi(dt) { for (const t of [...timers]) if ((t.s -= dt) <= 0) { timers.delete(t); t.ok(); } for (const b of bubs) aim(b); }
export const wait = ms => run.skip ? Promise.resolve() : new Promise(ok => { const t = {s: ms / 1000, ok, tap: false}; timers.add(t); });
const tapWait = ms => run.skip ? Promise.resolve() : new Promise(ok => timers.add({s: ms / 1000, ok, tap: true}));
export const hurry = () => { for (const t of [...timers]) if (t.tap) { timers.delete(t); t.ok(); } }; const flush = () => { for (const t of [...timers]) { timers.delete(t); t.ok(); } };
// ---- screens ----
export function screen(html, cls = '') { const s = el(`<div class="scr ${cls}">${html}</div>`, $('ui')); s.scrollTop = 0; return s; }
export const pick = s => new Promise(ok => { const f = e => { const b = e.target.closest('[data-v]'); if (!b || b.disabled) return; wake(); fx.tap(); s.removeEventListener('click', f); ok(b.dataset.v); }; s.addEventListener('click', f); });
export async function ask(html, cls) { const s = screen(html, cls), v = await pick(s); s.remove(); return v; }
// ---- bubbles ----
// how long a line needs to be up to read it out loud to your buddy
const READ = (t, ms = 0) => Math.max(ms * 1.25, Math.min(6000, 1000 + 52 * String(t).replace(/<[^>]*>/g, ' ').length));
const bubs = new Set(); const HEADS = {jackson: ['sit1', 'stand1', 'cheer1', 'aug1'], sam: ['sit2', 'stand2', 'cheer2', 'aug2'], nikki: ['nikki', 'nikki_mad'], kieran: ['kieran', 'kieran_mad'], bean: ['bean'], grandma: ['grandma', 'grandma_mad']};
function aim(b) { let p = null; if (b.at) p = typeof b.at === 'function' ? b.at() : b.at; else for (const n of HEADS[seat(b.who)] || [b.who]) { let r = actors[n]?.o; if (!r?.visible) continue; while (r.parent) r = r.parent; if (cam.parent !== r) continue; const h = headOf(n); if (h) { const q = project(h); if (q.ok) { p = q; break; } } }
  const w = b.e.offsetWidth / 2 + 8, h = b.e.offsetHeight; if (!p) p = {x: innerWidth / 2, y: innerHeight * .3}; b.e.style.left = clamp(p.x, w, innerWidth - w) + 'px'; b.e.style.top = clamp(p.y - 16, h + innerHeight * .1, innerHeight * .84) + 'px'; }
export {READ};
export function bubble(who, text, ms = 2200, o = {}) { const nm = o.name ?? {jackson: 'Jackson', sam: 'Sam', nikki: 'Nikki', kieran: 'Kieran', bean: 'Bean', randy: 'Randy', randyo: 'Randy', indy: 'Indy', ivy: 'Ivy', grandpa: 'Grandpa', grandma: 'Grandma Temu', grandma_mad: 'Grandma Temu', homeJ: '{J}', homeS: '{S}'}[shown(who)] ?? NAMES[who.split('_')[0]]; const e = el(`<div class="bub ${who === 'nar' ? 'nar' : ''}">${nm ? `<small>${nm}</small>` : ''}${text}</div>`, $('fx')), b = {e, who, at: o.at}; bubs.add(b); aim(b); { const n = $('np'); if (n) { const r = e.getBoundingClientRect(), q = n.getBoundingClientRect(); if (r.left < q.right && r.right > q.left && r.top < q.bottom + 4) n.style.visibility = 'hidden'; } } const off = () => { bubs.delete(b); e.remove(); const n = $('np'); if (n) n.style.visibility = ''; }; if (ms >= 1000) ms = READ(text, ms); if (ms) wait(ms).then(off); return off; }
export async function say(who, text, o = {}) { if (run.skip) return; const off = bubble(who, text, 0, o); let ms = READ(text, o.ms); for (const n of HEADS[seat(who)] || [who]) if (actors[n]) actors[n].talk = ms / 1000 * .8; if (o.v && !(look.f && (look.who[who] || look.f(text) !== text))) { const v = await Promise.race([speak(o.v), wait(1500)]); if (v?.dur) ms = Math.max(v.dur * 1000 + 600, READ(text) * .85); } else if (who !== 'nar' && !o.quiet) mumble(shown(who), Math.ceil(text.length / 5)); await tapWait(ms); off(); if (o.v) hush(); }
export async function slam(text, sub = '', ms = 1500, o = {}) { if (run.skip) return; const wd = text.split(/<br>| /), z = Math.min(20, 108 / Math.max(...(wd.length > 4 ? text.split('<br>') : wd).map(w => w.length), 5)); const e = el(`<div class="${o.boss ? 'boss' : ''}"><div class="slam ${o.low ? 'low' : ''}" style="--z:${z}vw"><b>${text}</b>${sub ? `<em>${sub}</em>` : ''}</div></div>`, $('fx')); fx.slam(); quake(o.q ?? .8); if (o.v && !(look.f && look.f(text) !== text)) speak(o.v); await tapWait(sub && $('cine').firstChild ? Math.max(ms, READ(text + sub) * .85) : ms); e.remove(); }
export const toast = (t, ms) => { const e = el(`<div class="toast">${t}</div>`, $('fx')); if (ms) e.style.animationDuration = ms + 'ms'; setTimeout(() => e.remove(), ms || 1700); };
export const float = (t, x, y, c) => { const e = el(`<div class="float" style="left:${x}px;top:${y}px;${c ? 'color:' + c : ''}">${t}</div>`, $('fx')); setTimeout(() => e.remove(), 1300); };
export async function scene(f) { $('cine').innerHTML = '<div class="bars2"></div>'; const b = el('<button class="skip">Skip ▸▸</button>', $('cine')); let done = false; b.onclick = e => { e.stopPropagation(); if (done) return; run.skip = true; flush(); hush(); }; try { await f(); } finally { done = true; run.skip = false; $('cine').innerHTML = ''; for (const q of [...bubs]) { q.e.remove(); bubs.delete(q); } } }
addEventListener('pointerdown', () => { wake(); if ($('cine').firstChild) hurry(); }); addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && $('cine').firstChild && !e.repeat) hurry(); });
// ---- full screen ----
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement; export const isFull = () => window.desk ? desk.isFull() : !!fsEl();
export async function goFull() { if (window.desk) return desk.full(); const d = document, r = d.documentElement; try { if (fsEl()) return await (d.exitFullscreen || d.webkitExitFullscreen).call(d); const f = r.requestFullscreen || r.webkitRequestFullscreen; if (!f || (d.fullscreenEnabled ?? d.webkitFullscreenEnabled) === false) throw 0; await f.call(r, {navigationUI: 'hide'}); } catch (e) { toast(/iPhone|iPod/.test(navigator.userAgent) ? 'IPHONES WON’T ALLOW IT. TRY SHARE, THEN “ADD TO HOME SCREEN.”' : 'BLOCKED ON THIS PAGE. TRY F11 (MAC: CTRL + CMD + F).', 3600); } }
export const wobble = (t, d) => d < .3 ? t : t.split(' ').map((w, i) => `<span style="animation-delay:${-i * .17}s">${w}</span>`).join(' ');
