// Playing from two different houses. One computer runs the whole game and shows it to the other one; the other one just sends back his buttons.
// Nothing in here touches the internet until somebody presses "Play online".
import {el, $, run, screen, toast, pick} from './ui.js'; import * as pads from './pads.js'; import {fx, tap, wake, pauseAll} from './audio.js';
const VER = '1.3', SAFE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', ID = c => 'bluegills2-' + c.toLowerCase(), code = () => [...crypto.getRandomValues(new Uint8Array(6))].map(n => SAFE[n % SAFE.length]).join('');
const opts = () => ({debug: 0, ...(window.NETOPT || {})});   // tests point this at their own little server
export const net = {role: '', code: '', on: false, ping: 0}; export const dbg = () => call?.peerConnection; let peer = null, conn = null, call = null, media = null, snd = null, seen = 0, stopBeat = 0, lastN = -1, lastTap = 0;
const lib = () => window.Peer ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'lib/peerjs.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
const live = p => new Promise((ok, no) => { const t = setTimeout(() => no({type: 'timeout'}), 15000); p.once('open', () => { clearTimeout(t); ok(); }); p.once('error', e => { clearTimeout(t); no(e); }); });
const WHY = {'peer-unavailable': 'Nobody’s fishing under that code. Check it with your buddy.', timeout: 'Took too long. Check the internet on both ends and try again.', network: 'Can’t get online from here.', 'browser-incompatible': 'This browser can’t do it. Use Chrome or Edge, or the downloaded game.', NotAllowedError: 'You have to say yes to sharing the picture, or he’s got nothing to look at.', version: 'You two have different versions of the game. Both download the newest one.', full: 'Somebody already took the other chair.'};
const why = e => WHY[e?.type] || WHY[e?.name] || 'That didn’t work. Try it again.';
// ---- the one running the game ----
const BTN = new Set(['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt', 'back', 'start', 'ls', 'rs', 'up', 'down', 'left', 'right']), num = v => typeof v === 'number' && Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0;
function take(m) {   // whatever comes in from the other house, only ever read it as sticks and buttons
  if (!m || typeof m !== 'object') return; seen = performance.now();
  if (m.k === 'i') { if (Number.isFinite(m.n)) { if (m.n <= lastN) return; lastN = m.n; } const h = {}, t = []; if (Array.isArray(m.h)) for (const b of m.h.slice(0, 16)) if (BTN.has(b)) h[b] = true; if (Array.isArray(m.t)) for (const q of m.t.slice(0, 16)) if (Array.isArray(q) && Number.isFinite(q[0]) && q[0] > lastTap && BTN.has(q[1])) { lastTap = q[0]; t.push(q[1]); } pads.remote.set(num(m.x), num(m.y), num(m.r), h, t, ['k1', 'k2', 'ps', 'pad'].includes(m.w) ? m.w : 'pad'); }
  else if (m.k === 'p') { if (Number.isFinite(m.r) && m.r > 0) pads.remote.lag(m.r); conn?.send({k: 'q', t: num(0) || +m.t || 0}); }
}
async function picture() {
  const ask = () => navigator.mediaDevices.getDisplayMedia({video: {frameRate: {ideal: 60, max: 60}, width: {max: 1920}, height: {max: 1080}, cursor: 'never'}, audio: false, preferCurrentTab: true, selfBrowserSurface: 'include', surfaceSwitching: 'exclude'}); let v; try { v = await ask(); } catch (e) { if (e?.name !== 'AbortError') throw e; v = await ask(); }   // a slow computer sometimes needs a second try
  const t = v.getVideoTracks()[0]; t.contentHint = 'motion'; wake(); snd = tap(); const st = new MediaStream([t]); if (snd) for (const a of snd.stream.getAudioTracks()) { a.contentHint = 'music'; st.addTrack(a); }
  t.addEventListener('ended', () => { if (net.role === 'host') { toast('YOU QUIT SHARING THE PICTURE', 3000); bye(); } }); return st;
}
const fast = pc => { for (const s of pc.getSenders()) { if (s.track?.kind !== 'video') continue; const p = s.getParameters(); if (!p.encodings?.length) continue; p.degradationPreference = 'maintain-framerate'; Object.assign(p.encodings[0], {maxBitrate: 12e6, maxFramerate: 60, priority: 'high', networkPriority: 'high'}); s.setParameters(p).catch(() => {}); } };
const loud = sdp => {   // stereo sound, and a sharp picture right from the start instead of a blurry first minute
  sdp = sdp.replace(/(a=fmtp:\d+ [^\r\n]*useinbandfec=1)/g, '$1;stereo=1;sprop-stereo=1;maxaveragebitrate=192000'); const g = 'x-google-start-bitrate=6000;x-google-min-bitrate=1200;x-google-max-bitrate=14000';
  for (const m of [...sdp.matchAll(/a=rtpmap:(\d+) (?:VP8|VP9|H264|AV1)\/90000/g)]) { const f = new RegExp(`(a=fmtp:${m[1]} [^\\r\\n]*)`); sdp = f.test(sdp) ? sdp.replace(f, `$1;${g}`) : sdp.replace(m[0], `${m[0]}\r\na=fmtp:${m[1]} ${g}`); } return sdp; };
