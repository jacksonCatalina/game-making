// Spoken lines. When a bubble pops up and somebody recorded that exact line for that person, it gets said out loud.
// The list of recordings is audio/vo/index.js: {speaker: {'the exact line': 'speaker_00'}}. Anything not on it just mumbles, same as ever.
import INDEX from './audio/vo/index.js'; import {WHO} from './data.js'; import {play, load, drop, ready, opt, gag, duck, unduck, guest} from './audio.js';
// one face can have several names: outfits, moods, sitting and standing
const SAME = {bibs: 'grandpa', coat: 'grandpa', tom: 'grandpa', homeJ: 'jackson', homeS: 'sam', randyo: 'randy'};
const person = w => SAME[w] || SAME[w = w.split('_')[0]] || w;
const seat = w => { const m = /^(?:stand|sit|cheer|aug)([12])$/.exec(w); return m ? WHO[m[1] - 1] : w; };
// curly or straight quotes, stray spaces and hidden marks don't matter; the words do
const plain = t => String(t).replace(/<br\s*\/?>/g, ' ').replace(/<[^>]*>|[\u200b\u2060\ufeff]/g, '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/…/g, '...').replace(/\s+/g, ' ').trim();
const book = new Map(); for (const [w, L] of Object.entries(INDEX)) for (const [t, f] of Object.entries(L)) { const k = person(w) + '|' + plain(t); if (person(w) === w || !book.has(k)) book.set(k, f); }
// who is whoever the bubble is over; as swaps in the wife (or Tom) who took the seat
export const find = (who, text, as = w => w) => book.get(person(as(seat(who))) + '|' + plain(text)) || null;
const on = new Map(), said = {}, used = [];   // who's talking right now; when each one last started; unpacked clips, oldest first
const KEEP = 24, LATE = 1200, now = () => performance.now();
const end = v => { v.dead = true; if (on.get(v.p) === v) on.delete(v.p); v.h?.stop(.06); };
export const quiet = () => { if (!on.size) return; for (const v of [...on.values()]) end(v); unduck(); };
guest.cut = quiet;   // the big story lines (speak) and Skip clear the floor
// Says it if there's a recording. story: a scene is waiting on this line, so it always wins; otherwise it only talks if there's room.
// Gives back null (go ahead and mumble), or {got: the clip once it starts (or null), stop()}
export function utter(who, text, {as, story = false, live = () => true} = {}) {
  const f = book.size && ready() && opt.voices !== 'classic' ? find(who, text, as) : null; if (!f) return null;
  const p = person((as || (w => w))(seat(who))), t0 = now(); if (!story && (t0 - (said[p] ?? -1e9) < 600 || !on.has(p) && on.size > 1)) return null;
  const was = on.get(p); if (was) end(was); if (on.size > 1) end(on.values().next().value); said[p] = t0; gag();
  const v = {p, h: null, dead: false}, n = 'vo/' + f; on.set(p, v);
  const at = used.indexOf(n); if (at >= 0) used.splice(at, 1); used.push(n); while (used.length > KEEP) drop(used.shift());   // hundreds of unpacked clips is too much for a phone
  v.got = (async () => { try { await load(n); if (v.dead || !live() || now() - t0 > LATE) { end(v); return null; } const h = await play(n, {vol: 1.25}); if (!h || v.dead) { h?.stop(.03); end(v); return null; } v.h = h; duck(h.dur); h.end.then(() => { if (on.get(p) === v) on.delete(p); }); return h; } catch (e) { end(v); return null; } })();
  return {got: v.got, stop: () => { if (v.dead || v.h && on.get(p) !== v) return; end(v); if (!on.size) unduck(); }};
}
