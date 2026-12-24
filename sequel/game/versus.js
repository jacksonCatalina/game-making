// House vs. house. Two computers, two whole nights at once, one score to brag about. Nobody's buttons cross the internet here, only the numbers,
// so there's nothing to lag. Nothing in here goes online until somebody presses "House vs. house".
import {el, $, run, screen, toast, pick, clamp, scene, slam, wait, rnd} from './ui.js'; import {fx, wake, music} from './audio.js'; import * as W from './world.js'; import {setLook} from './ice.js'; import {tom} from './tom.js'; import * as home from './home3d.js'; import * as T from './data.js'; import {SPECIES} from './sim.js';
const VER = '1.2', SAFE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', ID = c => 'bluegills2vs-' + c.toLowerCase(), rand = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => SAFE[b % SAFE.length]).join('');
const opts = () => ({debug: 0, ...(window.NETOPT || {})});
// the wives' game rewrites names as it goes; an invisible mark inside the word keeps the other house's names the way they are
const J = '\u2060', keep = t => String(t).replace(/[A-Za-z\u00c0-\u024f]{3,}/g, w => w.slice(0, 2) + J + w.slice(2)), safe = t => String(t ?? '').replace(/[&<>"'`]/g, '').slice(0, 60);
export const CREW = {guys: {n: 'The Guys', sub: 'Jackson and Sam'}, wives: {n: 'The Wives', sub: 'Nikki and Kieran'}, tom: {n: 'Tom’s Crew', sub: 'Grandpa and whoever he can catch'}};
const LEN = {quick: ['Quick', 'One round each', 1], short: ['Short night', 'Three rounds each', 3], full: ['Full night', 'Five rounds each', 5]};
export const vs = {on: false, role: '', code: '', side: 'guys', len: 'short', them: null, up: false, gone: false};
let peer = null, conn = null, tok = '', seen = 0, beat = 0, me = null, dial = 0, chip = null, game = null, nth = 0, last = null, fresh = false;   // nth: how many matches this house has finished; last: the score of the last one, sent along until the next, so a dropped line can't lose it
const FIT = ['grandpa', 'bibs', 'coat'], blank = side => ({side, shack: '', fit: 'grandpa', ph: 'lobby', ready: 0, go: 0, names: [], pts: [0, 0], fish: [0, 0], drinks: [0, 0], pukes: [0, 0], minis: [0, 0], lost: '', big: null, round: 0, rounds: 0});
const lib = () => window.Peer ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'lib/peerjs.min.js'; s.onload = ok; s.onerror = () => { s.remove(); no({type: 'network'}); }; document.head.append(s); });
const open = p => new Promise((ok, no) => { const t = setTimeout(() => no({type: 'timeout'}), 15000); p.once('open', () => { clearTimeout(t); ok(); }); p.once('error', e => { clearTimeout(t); no(e); }); });
const WHY = {'peer-unavailable': 'There’s no match under that code. Check it with the other house.', timeout: 'Took too long. Check the internet on both ends and try again.', network: 'Can’t get online from here.', version: 'You two have different versions of the game. Both download the newest one.', full: 'That match already has two houses in it.'};
// ---- reading what the other house sends: numbers and a few known words, nothing else ----
const num = (v, lo = -9999, hi = 99999) => typeof v === 'number' && Number.isFinite(v) ? clamp(v, lo, hi) : 0, two = a => [0, 1].map(i => num(Array.isArray(a) ? a[i] : 0));
function read(m, deep = true) {
  if (!m || typeof m !== 'object' || !CREW[m.side]) return null;
  return {side: m.side, n: num(m.n, 0, 999), last: deep ? read(m.last, false) : null, shack: home.STYLES.includes(m.shack) ? m.shack : '', fit: FIT.includes(m.fit) ? m.fit : 'grandpa', ph: ['lobby', 'night', 'done', 'left'].includes(m.ph) ? m.ph : 'lobby', ready: m.ready ? 1 : 0, go: num(m.go, 0), len: LEN[m.len] ? m.len : 'short', names: [0, 1].map(i => safe(Array.isArray(m.names) ? m.names[i] : '') || '?'), pts: two(m.pts), fish: two(m.fish), drinks: two(m.drinks), pukes: two(m.pukes), minis: two(m.minis), lost: ['both', 'called'].includes(m.lost) ? m.lost : '', round: num(m.round, 0, 99), rounds: num(m.rounds, 0, 99), big: m.big && typeof m.big === 'object' && SPECIES[m.big.f] ? {f: m.big.f, len: num(m.big.len, 0, 200), who: m.big.who ? 1 : 0} : null};
}
const sum = a => Math.round(a[0]) + Math.round(a[1]), title = side => keep(CREW[side].n), fishN = f => SPECIES[f].n.toLowerCase();
function take(m) {
  const s = read(m); if (!s) return; seen = performance.now(); const was = vs.them; vs.gone = s.ph === 'left'; if (s.ph === 'done' || vs.gone) { s.ready = s.go = 0; s.shack = ''; } if (fresh) { fresh = false; if (vs.role === 'guest') nth = Math.max(0, s.n - (s.ph === 'done' ? 1 : 0)); }
  vs.them = s; if (!vs.up) { vs.up = true; if (was && vs.on) say('THE OTHER HOUSE IS BACK', 1600); } if (vs.role === 'guest' && s.ph === 'lobby') vs.len = s.len;
  if (was && vs.on && s.ph === 'night' && was.ph === 'night') news(was, s); draw(); lobbyDraw?.();
}
let lobbyDraw = null, lastNews = 0, quietly = false; const say = (t, ms = 2300) => { if (!run.test) toast(t, ms); };
function news(a, b) {   // what just happened over there, one thing at a time
  const n = title(b.side).toUpperCase(), now = performance.now(); if (now - lastNews < 6000) return; const nm = i => keep(b.names[i]).toUpperCase(); let t = '';
  if (b.big && (!a.big || b.big.len > a.big.len) && b.big.len >= 14) t = `${n} JUST CAUGHT A ${b.big.len}″ ${keep(fishN(b.big.f)).toUpperCase()}`;
  else for (const i of [0, 1]) if (b.pukes[i] > a.pukes[i]) t = `${nm(i)} JUST PUKED OVER THERE`;
  if (!t && game) { const u = sum(me.pts), before = sum(a.pts) - u, after = sum(b.pts) - u; if (before <= 0 && after > 0 && after > 2) t = `${n} JUST TOOK THE LEAD`; } if (t) { lastNews = now; say(t); }
}
// ---- the line between the houses ----
function hook(c) {
  conn = c; c.on('data', m => { if (conn !== c) return; if (m?.k === 'no') { c.why = m.r; return; } take(m); }); c.on('close', () => { if (conn === c) conn = null; }); c.on('error', () => { if (conn === c) conn = null; }); send();
}
function send() { if (!me) return; if (game) snap(); try { if (conn?.open) conn.send({...me, side: vs.side, len: vs.len, n: nth, last}); } catch (e) {} }
function snap() {
  const g = game, f = g.p.flatMap(p => p.fish.filter(x => !x.junk).map(x => ({f: x.fish, len: x.len, who: p.i}))).sort((x, y) => y.len - x.len)[0];
  Object.assign(me, {names: [...T.NAME.slice(0, 2)], pts: g.p.map(p => p.pts), fish: g.p.map(p => p.fish.filter(x => !x.junk).length), drinks: g.p.map(p => p.had.length), pukes: g.p.map(p => p.pukes), minis: [...(g.n?.minis || [0, 0])], lost: g.lost || '', round: Math.min(g.round + 1, g.rounds), rounds: g.rounds, big: f || null});
}
function tick() {
  send(); const n = performance.now(); if (vs.up && n - seen > 8000) { vs.up = false; if (vs.on && vs.them?.ph === 'night') say('LOST THE OTHER HOUSE. KEEP PLAYING.', 2600); lobbyDraw?.(); }
  if (peer && !peer.destroyed && peer.disconnected && n - dial > 4000) { dial = n; try { peer.reconnect(); } catch (e) {} }
  if (vs.role === 'guest' && peer && !peer.destroyed && !peer.disconnected && !vs.up && n - dial > 4000) { dial = n; const old = conn; conn = null; try { old?.close(); } catch (e) {} call(); } draw();
}
function call() { const c = peer.connect(ID(vs.code), {reliable: true, serialization: 'json', metadata: {v: VER, tok}}); c.on('open', () => hook(c)); return c; }
const begin = role => { vs.role = role; vs.up = vs.gone = false; vs.them = null; nth = 0; last = null; fresh = true; vs.side = role === 'host' ? 'guys' : 'wives'; me = blank(vs.side); tok ||= rand(12); clearInterval(beat); beat = setInterval(tick, 1000); };
async function host() {
  await lib(); let owner = '';
  for (let k = 0; ; k++) { vs.code = rand(6); peer = new Peer(ID(vs.code), opts()); try { await open(peer); break; } catch (e) { peer.destroy(); if (e?.type !== 'unavailable-id' || k > 3) throw e; } }
  begin('host'); peer.on('error', () => {}); peer.on('connection', c => c.on('open', () => { const no = r => { try { c.send({k: 'no', r}); } catch (e) {} setTimeout(() => c.close(), 500); }, m = c.metadata || {}; if (m.v !== VER) return no('version'); if (owner && owner !== m.tok && vs.up && !vs.gone) return no('full'); owner = m.tok; const old = conn; conn = null; try { old?.close(); } catch (e) {} hook(c); }));
}
async function join(code) {
  await lib(); peer = new Peer(opts()); await open(peer); vs.code = code; begin('guest'); dial = performance.now() + 12000;
  await new Promise((ok, no) => { const bad = e => no(e); peer.on('error', bad); const c = call(), t0 = performance.now(), t = setInterval(() => { if (vs.up) { clearInterval(t); peer.off('error', bad); peer.on('error', () => {}); ok(); } else if (c.why || performance.now() - t0 > 20000) { clearInterval(t); no({type: c.why || 'timeout'}); } }, 100); }); dial = 0;
}
export function bye() { if (me && conn?.open) { me.ph = 'left'; game = null; send(); } clearInterval(beat); beat = 0; const p = peer; peer = conn = me = game = null; vs.on = vs.up = false; vs.role = vs.code = ''; vs.them = null; chip?.remove(); chip = null; lobbyDraw = null; setTimeout(() => { try { p?.destroy(); } catch (e) {} }, 400); }
addEventListener('pagehide', () => { if (me && conn?.open) { me.ph = 'left'; const g = game; game = null; send(); game = g; } });
// ---- the little sign during the night ----
function draw() {
  if (!vs.on || !game || quietly || me?.ph !== 'night') { chip?.remove(); chip = null; return; } const t = vs.them; if (!t) return; chip ??= el('<div id="vs"></div>', document.body);
  const a = sum(game.p.map(p => p.pts)), b = sum(t.pts), h = `<b class="${a >= b ? 'up' : ''}">US ${a}</b><i>${t.ph === 'done' ? 'they’re done' : t.ph === 'left' ? 'they went home' : !vs.up ? 'no signal' : `round ${t.round || 1}`}</i><b class="${b > a ? 'up' : ''}">${title(t.side).toUpperCase()} ${b}</b>`; if (chip.dataset.h !== h) { chip.dataset.h = h; chip.innerHTML = h; }
}
export const claim = k => { if (me) { me.shack = k; send(); } };   // the moment a shack is picked, not after they're done arguing about it
export const taken = () => vs.them && !vs.gone ? vs.them.shack : '';
// ---- the screens ----
const box = (h, c = '') => screen(`<div class="sign ${c}" style="text-align:center">${h}</div>`, 'mid dim');
// a lone Back button sits dead for a second and a half, so the A press that closed the last screen can't hit it
const arm = s => { const b = s.querySelector('[data-v=x]'); b.disabled = true; setTimeout(() => b.disabled = false, 1500); return s; };
const oops = async (h, t) => { const s = box(`<h2>${h}</h2><p>${t}</p><button class="btn" style="margin-top:20px" data-v="x">Alright</button>`); await pick(s); s.remove(); };
async function meet() {   // get two houses on the line
  for (;;) {
    const s = box('<h2>House vs. house</h2><p>Two houses, two computers, two players at each one. Everybody plays the same night at the same time. Most points wins.</p><button class="opt" data-v="h"><b>Start a match</b>You get a code to send to the other house.</button><button class="opt" data-v="j"><b>Join a match</b>The other house gave you a code.</button><p style="font-size:15px;opacity:.8">Your computers connect straight to each other and only swap scores. Only play with people you know.</p><button class="btn k" style="margin-top:20px" data-v="x">Back</button>'), v = await pick(s); s.remove(); if (v === 'x') return false;
    if (v === 'h') { const w = box('<h2>Setting up</h2><p>Getting you a code...</p>'); try { await host(); } catch (e) { w.remove(); bye(); await oops('No luck', WHY[e?.type] || 'That didn’t work. Try it again.'); continue; } w.remove(); const q = arm(box(`<h2>Your code</h2><div class="code">${vs.code}</div><p>They pick <b>House vs. house</b>, then <b>Join a match</b>, and type that in.</p><p class="wt"><b>Waiting on the other house...</b></p><button class="btn k" style="margin-top:20px" data-v="x">Never mind</button>`)); let iv; const r = await Promise.race([pick(q), new Promise(ok => { iv = setInterval(() => vs.up && ok('go'), 150); })]); clearInterval(iv); q.remove(); if (r === 'go') { fx.good(); return true; } bye(); continue; }
    const j = box('<h2>What’s the code?</h2><input class="ci" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Code"><p class="st">Six letters and numbers from the other house.</p><div class="two" style="margin-top:22px"><button class="btn k" data-v="x">Back</button><button class="btn" data-v="go">Join them</button></div>'), i = j.querySelector('input'); i.focus(); i.addEventListener('input', () => i.value = i.value.toUpperCase().replace(/[^A-Z0-9]/g, '')); for (const e of ['keydown', 'keyup']) i.addEventListener(e, q => { q.stopPropagation(); if (e === 'keydown' && q.key === 'Enter' && i.value.length === 6) j.querySelector('[data-v=go]').click(); });
    const r = await pick(j), c = i.value; if (r === 'x') { j.remove(); continue; } if (c.length !== 6) { j.remove(); await oops('No luck', WHY['peer-unavailable']); continue; } for (const b of j.querySelectorAll('button,input')) b.disabled = true; j.querySelector('.st').textContent = 'Knocking on their shack...';
    try { await join(c); j.remove(); fx.good(); return true; } catch (e) { j.remove(); bye(); await oops('No luck', WHY[e?.type] || 'That didn’t work. Try it again.'); }
  }
}
async function lobby() {   // -> true when this house has picked, false when it's over
  me = blank(vs.side); game = null; const s = box('<h2>Pick your crew</h2><div class="vsl"></div><div class="two" style="margin-top:20px"><button class="btn k" data-v="x">Go home</button><button class="btn" data-v="go"></button></div>', 'wide'), b = s.querySelector('.vsl'), go = s.querySelector('[data-v=go]');
  const taken = k => vs.them && !vs.gone && vs.them.side === k; let sig = '';
  lobbyDraw = () => { if (taken(vs.side) && (vs.role === 'guest' || vs.them.ready)) vs.side = Object.keys(CREW).find(k => !taken(k)); const t = vs.them, gone = vs.gone, k = [vs.side, vs.len, t?.side, t?.ph, t?.ready, vs.up, gone].join(); if (k === sig) return; sig = k;
    const at = b.contains(document.activeElement) ? document.activeElement.dataset.v : ''; b.innerHTML = `<div class="vsc"><div><h3>Your house</h3>${Object.entries(CREW).map(([k, c]) => `<button class="opt ${vs.side === k ? 'on' : ''}" data-v="s_${k}" ${taken(k) ? 'disabled' : ''}><b>${keep(c.n)}</b>${taken(k) ? 'The other house has them' : keep(c.sub)}</button>`).join('')}</div><div><h3>How long?</h3>${Object.entries(LEN).map(([k, l]) => `<button class="opt ${vs.len === k ? 'on' : ''}" data-v="l_${k}" ${vs.role === 'host' ? '' : 'disabled'}><b>${l[0]}</b>${l[1]}</button>`).join('')}</div></div><p class="wt"><b>${gone ? 'The other house went home.' : !vs.up ? 'Lost the other house. Trying to get them back...' : t.ph === 'done' ? 'The other house is still staring at the score.' : t.ready ? `${title(t.side)} are ready and talking trash.` : `The other house is picking. Right now they’ve got ${title(t.side)}.`}</b></p>`; if (at) b.querySelector(`[data-v="${at}"]`)?.focus(); go.disabled = gone || !vs.up; go.textContent = 'We’re in'; };
  lobbyDraw(); const v = await new Promise(ok => { s.onclick = e => { const q = e.target.closest('[data-v]'); if (!q || q.disabled) return; wake(); fx.tap(); const [a, k] = q.dataset.v.split('_'); if (a === 's') vs.side = k; else if (a === 'l') vs.len = k; else return ok(a); send(); sig = ''; lobbyDraw(); }; }); lobbyDraw = null; s.remove(); return v === 'go';
}
// the whole thing up to the first beer. prep(side) gets this house's people, controllers and shack sorted out
export async function versus(prep, again) {
  if (!again && !await meet()) return null;
  for (;;) {
    if (!await lobby()) { bye(); return null; } me.side = vs.side; me.ready = 1; send(); if (!await prep(vs.side)) { me.ready = 0; send(); continue; }
    let v = ''; for (;;) { me.shack = home.STYLE; me.go = 1; me.names = [...T.NAME.slice(0, 2)]; me.fit = tom.fit; send();
    const s = arm(box(`<h2>Everybody ready?</h2><p class="wt"><b>Waiting on the other house to find their controllers...</b></p><button class="btn k" style="margin-top:20px" data-v="x">Back</button>`)), w = s.querySelector('.wt'); let iv; const r = await Promise.race([pick(s), new Promise(ok => { iv = setInterval(() => { const t = vs.them; w.firstChild.textContent = vs.gone ? 'They went home.' : !vs.up ? 'Lost the other house. Trying to get them back...' : 'Waiting on the other house to find their controllers...'; if (!vs.up || vs.gone || !t) return; const live = t.ph !== 'done', late = !live && t.n > nth;   // late: they started without hearing from us and they're already done, so go play it
      if (live && t.side === me.side) { if (vs.role === 'guest') ok('crew'); return; } if (live && t.shack === me.shack) { if (vs.role === 'guest') ok('clash'); return; } if (t.go || t.ph === 'night' || late) ok('go'); }, 150); })]); clearInterval(iv); s.remove(); if (r === 'clash') { me.go = 0; me.shack = ''; send(); toast('THEY GRABBED THAT SHACK FIRST', 2200); if (await prep(vs.side, true)) continue; } v = r; break; } if (v === 'crew') toast('THEY ALREADY HAVE THAT CREW', 2200); if (v !== 'go') { me.ready = me.go = 0; me.shack = ''; send(); continue; }
    fx.horn(); const l = vs.role === 'host' ? vs.len : vs.them.len; vs.len = l; vs.on = true; return {side: vs.side, kind: l === 'quick' ? 'quick' : 'night', rounds: LEN[l][2]};
  }
}
export function start(g) { game = g; g.vs = 1; me.ph = 'night'; quietly = true; lastNews = performance.now(); send(); }
// ---- fight night ----
const BRAG = {guys: ['Zero permits. Zero plans.', 'They told everybody it was a work thing.', 'Undefeated against bluegills. Mostly.'], wives: ['They packed snacks AND a grudge.', 'They’ve been waiting eleven years for this.', 'Somebody else is watching the kids.'], tom: ['Nineteen ice shacks. One lawyer.', 'He’s older than the lake.', 'He brought the mystery jug.']};
const cast = (o, mine) => o.side === 'wives' ? ['nikki', 'kieran'] : o.side === 'tom' ? (o.names[0] === 'Tom' ? [o.fit, 'sam'] : ['jackson', o.fit]) : ['homeJ', 'homeS'];
export async function intro() { try { if (!run.noIntro && vs.them) await show(); } finally { quietly = false; draw(); } }
async function show() {
  const us = {...me}, th = vs.them, A = cast(us), B = cast(th), all = [...A, ...B]; W.clear('ice'); W.clear('out'); setLook('aurora'); music('mus_boss');
  await Promise.all([W.put(A[0], 'ice', -2.05, .75, 1.15, 0, 'yell'), W.put(A[1], 'ice', -1.2, .1, 1.05, 0, 'fight'), W.put(B[0], 'ice', 1.2, .1, -1.05, 0, 'fight'), W.put(B[1], 'ice', 2.05, .75, -1.15, 0, 'yell')]);
  const huts = [[us, -1], [th, 1]].map(([o, s]) => { const h = home.outsideOf(o.shack || (s < 0 ? home.STYLE : home.STYLES.find(k => k !== home.STYLE))); h.position.set(s * 3.7, 0, -2.3); h.rotation.y = -s * .42; W.S.ice.add(h); return h; });
  const tag = (o, c) => el(`<div class="vst ${c}"><em>${c === 'l' ? 'In this corner' : 'And over there'}</em><b>${title(o.side)}</b><span>${keep(o.side === 'tom' && [us, th].some(q => q.side === 'guys') ? `Yes, there are two ${o.names.find(n => n !== 'Tom')}s. Don’t ask.` : rnd(BRAG[o.side]))}</span></div>`, $('cine'));
  await scene(async () => {
    W.shot([0, 3.4, 9], [0, 1.3, 0], 42, {st: 'ice', fit: 6}); fx.horn(); await slam('HOUSE VS.<br>HOUSE', 'One lake. Two shacks. No mercy.', 1900, {boss: 1});
    for (const [o, c, x, L] of [[us, 'l', -1.6, A], [th, 'r', 1.6, B]]) { if (run.skip) break; const s = Math.sign(x); for (const n of all) W.actors[n].o.visible = L.includes(n); W.shot([x + s * -1.5, 1.45, 3.1], [x + s * -.25, 1.32, .4], 40, {st: 'ice', fit: 2.1, drift: [s * .16, 0, -.1]}); for (const n of L) W.actors[n].mood = 'cheer'; fx.whoosh(); const e = tag(o, c); setTimeout(() => fx.slam(), 160); W.quake(.5); await wait(2500); e.remove(); }
    all.forEach((n, i) => { const a = W.actors[n]; a.o.visible = true; a.mood = 'yell'; a.base.x = [-2.75, -1.85, 1.85, 2.75][i]; a.o.position.x = a.base.x; }); W.shot([0, 1.5, 6.1], [0, 1.25, 0], 42, {st: 'ice', fit: 6.9, drift: [0, 0, -.22]}); if (!run.skip) {
      const v = el(`<div class="vsb"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M56 0L47 34L55 36L43 68L51 70L42 100"/><path class="w" d="M56 0L47 34L55 36L43 68L51 70L42 100"/></svg><i class="l">${title(us.side)}</i><i class="r">${title(th.side)}</i><b>VS</b></div>`, $('cine')); fx.crash(); W.quake(2.2); await wait(2700); v.remove(); }
    fx.horn(); await slam('MAKE IT<br>COUNT!', 'Most points between the two of you wins it.', 1700, {boss: 1});
  }); for (const h of huts) { h.removeFromParent(); h.traverse(o => o.isMesh && o.geometry.dispose()); } W.clear('ice');
}
// ---- who won ----  lose your own game entirely and it doesn't matter how many points you had
const LOST = {both: 'You both lost your own game.', called: 'You got called home.'};
const cols = (o, side, won) => `<div class="vsh ${won ? 'win' : ''}"><h3>${title(side)}</h3><div class="big ${o.lost ? 'x' : ''}">${sum(o.pts)}</div>${o.lost ? `<p class="r"><b>${o.lost === 'both' ? 'Lost their whole game' : 'Got called home'}</b></p>` : ''}<p>${[0, 1].map(i => `${keep(o.names[i])} <b>${Math.round(o.pts[i])}</b>`).join(' · ')}</p><table>${[['Fish', sum(o.fish)], ['Biggest', o.big ? `${o.big.len}″ ${keep(fishN(o.big.f))}` : 'nothing'], ['Mini games won', null], ['Drinks', sum(o.drinks)], ['Pukes', sum(o.pukes)]].filter(r => r[1] !== null).map(r => `<tr><td>${r[0]}</td><td><b>${r[1]}</b></td></tr>`).join('')}</table></div>`;
export async function finish(g) {   // -> 'again' for a rematch, or 'menu'
  game = g; snap(); game = null; me.ph = 'done'; const mine = {...me}; last = {...mine, n: ++nth}; send(); draw();
  const theirs = () => { const t = vs.them; return t?.ph === 'done' && t.n === nth ? t : t?.last?.n === nth ? t.last : null; }, until = s => { let iv; return Promise.race([pick(s), new Promise(ok => { iv = setInterval(() => theirs() && ok('done'), 200); })]).finally(() => { clearInterval(iv); s.remove(); }); };
  while (!theirs()) {
    const s = arm(box('<h2>You’re home first</h2><div class="vsw"></div><button class="btn k" style="margin-top:20px" data-v="x">Stop waiting</button>')), b = s.querySelector('.vsw'); let h = '';
    const upd = () => { const t = vs.them, n = t ? title(t.side) : 'The other house', k = `<p>Your house scored</p><div class="code">${sum(mine.pts)}</div><p><b>${!t ? '' : vs.gone ? `${n} quit and went home.` : !vs.up ? `Lost ${n}. Trying to get them back...` : t.ph === 'night' ? `${n} have ${sum(t.pts)} and they’re still out there. Round ${t.round || 1} of ${t.rounds || 1}.` : `${n} are just getting started.`}</b></p>`; if (k !== h) b.innerHTML = h = k; }; upd(); const iv = setInterval(upd, 200), r = await until(s); clearInterval(iv); if (r !== 'x') break;
    if (!vs.gone) { const c = await until(box('<h2>Stop waiting?</h2><p>You’ll never know who won.</p><div class="two" style="margin-top:20px"><button class="btn" data-v="no">Keep waiting</button><button class="btn k" data-v="yes">Go home</button></div>')); if (c !== 'yes') continue; bye(); return 'menu'; }
    bye(); await (mine.lost ? oops('Nobody wins', `${LOST[mine.lost]} They quit and went home. Nobody gets to brag.`) : oops('You win', 'They went home before it was over. That counts.')); return 'menu';
  }
  const t = theirs(), a = sum(mine.pts), b = sum(t.pts), both = !!(mine.lost && t.lost), won = !both && !mine.lost && (!!t.lost || a > b), tie = both || !mine.lost && !t.lost && a === b, all = [...[0, 1].map(i => [mine.names[i], mine.pts[i]]), ...[0, 1].map(i => [t.names[i], t.pts[i]])].sort((x, y) => y[1] - x[1]); won ? fx.good() : fx.bad();
  const s = box(`<h2 style="font-size:46px">${both ? 'Both houses lose' : tie ? 'It’s a tie. Nobody’s happy.' : `${title(won ? mine.side : t.side)} win${won ? '!' : '.'}`}</h2><p>${both ? `${LOST[mine.lost]} So did they. Nobody gets to brag.` : mine.lost ? `${LOST[mine.lost]} Points don’t count when you lose the whole game.` : t.lost ? `${title(t.side)} lost their whole game, so their points don’t count. Call them right now.` : tie ? 'Everybody drinks.' : won ? `By ${a - b}. Call them right now and be horrible about it.` : `You lost by ${b - a}. Don’t answer the phone.`}</p><div class="vsc">${cols(mine, mine.side, won)}${cols(t, t.side, !won && !tie)}</div><p>${all[0][1] > all[1][1] ? `Best on the lake: <b>${keep(all[0][0])}</b> with ${Math.round(all[0][1])}. ` : ''}${all[3][1] < all[2][1] ? `Dead last: <b>${keep(all[3][0])}</b> with ${Math.round(all[3][1])}.` : ''}</p><div class="two" style="margin-top:16px"><button class="btn" data-v="again">Rematch</button><button class="btn k" data-v="menu">Go home</button></div>`, 'wide');
  const v = await pick(s); s.remove(); vs.on = false; if (v === 'again') return v;
  if (!vs.up && !vs.gone) { const w = box('<h2>Hang on</h2><p>The line dropped. Making sure they got your score...</p>'); for (let k = 0; k < 40 && !vs.up; k++) await new Promise(ok => setTimeout(ok, 300)); w.remove(); } bye(); return v;
}
