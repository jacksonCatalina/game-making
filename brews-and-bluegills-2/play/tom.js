// Grandpa Tom takes a seat. One of the guys stays home and is mad about it.
import * as W from './world.js'; import * as T from './data.js'; import {look} from './ui.js'; import {wives} from './wives.js';
export const tom = {on: false, i: 0, fit: 'grandpa'}; let was = null;
const swapJ = [[/\bJackson\b/g, 'Tom'], [/\bJACKSON\b/g, 'TOM'], [/\bJack-?[Jj]ack\b/g, 'Tom']], swapS = [[/\bSam\b/g, 'Tom'], [/\bSAM\b/g, 'TOM']];
const NICK = ['Tom', 'Old Tom', 'Tom-Tom', 'Peepaw', 'Shack Daddy', 'Twelve Shacks', 'The Basement', 'Plywood Tom', 'Tomcat', 'Grandpa Hook', 'Fur Coat Tom', 'The Investor', 'Uncle Cannon', 'Tomahawk'];
export async function setTom(i, fit = 'grandpa') {   // i: whose seat he takes, or null to go home
  const on = i != null; if (!on && !tom.on) return; if (was) { T.NAME.splice(0, 2, ...was.n); T.NICK.splice(0, 2, ...was.k); T.WHO.splice(0, 2, ...was.w); was = null; look.f = look.who = null; } tom.on = on;
  if (on) { was = {n: [...T.NAME], k: [...T.NICK], w: [...T.WHO]}; tom.i = i; tom.fit = fit; T.NAME[i] = 'Tom'; T.NICK[i] = NICK; const who = ['jackson', 'sam'][i]; T.WHO[i] = 'grandpa'; look.who = {[who]: 'grandpa'}; const L = i ? swapS : swapJ; look.f = t => { for (const [a, b] of L) t = t.replace(a, b); return t; }; }
  if (!wives.on) await W.recast(on ? (i ? ['jackson', fit] : [fit, 'sam']) : null);
}
