// Pick your shack: three cards before the trip starts. It remembers what you picked last time.
import * as W from './world.js';
import {STYLE} from './home3d.js';
import {ask, say, scene, run, rnd} from './ui.js';
import {fx} from './audio.js';
const L = [['wood', 'The Shack', 'Tom built it in ’94 out of a different shack. Leans left. So does the heater.'], ['clam', 'The Flip-Over', 'Pops up in 40 seconds. Takes two hours and a divorce to fold back down.'], ['castle', 'The Lake Mahal', 'Heat, lights, a bunk and a satellite dish. Sam says he bought it.']];
const SAM = ['I bought it. Don’t ask what it cost.', 'Bought it. Cash. Mostly cash. Some of it was a snowblower.', 'It’s mine. I bought it. Stop looking at the paperwork.', 'I own this. Me. Sam. If a guy named Doug calls, I’m not here.'], JACK = ['With whose money?', 'You owe me eleven dollars from Tuesday.', 'Does your wife know about the satellite dish?', 'Sam. There’s a family photo in here. It’s not your family.'];
const WOOD = ['She’s ugly, but she’s ours.', 'Still smells like 1994.', 'If it falls over again, we live in the truck.'], CLAM = ['Which pole goes in which hole?', 'I read the instructions. They were in Finnish.', 'If the wind picks up, hold on to something heavy. Like you.'];
export async function pickShack() {
  if (run.test || run.noIntro) return true;
  const v = await ask(`<div class="sign wide" id="shk"><style>#shk .three{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:10px}#shk .opt{margin:0;padding:8px 8px 11px;font-size:15px;line-height:1.2}#shk .opt img{display:block;width:100%;aspect-ratio:3/2;object-fit:cover;border-radius:5px;margin-bottom:8px;background:#16233f}@media(max-width:640px){#shk .three{grid-template-columns:1fr;gap:8px}#shk .opt{display:grid;grid-template-columns:38% 1fr;column-gap:10px;align-content:start}#shk .opt img{grid-row:1/3;margin:0}}</style><h2>Pick your shack</h2><p>Same lake. Same fish. Different place to hide from your wives.</p><div class="three">${L.map(([k, n, t]) => `<button class="opt${k === STYLE ? ' on btn-last' : ''}" data-v="${k}"><img src="models/shack_${k}.webp" alt=""><b>${n}</b><span style="all:unset">${t}</span></button>`).join('')}</div><button class="btn k" style="margin-top:14px" data-v="x">Back</button></div>`, 'mid dim');
  if (v === 'x') return false; W.setShack(v); fx.whoosh?.();
  await scene(async () => { if (v === 'castle') { const i = Math.random() * SAM.length | 0; await say('sam', SAM[i], {ms: 2000}); await say('jackson', JACK[i], {ms: 1700}); } else await say(Math.random() < .5 ? 'jackson' : 'sam', rnd(v === 'wood' ? WOOD : CLAM), {ms: 1800}); }); return true;
}
