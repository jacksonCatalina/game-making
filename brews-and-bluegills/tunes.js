// The Music screen: on or off, how loud, and singing or no singing.
import {el, $, run} from './ui.js'; import {opt, setOpt, setVol, setKind, nextSong, pauseAll, fx} from './audio.js';
const KINDS = [['both', 'Everything', 'All twelve songs, mixed up.'], ['words', 'Songs with lyrics', 'They’re about you two. Sorry.'], ['plain', 'No lyrics', 'Just the music.']];
export async function musicMenu(layer = 'ui') {
  if (run.paused) pauseAll(false);   // so you can hear what the slider does
  const s = el(`<div class="scr mid dim"><div class="sign tunes"><h2>Music</h2><button class="btn" style="width:100%" data-v="on"></button><div class="vol"><button class="btn k" data-v="dn" aria-label="Quieter">−</button><input type="range" min="0" max="100" step="1" aria-label="Music volume"><button class="btn k" data-v="up" aria-label="Louder">+</button></div>${KINDS.map(([k, n, t]) => `<button class="opt" data-v="k" data-k="${k}"><b>${n}</b>${t}</button>`).join('')}<div class="row"><button class="btn k s" data-v="next">Next song</button><button class="btn s" data-v="x">Good enough</button></div></div></div>`, $(layer));
  const r = s.querySelector('input'), draw = () => { s.querySelector('[data-v=on]').textContent = `Music ${opt.music ? 'on' : 'off'} · ${opt.vol}%`; s.querySelector('[data-v=on]').classList.toggle('k', !opt.music); r.value = opt.vol; r.style.setProperty('--v', opt.vol + '%'); s.querySelectorAll('.opt').forEach(b => b.classList.toggle('on', b.dataset.k === opt.kind)); };
  const vol = v => { setVol(v); if (!opt.music && v > 0) setOpt('music', true); draw(); }; r.addEventListener('input', () => vol(+r.value)); draw();
  await new Promise(ok => s.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; const v = b.dataset.v; fx.tap(); if (v === 'x') return ok(); if (v === 'on') setOpt('music', !opt.music); if (v === 'dn' || v === 'up') return vol(opt.vol + (v === 'up' ? 10 : -10)); if (v === 'k') setKind(b.dataset.k); if (v === 'next') { if (!opt.music) setOpt('music', true); else nextSong(); } draw(); }));
  s.remove(); if (run.paused) pauseAll(true);
}