function gone(quiet) { if (!conn && !call) return; const c = conn, k = call; conn = call = null; net.on = false; pads.remote.off(); try { c?.close(); } catch (e) {} try { k?.close(); } catch (e) {} if (!quiet && net.role === 'host') { fx.bad(); toast(`HIS INTERNET QUIT. SAME CODE GETS HIM BACK IN: ${net.code}`, 6000); } }
export async function host() {
  media = await picture(); await lib(); net.role = 'host';   // the browser only lets you share right after a click, so that goes first
  for (let k = 0; ; k++) { net.code = code(); peer = new Peer(ID(net.code), opts()); try { await live(peer); break; } catch (e) { peer.destroy(); if (e?.type !== 'unavailable-id' || k > 3) { bye(); throw e; } } }
  peer.on('disconnected', () => { if (net.role === 'host' && !peer.destroyed) setTimeout(() => { try { peer.reconnect(); } catch (e) {} }, 1500); });
  peer.on('connection', c => c.on('open', () => {
    const no = r => { c.send({k: 'no', r}); setTimeout(() => c.close(), 400); }; if (c.metadata?.v !== VER) return no('version'); if (conn && net.on && performance.now() - seen < 4000) return no('full');
    gone(true); lastN = -1; lastTap = 0; conn = c; seen = performance.now(); net.on = true; c.on('data', take); c.on('close', () => conn === c && gone()); c.on('error', () => conn === c && gone());
    call = peer.call(c.peer, media, {sdpTransform: loud}); const pc = call.peerConnection; fast(pc); pc.addEventListener('connectionstatechange', () => pc.connectionState === 'connected' && fast(pc)); fx.good(); toast('YOUR BUDDY’S HERE', 1800); dispatchEvent(new Event('netjoin'));
  }));
  clearInterval(stopBeat); let beat = performance.now(); stopBeat = setInterval(() => { const n = performance.now(); if (n - beat > 1800) seen = n; beat = n; if (net.on && n - seen > 12000) gone(); }, 1000); return net.code;   // a slow load on this end isn't him leaving
}
pads.remote.buzz = (ms, k) => { try { if (net.on) conn?.send({k: 'r', ms, s: k}); } catch (e) {} };
export function bye() { clearInterval(stopBeat); gone(true); pads.remote.off(); const m = media, p = peer; media = peer = null; m?.getTracks().forEach(t => t.stop()); snd?.off(); snd = null; try { p?.destroy(); } catch (e) {} net.role = net.code = ''; }
// ---- the one at the other house ----
export async function visit(c, say = () => {}) {
  await lib(); net.role = 'guest'; net.code = c; peer = new Peer(opts()); await live(peer); say('Knocking on the shack...');
  let done, fail; const over = new Promise(r => done = r), v = el('<div id="net"><video autoplay playsinline disablepictureinpicture></video><div class="nb"><span></span><button class="btn k s" data-x>Leave</button></div><p class="nw">Waiting on the picture...</p></div>', document.body), vid = v.querySelector('video'), tag = v.querySelector('.nb span');
  let inp = 0, quick = 0, seq = 0, again = [], topTap = 0, last = '', sentAt = 0, clean = () => { cancelAnimationFrame(inp); clearInterval(quick); for (const e of ['keydown', 'keyup']) removeEventListener(e, now); removeEventListener('mousemove', show); run.paused = false; pauseAll(false); pads.nav.on = true; v.remove(); }, hideT; const show = () => { v.classList.add('mv'); clearTimeout(hideT); hideT = setTimeout(() => v.classList.remove('mv'), 2200); }; addEventListener('mousemove', show); v.querySelector('[data-x]').onclick = () => done('left');
  const send = () => { if (!conn?.open) return; const m = pads.mine(), s = JSON.stringify([m.x, m.y, m.r, m.h, m.w]), t = performance.now(); const nt = m.t.length ? m.t[m.t.length - 1][0] : 0, fresh = s !== last || nt > topTap; if (fresh) again = [t + 12, t + 30, t + 60]; const rep = again.length && t >= again[0]; if (rep) again.shift(); if (fresh || rep || t - sentAt > 250) { last = s; topTap = Math.max(topTap, nt); sentAt = t; conn.send({k: 'i', n: seq++, ...m}); } }; function now() { pads.poll(); send(); }
  try {
    await new Promise((ok, no) => { fail = no; const t = setTimeout(() => no({type: 'timeout'}), 25000), fin = f => a => { clearTimeout(t); f(a); };
      peer.on('error', fin(no)); peer.on('call', k => { call = k; k.answer(undefined, {sdpTransform: loud}); k.on('stream', s => { if (vid.srcObject === s) return; vid.srcObject = s; vid.play().catch(() => {}); for (const r of k.peerConnection.getReceivers()) try { r.jitterBufferTarget = r.track.kind === 'video' ? 0 : 40; } catch (e) {} vid.onplaying = fin(ok); }); k.on('close', () => done('lost')); });
      conn = peer.connect(ID(c), {reliable: false, serialization: 'json', metadata: {v: VER}}); conn.on('close', () => done('lost')); conn.on('data', m => { if (m?.k === 'no') return fin(no)({type: m.r === 'version' ? 'version' : 'full'}); seen = performance.now(); if (m?.k === 'r') pads.rumbleAll(Math.min(1500, +m.ms || 100), num(m.s)); if (m?.k === 'q') { net.ping = Math.round(performance.now() - +m.t); tag.textContent = net.ping < 80 ? `Good connection (${net.ping} ms)` : net.ping < 160 ? `Okay connection (${net.ping} ms)` : `Slow connection (${net.ping} ms)`; } });
    });
    quick = setInterval(now, 4); for (const e of ['keydown', 'keyup']) addEventListener(e, now);   // buttons leave the second they’re pressed, not on the next frame
    v.classList.add('ok'); run.paused = true; pauseAll(true); pads.nav.on = false; show(); let pingAt = 0, was = performance.now(); seen = was;
    const f = now => { inp = requestAnimationFrame(f); const n = performance.now(); if (n - was > 1800) seen = n; was = n; if (n - seen > 3500) tag.textContent = 'Hang on, his computer’s thinking...'; if (!conn?.open) return; send(); if (now - pingAt > 1000) { pingAt = now; conn.send({k: 'p', t: performance.now(), r: net.ping}); } if (n - seen > 45000) done('lost'); }; inp = requestAnimationFrame(f);
    return await over;
  } finally { clean(); const p = peer; conn = call = peer = null; try { p?.destroy(); } catch (e) {} net.role = net.code = ''; }
}
// ---- the screens ----
const box = h => screen(`<div class="sign" style="text-align:center">${h}</div>`, 'mid dim');
export async function online() {   // -> 'go' when both are in and the host should carry on to the menu
  for (;;) {
    const s = box('<h2>Play online</h2><p>One of you hosts. The other one joins with the code. Call each other so you can yell.</p><button class="opt" data-v="h"><b>Host</b>The game runs on your computer. Whoever has the better one.</button><button class="opt" data-v="j"><b>Join</b>Your buddy gave you a code.</button><p style="font-size:15px;opacity:.8">This connects your two computers straight to each other. Only play with people you know.</p><button class="btn k" style="margin-top:20px" data-v="x">Back</button>'); const v = await pick(s); s.remove(); if (v === 'x') return false;
    if (v === 'h') { const w = box('<h2>Setting up</h2><p>If your browser asks, pick <b>this tab</b> and press <b>Share</b>. That’s the picture he sees.</p>'); try { await host(); } catch (e) { w.remove(); await oops(e); continue; } w.remove(); const q = box(`<h2>Your code</h2><div class="code">${net.code}</div><p>He picks <b>Play online</b>, then <b>Join</b>, and types that in.</p><p class="wt"><b>Waiting on him...</b></p><button class="btn k" style="margin-top:20px" data-v="x">Never mind</button>`); const r = await Promise.race([pick(q), new Promise(ok => addEventListener('netjoin', () => ok('go'), {once: true}))]); q.remove(); if (r === 'go') return true; bye(); continue; }
    const j = box('<h2>What’s the code?</h2><input class="ci" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Code"><p class="st">Six letters and numbers from your buddy.</p><div class="two" style="margin-top:22px"><button class="btn k" data-v="x">Back</button><button class="btn" data-v="go">Join him</button></div>'), i = j.querySelector('input'); i.focus(); i.addEventListener('input', () => i.value = i.value.toUpperCase().replace(/[^A-Z0-9]/g, '')); for (const e of ['keydown', 'keyup']) i.addEventListener(e, q => { q.stopPropagation(); if (e === 'keydown' && q.key === 'Enter' && i.value.length === 6) j.querySelector('[data-v=go]').click(); });
    const r = await pick(j), c = i.value; const say = t => { j.querySelector('.st').textContent = t; }; if (r === 'x') { j.remove(); continue; } if (c.length !== 6) { j.remove(); await oops({type: 'peer-unavailable'}); continue; } for (const b of j.querySelectorAll('button,input')) b.disabled = true; say('Getting online...');
    let out = '', err = null; try { out = await visit(c, say); } catch (e) { err = e; } j.remove(); if (err) await oops(err); else if (out === 'lost') await oops(null, 'Lost him', 'The connection quit, or he went home. The same code works if he’s still there.');
  }
}
const oops = async (e, h = 'No luck', t = why(e)) => { if (e) console.info('online:', e.type || e.name, e.message || ''); const s = box(`<h2>${h}</h2><p>${t}</p><button class="btn" style="margin-top:20px" data-v="x">Alright</button>`); await pick(s); s.remove(); };
