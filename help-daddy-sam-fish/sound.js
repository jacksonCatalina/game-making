// Daddy's voice, little sounds, and a banjo.
export const opt = {sound: true, music: true, age: 2}; try { Object.assign(opt, JSON.parse(localStorage.getItem('hdsf') || '{}')); } catch (e) {}
export const save = () => { try { localStorage.setItem('hdsf', JSON.stringify(opt)); } catch (e) {} };
let ac, out, voice, tune; const buf = {}, raw = {};
export const files = {};
export async function fetchAll(names, step) { let n = 0; await Promise.all(names.map(async k => { try { const r = await fetch('sound/' + k + '.mp3'); if (r.ok) raw[k] = await r.arrayBuffer(); } catch (e) {} step(++n / names.length); })); }
export function wake() {   // sound may only start once a finger has touched the screen
  if (!ac) { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createDynamicsCompressor(); out.connect(ac.destination); voice = ac.createGain(); voice.gain.value = 1.5; voice.connect(out); tune = ac.createGain(); tune.gain.value = opt.music ? .42 : 0; tune.connect(out); }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
export const ready = () => ac?.state === 'running';
export const pause = on => { if (!ac) return; on ? ac.suspend() : ac.resume().catch(() => {}); };
const decode = k => buf[k] ??= raw[k] ? new Promise((ok, no) => ac.decodeAudioData(raw[k].slice(0), ok, no)).catch(() => null) : Promise.resolve(null);
let turn = 0, cur = null; export let talking = false; export let onTalk = () => {}; export const setTalk = f => { onTalk = f; };
export function hush() { turn++; talking = false; if (cur) { try { cur.stop(); } catch (e) {} cur = null; } if (ac) tune.gain.setTargetAtTime(opt.music ? .42 : 0, ac.currentTime, .3); }
// says each line in turn; resolves true if nothing cut it off
export async function say(...keys) {
  hush(); const my = turn; if (!ac || !opt.sound) { await new Promise(r => setTimeout(r, 900)); return my === turn; }
  talking = true; tune.gain.setTargetAtTime(opt.music ? .13 : 0, ac.currentTime, .1);
  for (const k of keys.filter(Boolean)) { const b = await decode(k); if (my !== turn) return false; if (!b) continue; const s = ac.createBufferSource(); s.buffer = b; s.connect(voice); s.start(); cur = s; const v = {s, at: ac.currentTime}; onTalk(v, b.duration); await new Promise(r => { let left = b.duration + .7; const end = () => { clearInterval(iv); r(); }, iv = setInterval(() => { if (my !== turn || !document.hidden && (left -= .1) < 0) end(); }, 100); s.onended = end; }); try { s.stop(); } catch (e) {} if (my !== turn) return false; await new Promise(r => setTimeout(r, 90)); if (my !== turn) return false; }
  hush(); return true;
}
export async function clip(k, vol = .8, rate = 1) { if (!ac || !opt.sound) return; const b = await decode(k); if (!b) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(out); s.start(); }
function ping(f, {at = 0, d = .5, v = .2, type = 'sine', to = f, dst = out} = {}) { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(dst); o.start(t); o.stop(t + d + .02); }
let nz; function hiss(d = .35, f = 1400, v = .25, at = 0) { nz ??= (() => { const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; return b; })(); const t = ac.currentTime + at, s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nz; q.type = 'bandpass'; q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(f * .4, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(q).connect(g).connect(out); s.start(t); s.stop(t + d); }
const ok = () => ac && opt.sound;
export const fx = {
  pop: () => ok() && ping(420, {to: 900, d: .12, v: .18}), blip: () => ok() && ping(300, {to: 520, d: .16, v: .12}),
  yes: () => ok() && [523, 659, 784, 1047].forEach((f, i) => ping(f, {at: i * .08, d: .5, v: .16, type: 'triangle'})),
  hmm: () => ok() && (ping(330, {d: .22, v: .13, type: 'triangle'}), ping(294, {at: .16, d: .3, v: .13, type: 'triangle'})),
  count: n => ok() && ping(440 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12, 14, 16][n - 1] / 12), {d: .6, v: .22, type: 'triangle'}),
  splash: () => ok() && (hiss(.4, 1800, .3), hiss(.5, 700, .2, .05)), reel: () => { if (ok()) for (let i = 0; i < 9; i++) hiss(.03, 3600, .16, i * .065); },
  thunk: () => ok() && (ping(190, {to: 90, d: .16, v: .4}), hiss(.06, 500, .2)), boing: () => ok() && ping(180, {to: 620, d: .32, v: .16, type: 'triangle'}),
  party: () => ok() && [523, 523, 523, 698, 880, 784, 1047].forEach((f, i) => ping(f, {at: i * .13, d: .55, v: .15, type: 'triangle'}))
};
// the plain banjo and country tunes from the first game, no singing, one after the other
let song = null, songN = 0, busy = false; async function next() { if (busy || song || !ac || !opt.music || ac.state !== 'running') return; busy = true; const k = 'tune' + (1 + songN++ % 2); try { raw[k] ??= await (await fetch('sound/' + k + '.mp3')).arrayBuffer(); const b = await decode(k); if (b && opt.music) { const s = ac.createBufferSource(); s.buffer = b; s.connect(tune); s.onended = () => { song = null; buf[k] = null; }; s.start(); song = s; } } catch (e) {} busy = false; } setInterval(next, 700);
export const setMusic = () => { if (ac) tune.gain.setTargetAtTime(opt.music ? .42 : 0, ac.currentTime, .1); if (!opt.music && song) { song.stop(); song = null; } };
