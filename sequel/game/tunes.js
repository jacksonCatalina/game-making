// The Music screen: on or off, how loud, and singing or no singing.
import {el, $, run} from './ui.js'; import {opt, setOpt, setVol, setKind, nextSong, pauseAll, fx, now} from './audio.js';
// every song on the station, and who's to blame for it
const HITS = {
  mus_rock: ['Gas Station Burrito', 'The Check Engine Lights'], mus_truck: ['Left Blinker On Since Tuesday', 'Rusty Muffler'], mus_south: ['Gator in the Bathtub', 'The Moist Towelettes'], mus_banjo: ['Possum in the Pantry', 'The Dingle Brothers'],
  mus_polka: ['Mayor Wayne’s Big Entrance', 'Ole & The Lutefisk Five'], mus_boss: ['Oh No, He’s a Big One', 'Chunky Walleye'], mus_sad: ['The Couch Is Cold Tonight', 'Sad Dad Brad'],
  lyr_hours: ['Couple Hours (It’s Been Nine)', 'The Lyin’ Husbands'], lyr_ice: ['Thin Ice, Tight Pants', 'Mötley Perch'], lyr_truck: ['Girl, I Mean Sam', 'Cody Dirtroad & The Lift Kits'], lyr_jug: ['What’s in That Jar?', 'Cletus & The Missing Teeth'],
  lyr_hook: ['Six Whole Inches', 'Lead Sinker'], lyr_cord: ['Pull That Damn Cord', 'The Flooded Carburetors'], lyr_polka: ['The I Gotta Go Polka', 'Stosh & The Full Bladders'], lyr_loko: ['Who Turned On the Lake?', 'DJ Bad Decision'], lyr_wives: ['Watch the Damn Kids', 'The Box Wine Bandits']};
// the Now Playing tag: big for a few seconds when a song starts, then small on a computer and gone on a phone
const tag = el('<div id="np" aria-live="off"><i><u></u><u></u><u></u></i><div><small>Now playing</small><b></b><span></span></div></div>', document.body); let tm;
const onAir = () => { const h = HITS[now.id]; clearTimeout(tm); tag.classList.remove('big'); if (!h) return tag.classList.remove('on'); tag.querySelector('b').textContent = h[0]; tag.querySelector('span').textContent = h[1]; tag.style.top = ''; const go = innerHeight > innerWidth && innerWidth < 900 && document.querySelector('.ttl .btn'); if (go) tag.style.top = go.getBoundingClientRect().top - 70 + 'px';   // upright phone: tuck in above the first button, not over the name of the game
  tag.classList.add('on', 'big'); tm = setTimeout(() => tag.classList.remove('big'), 8000); };
addEventListener('song', onAir);
const KINDS = [['both', 'Everything', 'Every song, mixed up.'], ['words', 'Songs with lyrics', 'They’re about you two. Sorry.'], ['plain', 'No lyrics', 'Just the music.']];
export async function musicMenu(layer = 'ui') {
  if (run.paused) pauseAll(false);   // so you can hear what the slider does
  const s = el(`<div class="scr mid dim"><div class="sign tunes"><h2>Music</h2><button class="btn" style="width:100%" data-v="on"></button><div class="onair"></div><div class="vol"><button class="btn k" data-v="dn" aria-label="Quieter">−</button><input type="range" min="0" max="100" step="1" aria-label="Music volume"><button class="btn k" data-v="up" aria-label="Louder">+</button></div>${KINDS.map(([k, n, t]) => `<button class="opt" data-v="k" data-k="${k}"><b>${n}</b>${t}</button>`).join('')}<div class="row"><button class="btn k s" data-v="next">Next song</button><button class="btn s" data-v="x">Good enough</button></div></div></div>`, $(layer));
  const r = s.querySelector('input'), draw = () => { const h = HITS[now.id]; s.querySelector('.onair').innerHTML = h ? `<b>${h[0]}</b> ${h[1]}` : opt.music ? 'Finding a song...' : 'Sweet, sweet silence.'; s.querySelector('[data-v=on]').textContent = `Music ${opt.music ? 'on' : 'off'} · ${opt.vol}%`; s.querySelector('[data-v=on]').classList.toggle('k', !opt.music); r.value = opt.vol; r.style.setProperty('--v', opt.vol + '%'); s.querySelectorAll('.opt').forEach(b => b.classList.toggle('on', b.dataset.k === opt.kind)); };
  const vol = v => { setVol(v); if (!opt.music && v > 0) setOpt('music', true); draw(); }; addEventListener('song', draw); r.addEventListener('input', () => vol(+r.value)); draw();
  await new Promise(ok => s.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; const v = b.dataset.v; fx.tap(); if (v === 'x') return ok(); if (v === 'on') setOpt('music', !opt.music); if (v === 'dn' || v === 'up') return vol(opt.vol + (v === 'up' ? 10 : -10)); if (v === 'k') setKind(b.dataset.k); if (v === 'next') { if (!opt.music) setOpt('music', true); else nextSong(); } draw(); }));
  removeEventListener('song', draw); s.remove(); if (run.paused) pauseAll(true);
}
